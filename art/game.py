# Light, game-ready scenery and fish in the Cinematic look. Each word is one texture sheet shared by many models:
#   blender --background --python art/game.py -- house quay wild fish rod [--draft]     writes public/models/<sheet>.glb, _c.webp (colour), _n.webp (bumps + shine)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
# the older scripts run any job whose name matches a word on the command line (and overwrite art/out), so hide ours from them
WORDS = [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('--')]; sys.argv = [a for a in sys.argv if a not in WORDS] + ['no-old-jobs']
import real as RL, numpy as np
from real import *
DST = os.path.join(os.path.dirname(OUT), '..', 'public', 'models'); os.makedirs(DST, exist_ok=True); GAP = 40; PROPS = []; r = random.Random(7)
RL.LV = 3; aged = lambda c: mixh(c, '8a8078', .12); W3 = lambda n, c, ax='z', **o: one(n, aged(c), 'wood', .78, 1., **{**dict(axis=ax, cv=.22, edge=.35), **o})
_box = kit.box
def box(c, s, name, mat, w=.012, rot=(0, 0, 0)): # small boards need no rounded edge: the wear is painted in
    if max(s) > .9 and min(s) > .05: return _box(c, s, name, mat, w, rot)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts); return from_bm(bm, name, mat, False, Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'))
RL.box = cove.box = box
def tint(k, c): # parts the game recolours: 1 wall, 2 roof, 3 trim, 4 door
    for o in parts[k:]: o['cls'] = c
def prop(name, tris=1500):
    """Everything built so far becomes one light model on the sheet."""
    A = []
    for o in parts: o.data.calc_loop_triangles(); A.append((o, len(o.data.loop_triangles), sum(p.area for p in o.data.polygons) ** .6))
    tot = sum(a for _, _, a in A) or 1; big = sum(n for _, n, _ in A); goal = {}
    left, T_ = tris, tot
    for o, n, a in sorted(A, key=lambda q: q[1] / q[2]): w = max(12, left * a / T_); goal[o.name] = min(n, max(w, o.get('keep', 0))) if n > 44 else n; left -= goal[o.name]; T_ = max(1e-6, T_ - a); left = max(left, 0)
    for o, n, a in A:
        if goal[o.name] < n: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = goal[o.name] / n
        q = o.data.color_attributes.new('cls', 'BYTE_COLOR', 'CORNER'); c = o.get('cls', 0) / 8
        q.data.foreach_set('color_srgb', [c, c, c, 1] * len(q.data))
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = name; ob.data.transform(T((len(PROPS) * GAP, 0, 0))); PROPS.append(ob); parts.clear(); ob.data.calc_loop_triangles(); print('TRIS', name, len(ob.data.loop_triangles), 'from', big)
def save(img, path, q): img.file_format = 'WEBP'; img.filepath_raw = path; img.save(quality=q)
def sheet(name, size, tex=None):
    t = time.time(); names = [o.name for o in PROPS]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in PROPS]; ob = bpy.context.view_layer.objects.active = PROPS[0]; bpy.ops.object.join(); PROPS.clear(); bake_onto(ob, name, size)
    ob.name = 'joined'; me = ob.data; n = len(names); sel = [round(p.center.x / GAP) for p in me.polygons]; out = []
    for i, nm in enumerate(names):
        o = ob.copy(); o.data = me.copy(); o.name = nm; S.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[j] for j, k in enumerate(sel) if k != i], context='FACES'); bmesh.ops.translate(bm, vec=(-i * GAP, 0, 0), verts=bm.verts); bm.to_mesh(o.data); bm.free(); o.name = nm; out.append(o)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in out]; bpy.context.view_layer.objects.active = out[0]; export(name); print('BAKED', name, round(time.time() - t, 1), 's')
def export(name): bpy.ops.export_scene.gltf(filepath=os.path.join(DST, name + '.glb'), use_selection=True, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_yup=True)
def bake_onto(ob, name, size, uv=True, src=None):
    if uv: bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0015, area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
    ms = list({m.name: m for m in ob.data.materials}.values()); im = {}
    for kind in ('EMIT', 'NORMAL', 'ROUGHNESS'):
        g = im[kind] = bpy.data.images.new(name + kind, size, size); g.colorspace_settings.name = 'sRGB' if kind == 'EMIT' else 'Non-Color'; S.cycles.samples = (24 if kit.SIZE > 1024 else 6) if kind == 'EMIT' else 4
        for m in ms: nt = m.node_tree; n = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = g; nt.nodes.active = n; out = next(q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'); sr = next(q for q in nt.nodes if q.type == 'EMISSION') if kind == 'EMIT' else nt.nodes[m['bsdf']]; nt.links.new(sr.outputs[0], out.inputs[0])
        bpy.ops.object.bake(type=kind, margin=6, use_clear=True)
    pack(im, name, size); f = bpy.data.materials.new(name); ob.data.materials.clear(); ob.data.materials.append(f); ob.data.polygons.foreach_set('material_index', [0] * len(ob.data.polygons))
def pack(im, name, size): # one file for colour, one for bump direction (red, green) and roughness (blue)
    a = np.empty(size * size * 4, np.float32); b = np.empty_like(a); im['NORMAL'].pixels.foreach_get(a); im['ROUGHNESS'].pixels.foreach_get(b); a[2::4] = b[1::4]; a[3::4] = 1; g = bpy.data.images.new(name + 'NR', size, size); g.colorspace_settings.name = 'Non-Color'; g.pixels.foreach_set(a); save(g, os.path.join(DST, name + '_n.webp'), 90); save(im['EMIT'], os.path.join(DST, name + '_c.webp'), 86)
# ---------- shared surfaces ----------
def mats():
    g = {}
    g['plank'] = [W3('plank%d' % i, c, 'x') for i, c in enumerate(('a87248', '96643f', 'b8835a'))]; g['post'] = W3('post', '8a5c3e', wet=-.7); g['beam'] = W3('beam', '80563a', 'y'); g['wv'] = W3('timber', '8e6042'); g['iron'] = one('ironr', '3a3c44', 'stucco', .5, .4, cv=.25); g['rope'] = one('rope', 'c8a878', 'weave', .95, .9, f=.5)
    g['red'] = one('canvasr', 'c8402f', 'weave', .95, .6, edge=0, cv=.05, ao=.25); g['cream'] = one('canvasw', 'efe4cc', 'weave', .95, .6, edge=0, cv=.05, ao=.25); g['teal'] = one('canvast', '2f9a92', 'weave', .95, .6, edge=0, cv=.05, ao=.25); g['ink'] = one('ink', '14101a', 'plain', .08, 0, ao=0); g['lampg'] = one('lampg', 'fff0c0', 'plain', .12, 0, ao=0); g['gold'] = one('gild', 'd8a038', 'wood', .45, .6, axis='x', cv=.2, edge=.4); g['rock'] = real_('rock', '3c3a48', '8a8488', 'd8ccc0', 'stone', .85, 1., z=(-1, .8), k=1.5, grad=.2, cv=.22, splat=.1, splat_scale=4, up=.3, dist=.4); g['bark'] = one('bark', '7a5040', 'wood', .9, 1., axis='x', f=1.2, cv=.25)
    g['white'] = one('neutral', 'f2eee6', 'wood', .7, .7, axis='x', cv=.16, edge=.3); return g
real_ = RL.real; G = None
def strip(x0, x1, n, z0, y0, y1, drop, A, B, sag=.05, lip=.075, th=.02): # striped canvas, sagging a little
    w = (x1 - x0) / n
    for i in range(n):
        a, b = x0 + i * w, x0 + (i + 1) * w; V, F = [], []; m = 7
        for j in range(m): u = j / (m - 1); q = min(1, u * 1.15); y = y0 + (y1 - y0) * q; z = z0 - drop * u - sag * math.sin(q * 3.14) - (lip if j == m - 1 else lip * .4 if j == m - 2 else 0); V += [(a, y, z), ((a + b) / 2, y, z - (.022 if j == m - 1 else .004)), (b, y, z)]
        for j in range(m - 1): q = j * 3; F += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)]
        me = bpy.data.meshes.new('aw'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=th); from_bm(bm, 'awning', A if i % 2 == 0 else B, True)
def fishlet(M, s=1.):
    sil = bpy.data.materials.get('silver') or real_('silver', '2c4a66', '7a9ab4', 'e8f0f4', 'scale', .18, .5, f=1.8, cv=.2, up=-.3, grad=0, ao=.3); f = bpy.data.materials.get('sfin') or one('sfin', '4a6a84', 'plain', .4, .3); k = len(parts); lathe([(.003, -.17), (.022, -.155), (.037, -.1), (.042, -.03), (.032, .06), (.013, .13), (.011, .145)], 12, 'mack', sil, 10, .7); rays((-.004, 0, .135), (.004, 0, .135), [(-.045, 0, .2), (0, 0, .165), (.045, 0, .2)], f, 6, 2); [ball((.012, q * .02, -.13), (.009, .005, .009), 'me', G['ink'], 1) for q in (-1, 1)]; pose(k, M @ SC(s))
# ---------- the house: painted pale, so the game can tint it ----------
W, D, H, GZ = .72, .6, 1.12, 1.86
def house():
    n = lambda name, c, ax, **o: one(name, c, 'wood', .78, 1., axis=ax, **{**dict(cv=.2, edge=.3), **o}); board = [n('board%d' % i, c, 'x', f=.8) for i, c in enumerate(('f2ece4', 'e8e2da', 'faf5ee'))]; side = n('boardside', 'ece6de', 'y', f=.8); trz = n('trimz', 'ece8e2', 'z'); trx = n('trimx', 'ece8e2', 'x'); door = n('doorp', 'e6e2dc', 'z'); tile = [one('tile%d' % i, c, 'stucco', .85, .7, cv=.2, edge=.3, f=1.3) for i, c in enumerate(('e8e0dc', 'd2cac6', 'f6eeea', 'c2bab6'))]; rock = G['rock']; iron = G['iron']; glass = one('glass', 'ffd98a', 'plain', .15, 0, ao=.3)
    rh = .092; half = lambda z: W if z < H else max(.03, W * (GZ - z) / (GZ - H)); slab([(-W + .02, 0), (W - .02, 0), (W - .02, H), (0, GZ - .03), (-W + .02, H)], D - .02, 'core', side); tint(len(parts) - 1, 1)
    for i in range(int((GZ - .12) / rh)):
        z = .1 + (i + .5) * rh; w = half(z + rh * .3); cut = r.uniform(-.5, .5) * w; k = len(parts)
        for a, b in ((-w, cut), (cut, w)): box(((a + b) / 2, -D - .004, z), (b - a - .006, .026, rh * 1.12), 'board', r.choice(board), .005, (-.12, r.uniform(-.006, .006), 0))
        box((0, D + .004, z), (w * 2, .026, rh * 1.12), 'board', r.choice(board), .005, (.12, 0, 0))
        if z < H: [box((s * (W + .004), 0, z), (.026, D * 2, rh * 1.12), 'board', side, .005, (0, s * .12, 0)) for s in (-1, 1)]
        tint(k, 1)
    k = len(parts); [box((s * W, y, H / 2 + .02), (.085, .085, H + .02), 'corner', trz, .01) for s in (-1, 1) for y in (-D, D)]; tint(k, 3); [stone((x, y, .03), (.17, .1, .1), rock, r, 2, .7) for y in (-D - .02, D + .02) for x in [-.6 + i * .3 for i in range(5)]]; [stone((s * (W + .02), y, .03), (.1, .17, .1), rock, r, 2, .7) for s in (-1, 1) for y in (-.36, 0, .36)]
    sl = math.atan2(GZ - H, W); RL = math.hypot(GZ - H, W) + .2; rows, c = 9, 10
    for s in (-1, 1):
        k = len(parts); box((s * math.cos(sl) * RL / 2, 0, GZ + .015 - math.sin(sl) * RL / 2), (RL, 2 * D + .26, .03), 'deck', side, .004, (0, s * sl, 0)); [box((s * math.cos(sl) * RL / 2, y, GZ + .0 - math.sin(sl) * RL / 2), (RL, .035, .1), 'fascia', trx, .008, (0, s * sl, 0)) for y in (-D - .135, D + .135)]; tint(k, 3); k = len(parts)
        for i in range(rows):
            t = (i + .55) / rows * RL
            for j in range(c + i % 2): cw = (2 * D + .3) / c; y = (j - (c - 1) / 2 - .5 * (i % 2)) * cw; y = max(-D - .13, min(D + .13, y)); lf = r.uniform(0, .016); box((s * (math.cos(sl) * t + math.sin(sl) * (.045 + lf)), y, GZ + .01 - math.sin(sl) * t + math.cos(sl) * (.045 + lf)), (RL / rows * 1.4, cw * .95, .026), 'tile', r.choice(tile), .006, (r.uniform(-.03, .03), s * (sl - .13), r.uniform(-.035, .035)))
        tint(k, 2)
    k = len(parts); [ball((0, y, GZ + .062), (.062, .115, .045), 'ridge', r.choice(tile), 2) for y in [-.64 + i * .183 for i in range(8)]]; tint(k, 2)
    [stone((W * .52 + dx * .085, D * .45 + dy * .085, H + .34 + i * .15), (.1, .1, .1), rock, r, 2, .7) for i in range(4) for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1))]; box((W * .52, D * .45, H + .55), (.29, .29, .62), 'mortar', rock, .01); box((W * .52, D * .45, H + .92), (.36, .36, .06), 'cap', rock, .015); lathe([(.05, 0), (.075, .02), (.06, .13), (.045, .13)], 10, 'pot', one('pot', 'b8583c', 'stucco', .85, .5), 5, 1, T((W * .52, D * .45, H + .94)))
    dh, dx = .98, -.28; k = len(parts); [box((dx + (i - 1.5) * .1, -D - .035, dh / 2 + .05), (.096, .035, dh), 'doorplank', door, .007) for i in range(4)]; tint(k, 4); k = len(parts); [box((dx + s * .235, -D - .035, dh / 2 + .06), (.06, .06, dh + .08), 'jamb', trz, .01) for s in (-1, 1)]; box((dx, -D - .04, dh + .1), (.58, .075, .075), 'lintel', trx, .012); tint(k, 3); [box((dx - .06, -D - .058, z), (.26, .012, .03), 'hinge', iron, .004) for z in (.24, dh - .1)]; tube([(dx + .14 + math.cos(a) * .026, -D - .068, .5 + math.sin(a) * .026) for a in [i / 8 * math.tau for i in range(9)]], [.006, .006], 5, 'ring', iron, 10); stone((dx, -D - .17, .0), (.27, .14, .055), rock, r, 3, .4)
    def win(M):
        k = len(parts); box((0, 0, 0), (.3, .02, .32), 'glass', glass, .003); tint(k, 5); k = len(parts); [box((s * .16, -.017, 0), (.035, .05, .39), 'frame', trz, .007) for s in (-1, 0, 1)]; [box((0, -.017, z), (.35, .05, .035), 'frame', trx, .007) for z in (-.17, 0, .17)]; box((0, -.04, -.205), (.44, .11, .035), 'sill', trx, .008); tint(k, 3); pose(len(parts) - 7, M)
    win(T((.34, -D - .018, .62))); win(T((0, -D - .018, 1.38)) @ SC(.72)); [win(T((s * (W + .018), 0, .62)) @ RZ(s * math.pi / 2)) for s in (-1, 1)]
def shopfront(): # what turns a house into the shop
    wx, wz = .34, .62; strip(wx - .37, wx + .37, 7, wz + .43, -D - .03, -D - .45, .2, G['red'], G['cream']); [tube([(wx + s * .35, -D - .44, wz + .2), (wx + s * .35, -D - .02, wz + .02)], [.011, .011], 5, 'stay', G['iron'], 1) for s in (-1, 1)]; o = [(-.2, 0), (-.15, .055), (-.05, .085), (.05, .07), (.13, .02), (.22, .1), (.195, 0), (.22, -.1), (.13, -.02), (.05, -.07), (-.05, -.085), (-.15, -.055)]; slab(o, .02, 'sign', G['gold'], T((0, -D - .06, 1.0 + .02)) @ SC(1.1), False, .007)
    for i, (x, z, c) in enumerate(((.62, .82, G['red']), (.66, .6, G['teal']))): lathe([(.01, -.1), (.045, -.08), (.062, -.02), (.055, .05), (.02, .09), (.012, .12)], 12, 'buoy', c, 9, 1, T((x, -D - .085, z))); lathe([(.05, -.015), (.0645, -.012), (.064, .018), (.05, .02)], 12, 'band', G['cream'], 4, 1, T((x, -D - .085, z))); tube([(x, -D - .085, z + .11), (x, -D - .02, z + .2)], [.005, .005], 4, 'cord', G['rope'], 2)
    P = G['plank']; [box((.34, -.98 + i * .09, .3), (.8, .084, .035), 'top', P[i], .007) for i in range(3)]; [box((x, y, .14), (.05, .05, .29), 'leg', G['wv'], .007) for x in (0, .68) for y in (-.99, -.81)]; box((.34, -.9, .12), (.66, .04, .05), 'rail', P[1], .006)
def snowroof():
    snow = real_('snowr', 'a8bcdc', 'f2f6fc', 'ffffff', 'stucco', .8, .4, f=.5, cv=.05, up=.3, ao=.5); sl = math.atan2(GZ - H, W); L = math.hypot(GZ - H, W) + .2; k = len(parts)
    for s in (-1, 1): B = T((s * math.cos(sl) * L * .5, 0, GZ + .12 - math.sin(sl) * L * .5)) @ RY(s * sl); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); [setattr(v, 'co', Vector((max(-1, min(1, v.co.x * 1.35)) * L * .53, max(-1, min(1, v.co.y * 1.35)) * (D + .17), v.co.z * .1 * (1 + .4 * noise.noise(v.co * 2.5))))) for v in bm.verts]; from_bm(bm, 'snow', snow, True, B)
    tube([(0, -D - .16, GZ + .13), (0, 0, GZ + .16), (0, D + .16, GZ + .13)], [.1, .11, .1], 12, 'snow', snow, 6); fuse(k, 'snow', snow, .03, 3, lambda v, n: v + n * .025 * noise.noise(v * 3), 1.); ball((W * .52, D * .45, H + 1.0), (.2, .2, .07), 'snow', snow, 3); ice = one('icer', 'd4ecf6', 'plain', .08, .2, ao=.1)
    for s in (-1, 1): [lathe([(.024, 0), (.013, -h * .5), (.001, -h)], 6, 'icicle', ice, 3, 1, T((s * (.12 + i * .12), -D - .15, GZ - .06 - (.12 + i * .12) * math.tan(sl)))) for i, h in enumerate((.12, .2, .14, .24, .16, .2))]
# ---------- the quay ----------
def barrel(): [box((math.cos(a) * .15, math.sin(a) * .15, .22), (.03, .084, .44), 'stave', G['wv'], .006, (0, 0, a)) for a in [i / 12 * math.tau for i in range(12)]]; [(lambda bm: (bm.from_mesh(o.data), bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .3], cuts=3), bm.to_mesh(o.data), bm.free()))(bmesh.new()) for o in parts]; [setattr(v, 'co', Vector((v.co.x * (1.12 - 3.2 * (v.co.z - .22) ** 2), v.co.y * (1.12 - 3.2 * (v.co.z - .22) ** 2), v.co.z))) for q in parts for v in q.data.vertices]; [lathe([(.15, z - .014), (q, z - .014), (q, z + .014), (.15, z + .014)], 16, 'hoop', G['iron'], 4) for z, q in ((.05, .174), (.15, .19), (.29, .19), (.39, .174))]; lathe([(.002, .39), (.15, .39), (.15, .4), (.002, .4)], 14, 'lid', G['wv'], 3)
def crate(full=True):
    P = G['plank']; [box((0, s * .17, z), (.4, .018, .085), 'slat', P[1], .005) for s in (-1, 1) for z in (.05, .15, .25)]; [box((s * .2, 0, z), (.018, .34, .085), 'slat', G['beam'], .005) for s in (-1, 1) for z in (.05, .15, .25)]; [box((a * .185, b * .155, .15), (.035, .035, .3), 'stud', G['wv'], .005) for a in (-1, 1) for b in (-1, 1)]; box((0, 0, .03), (.38, .32, .02), 'floor', P[0], .004)
    if full: ice = one('ice', 'dcecf0', 'stucco', .2, .6, ao=.4); ball((0, 0, .2), (.185, .16, .05), 'icebed', ice, 3, lump=.5, freq=6); [stone((r.uniform(-.14, .14), r.uniform(-.11, .11), .235), (.045, .04, .035), ice, r, 1, .5) for _ in range(14)]; [fishlet(T((x, y, z)) @ RZ(a) @ RX(1.47) @ RZ(1.2)) for x, y, a, z in ((-.07, .05, .3, .28), (.05, -.05, 2.9, .29), (.02, .09, .1, .31))]
    else: box((0, 0, .3), (.42, .37, .025), 'lid', P[2], .004)
def stall(): # Marlow's counter, in world units
    P = G['plank']; [box((x, -.52 + i * .19, .98), (1.3, .18, .07), 'top', P[(i + j) % 3], .012) for i in range(5) for j, x in enumerate((-.65, .65))]; [box((-1.22 + i * .222, -.56, .5), (.212, .05, .92), 'front', P[(i * 2) % 3], .01) for i in range(12)]; [box((s * 1.24, -.15, .5), (.05, .8, .92), 'side', G['beam'], .01) for s in (-1, 1)]; [tube([(x, y, -.1), (x, y, h)], [.065, .055], 8, 'mast', G['wv'], 3) for x in (-1.25, 1.25) for y, h in ((-.72, 2.42), (.75, 2.75))]; [box((0, y, z), (2.7, .07, .09), 'bar', G['beam'], .01) for y, z in ((-.72, 2.38), (.75, 2.7))]
    strip(-1.42, 1.42, 9, 2.82, .92, -1.05, .52, G['teal'], G['cream'], .09, .16, .03); k = len(parts); crate(); pose(k, T((-.62, -.12, .99)) @ SC(1.35)); k = len(parts); crate(); pose(k, T((.12, -.16, .99)) @ RZ(.12) @ SC(1.35)); gl = one('jar', 'a8c8c4', 'plain', .08, .1, ao=.1); lathe([(.02, 0), (.09, .01), (.1, .1), (.07, .19), (.075, .22), (.06, .22)], 14, 'jar', gl, 8, 1, T((.78, -.32, 1.02))); lathe([(.01, 0), (.075, .01), (.08, .1), (.01, .12)], 12, 'coins', G['gold'], 4, 1, T((.78, -.32, 1.03)))
    for i in range(4): x = -.95 + i * .24; tube([(x, .75, 2.66), (x, .75, 2.36)], [.006, .006], 4, 'string', G['rope'], 1); fishlet(T((x, .75, 2.1)) @ RZ(.5 * i) @ RX(0), 1.5)
    lathe([(.1, 0), (.11, .02), (.02, .06), (.02, .16), (.14, .17), (.14, .19), (.02, .2)], 14, 'scale', G['iron'], 8, 1, T((.98, -.05, 1.02)))
def lighthouse(): # world units, 10 tall
    wt = real_('plasterw', '9a9088', 'f0e8dc', 'fffaf0', 'stucco', .9, .7, f=.35, cv=.16, z=(0, 8), dist=.5, edge=.1); rd = real_('plasterr', '7a2420', 'cc4434', 'ec7c60', 'stucco', .9, .7, f=.35, cv=.16, z=(0, 8), dist=.5, edge=.1); rock = G['rock']; Rz = lambda z: 1.42 - .072 * z + .09 * max(0, 1 - z) ** 2
    for i in range(5): z0, z1 = i * 1.5, (i + 1) * 1.5; lathe([(Rz(z) + (.02 if i % 2 else 0), z) for z in (z0, z0 + .5, z0 + 1, z1)], 36, 'tower', rd if i % 2 else wt, 5)
    [stone((math.cos(a) * 1.5, math.sin(a) * 1.5, .1), (.36, .36, .3), rock, r, 3, .7) for a in [i / 14 * math.tau for i in range(14)]]; dk = G['plank'][1]; door = one('ldoor', '2f6f86', 'wood', .6, .8, axis='z', cv=.2); [box(((i - 1.5) * .2, -1.44, .95), (.192, .1, 1.7), 'door', door, .01) for i in range(4)]; [box((s * .48, -1.42, .98), (.14, .2, 1.86), 'jamb', rock, .02) for s in (-1, 1)]; box((0, -1.42, 1.93), (1.16, .22, .2), 'lintel', rock, .03); stone((0, -1.75, .05), (.7, .4, .14), rock, r, 3, .4); gl = one('lglass', 'ffd98a', 'plain', .15, 0, ao=.3)
    for z, a in ((3.2, -.5), (4.8, .9), (6.2, -.3)): M = RZ(a) @ T((0, -Rz(z) - .01, z)); k = len(parts); box((0, 0, 0), (.3, .08, .46), 'pane', gl, .01); tint(k, 5); [box((s * .19, -.03, 0), (.08, .14, .62), 'frame', rock, .01) for s in (-1, 1)]; box((0, -.05, -.31), (.52, .2, .08), 'sill', rock, .01); box((0, -.03, .3), (.46, .15, .09), 'head', rock, .01); pose(k, M)
    lathe([(.8, 7.35), (1.25, 7.5), (1.3, 7.56), (1.3, 7.64), (.7, 7.66)], 30, 'gallery', G['iron'], 8); [tube([(math.cos(a) * 1.22, math.sin(a) * 1.22, 7.6), (math.cos(a) * 1.22, math.sin(a) * 1.22, 8.15)], [.022, .022], 5, 'baluster', G['iron'], 1) for a in [i / 14 * math.tau for i in range(14)]]; [tube([(math.cos(a) * 1.22, math.sin(a) * 1.22, z) for a in [i / 24 * math.tau for i in range(25)]], [.025, .025], 5, 'rail', G['iron'], 28) for z in (7.88, 8.15)]
    k = len(parts); lathe([(.02, 7.65), (.6, 7.66), (.62, 8.7), (.02, 8.72)], 16, 'lens', gl, 5); tint(k, 5); [tube([(math.cos(a) * .66, math.sin(a) * .66, 7.65), (math.cos(a) * .66, math.sin(a) * .66, 8.75)], [.03, .03], 5, 'mull', G['iron'], 1) for a in [i / 8 * math.tau for i in range(8)]]; lathe([(.6, 8.7), (.92, 8.68), (.88, 8.8), (.5, 9.25), (.12, 9.55), (.1, 9.7), (.002, 9.72)], 24, 'dome', rd, 12); ball((0, 0, 9.82), .13, 'knob', G['gold'], 3); tube([(0, 0, 9.85), (0, 0, 10.4)], [.02, .012], 5, 'rod', G['iron'], 1)
def boat():
    k = len(parts); cove.boat(Matrix(), one('hullp', 'eee8e0', 'wood', .5, .6, axis='x', cv=.2, edge=.3), G['cream'], G['plank'][0]); [o.__setitem__('cls', 4) for o in parts[k:] if o.name.startswith('hull')]; tube([(math.cos(a) * .12 - .62, math.sin(a) * .1, -.12 + a * .003) for a in [i * .6 for i in range(28)]], [.018, .018], 5, 'coil', G['rope'], 48)
def lamppost(): # world units
    I_ = G['iron']; lathe([(.17, 0), (.18, .08), (.085, .18), (.062, .4), (.05, 2.35), (.09, 2.42), (.09, 2.5)], 12, 'post', I_, 14); K = T((0, 0, 2.8)) @ SC(1.9); lathe([(.02, -.17), (.085, -.17), (.09, -.15), (.03, -.14)], 6, 'lbase', I_, 4, 1, K, None, False); k = len(parts); lathe([(.05, -.15), (.062, -.14), (.092, .06), (.05, .06)], 6, 'lglass', G['lampg'], 4, 1, K, None, False); tint(k, 5); [tube([K @ Vector((math.cos(a) * .068, math.sin(a) * .068, -.15)), K @ Vector((math.cos(a) * .1, math.sin(a) * .1, .065))], [.009, .009], 4, 'bar', I_, 1) for a in [i / 6 * math.tau for i in range(6)]]; lathe([(.03, .06), (.125, .06), (.06, .13), (.03, .15), (.018, .19), (.002, .2)], 6, 'lcap', I_, 7, 1, K, None, False)
def signpost(): # world units
    W_ = G['white']; tube([(0, 0, -.2), (.02, 0, 1.75)], [.075, .06], 9, 'pole', G['wv'], 5); k = len(parts); slab([(-.55, -.17), (.5, -.17), (.78, 0), (.5, .17), (-.55, .17), (-.5, 0)], .04, 'arrow', W_, T((.12, -.09, 1.36)) @ RY(-.05), False, .012); tint(k, 4); [ball((x, -.135, 1.36), .02, 'nail', G['iron'], 1) for x in (-.02, .06)]; [stone((math.cos(a) * .14, math.sin(a) * .14, .0), (.12, .1, .08), G['rock'], r, 2, .6) for a in (.3, 1.6, 2.9, 4.2, 5.4)]
def plank(i): box((0, 0, -.065), (2, .455, .13), 'plank', G['plank'][i], .018); [ball((s * .72, y, .001), (.022, .022, .009), 'nail', G['iron'], 1) for s in (-1, 1) for y in (-.12, .12)]
def pile(rope): # world units, deck level at 0
    k = len(parts); tube([(0, 0, -2.8), (.02, 0, -1.2), (0, 0, .5)], [.17, .16, .15], 12, 'post', G['post'], 9); [setattr(v, 'co', v.co + Vector((v.co.x, v.co.y, 0)).normalized() * .02 * noise.noise(Vector((v.co.x * 7, v.co.y * 7, v.co.z)))) for v in parts[k].data.vertices if v.co.x ** 2 + v.co.y ** 2 > 1e-5]; lathe([(.13, -.02), (.168, -.015), (.15, .045), (.002, .07)], 12, 'cap', G['iron'], 5, 1, T((0, 0, .5)))
    if rope: tube([(math.cos(a) * .175, math.sin(a) * .175, .12 + a * .009) for a in [i * .6 for i in range(38)]], [.028, .028], 6, 'wrap', G['rope'], 74)
def coil(): tube([(math.cos(a) * (.3 - a * .0022), math.sin(a) * (.3 - a * .0022), .04 + a * .0068) for a in [i * .5 for i in range(50)]], [.038, .038], 6, 'coil', G['rope'], 110)
# ---------- the wild places, world units ----------
def tent():
    can = one('tentc', 'e2a838', 'weave', .95, .7, f=.5, cv=.08, edge=.1, dist=.3); dk = one('dark', '2c1c28', 'plain', 1., 0, ao=0); slab([(-1.2, 0), (1.2, 0), (.09, 1.84), (-.09, 1.84)], 1.25, 'tent', can, None, False, .04); sub = parts[-1]; slab([(-.8, 0), (.8, 0), (0, 1.45)], .02, 'inside', dk, T((0, -1.27, 0))); [slab([(s * .82, 0), (s * .3, .02), (0, 1.5), (s * .06, 1.55)][::-s], .035, 'flap', G['cream'], T((0, -1.31, 0)) @ RZ(s * .2), False, .01) for s in (-1, 1)]; [tube([(s * 1.3, y, 0), (-s * .18, y, 2.08)], [.05, .04], 7, 'pole', G['wv'], 2) for s in (-1, 1) for y in (-1.29, 1.29)]; tube([(0, -1.4, 1.86), (0, 1.4, 1.86)], [.045, .045], 7, 'ridge', G['wv'], 2); ball((0, -1.05, .1), (.55, .5, .13), 'bedroll', G['red'], 3); [tube([(s * 1.2, y, .02), (s * 1.75, y * 1.1, -.02)], [.012, .012], 4, 'guy', G['rope'], 1) for s in (-1, 1) for y in (-1, 1)]
def firepit(): [stone((math.cos(a) * .52, math.sin(a) * .52, .05), (.17, .14, .13), G['rock'], r, 3, .7) for a in [i / 9 * math.tau for i in range(9)]]; ch = one('char', '2c2226', 'wood', .95, .9, cv=.3); [tube([(math.cos(a) * .4, math.sin(a) * .4, .04), (-math.cos(a) * .08, -math.sin(a) * .08, .5)], [.075, .055], 8, 'log', ch if i % 2 else G['bark'], 2) for i, a in enumerate((.2, 1.5, 2.8, 4.1, 5.3))]; ball((0, 0, .0), (.4, .4, .06), 'ash', ch, 2)
def seat():
    k = len(parts); tube([(-.9, 0, .24), (0, .03, .26), (.9, 0, .24)], [.27, .25, .26], 14, 'seat', G['bark'], 9); [setattr(v, 'co', v.co + Vector((0, v.co.y, v.co.z - .25)).normalized() * .03 * noise.noise(Vector((v.co.x * 1.5, v.co.y * 9, v.co.z * 9)))) for v in parts[k].data.vertices]; cut = one('cut', 'd8b080', 'straw', .9, .6); [lathe([(.002, .0), (.235, 0), (.235, .015), (.002, .02)], 14, 'cut', cut, 3, 1, T((s * .905, 0, .24)) @ RY(s * 1.5708)) for s in (-1, 1)]
def snowman():
    sn = real_('snowm', 'a8bcdc', 'f2f6fc', 'ffffff', 'stucco', .8, .5, f=.6, cv=.05, up=.3, ao=.5, z=(0, 2)); org = one('carrot', 'f08030', 'plain', .5, .5); k = len(parts); [ball((0, 0, z), q, 's', sn, 4) for z, q in ((.52, .62), (1.27, .44), (1.86, .32))]; fuse(k, 'snowman', sn, .035, 2, lambda v, n: v + n * .025 * noise.noise(v * 4), 1.); lathe([(.06, 0), (.035, .2), (.004, .4)], 8, 'carrot', org, 4, 1, T((0, -.29, 1.86)) @ RX(1.65)); [ball((s * .115, -.29, 1.96), .04, 'coal', G['ink'], 2) for s in (-1, 1)]; [ball((0, -.42 - q * .08, 1.42 - q * .22), .042, 'coal', G['ink'], 2) for q in range(3)]; [ball((math.sin(a) * .15, -.285 + abs(a) * .025, 1.76 + (1 - math.cos(a)) * .1), .022, 'grin', G['ink'], 1) for a in (-.8, -.4, 0, .4, .8)]
    lathe([(.24, -.07), (.36, -.05), (.36, .06), (.24, .09)], 20, 'scarf', G['red'], 7, 1, T((0, 0, 1.6))); slab([(-.085, 0), (.085, 0), (.1, -.46), (-.08, -.48)], .035, 'tail', G['red'], T((.17, -.34, 1.6)) @ RX(-.25), True, .015); lathe([(.02, .46), (.22, .45), (.28, .0), (.33, -.01), (.31, .04), (.02, .15)], 16, 'bucket', G['iron'], 9, 1, T((0, .02, 2.1)) @ RY(.16)); [(tube([(s * .38, 0, 1.38), (s * .76, -.06, 1.58), (s * 1.06, -.1, 1.88)], [.035, .028, .016], 6, 'twig', G['bark'], 5), tube([(s * .82, -.065, 1.64), (s * 1.05, -.1, 1.62)], [.02, .01], 5, 'twig', G['bark'], 2)) for s in (-1, 1)]
def woodpile(): [(tube([((i % n - (n - 1) / 2) * .27, -.4, .13 + row * .235), ((i % n - (n - 1) / 2) * .27, .4, .13 + row * .235)], [.135, .13], 10, 'split', G['bark'], 1), lathe([(.002, 0), (.12, 0), (.12, .01), (.002, .012)], 10, 'cut', bpy.data.materials.get('cut') or one('cut', 'd8b080', 'straw', .9, .6), 3, 1, T(((i % n - (n - 1) / 2) * .27, -.402, .13 + row * .235)) @ RX(1.5708))) for row, n in enumerate((4, 3, 2)) for i in range(n)]
def hut(): # stilt hut with a thatched hat, authored small like the house
    bam = one('bamboo', 'd8b060', 'wood', .5, .6, f=.8, cv=.18, edge=.3); P = G['plank']; [tube([(x, y, -.6), (x, y, .42)], [.065, .06], 8, 'stilt', G['wv'], 2) for x in (-.7, .7) for y in (-.75, .5)]; [box((-.78 + i * .142, -.13, .45), (.134, 1.5, .06), 'deck', G['beam'], .014) for i in range(12)]
    for i in range(11): x = -.62 + i * .124; (tube([(x, -.32, .48), (x, -.32, 1.28)], [.064, .062], 7, 'wall', bam, 1) if not 2 <= i <= 4 else None); tube([(x, .5, .48), (x, .5, 1.28)], [.064, .062], 7, 'wall', bam, 1)
    [tube([(s * .64, -.3 + j * .12, .48), (s * .64, -.3 + j * .12, 1.28)], [.064, .062], 7, 'wall', bam, 1) for s in (-1, 1) for j in range(7)]; box((-.25, -.2, .88), (.4, .03, .8), 'doorway', bpy.data.materials['dark'], .004); tube([(-.62, -.4, 1.22), (.64, -.4, 1.22)], [.022, .022], 5, 'tie', G['wv'], 1); box((.33, -.41, .92), (.36, .05, .3), 'frame', G['beam'], .012); k = len(parts); box((.33, -.425, .92), (.28, .05, .22), 'pane', G['lampg'], .006); tint(k, 5)
    th = one('thatch', 'd0a048', 'wood', .95, 1., f=2.2, cv=.3, edge=.2, dist=.25)
    for i in range(4):
        R_ = 1.18 - i * .27; z = 1.2 + i * .25; ph = i * .7; jag = lambda v, R_=R_, ph=ph: Vector((v.x, v.y * .9 + .08, v.z - .07 * (math.hypot(v.x, v.y) / R_) ** 4 * (1 + math.sin(math.atan2(v.y, v.x) * 13 + ph)))); lathe([(.05, .02), (R_ * .85, .0), (R_, .0), (R_ * .72, .2), (R_ * .3, .44), (.03, .5)], 40, 'thatch', th, 7, 1, T((0, 0, z)), jag)
    ball((0, .08, 2.46), .07, 'knot', G['red'], 2); [box((-.25, -.98 - i * .14, .33 - i * .13), (.5, .15, .045), 'step', P[i], .012) for i in range(3)]
def umbrella():
    tube([(0, 0, -.2), (0, .28, 2.45)], [.045, .04], 8, 'pole', G['cream'], 2); M = T((0, .28, 2.42)) @ RX(-.115); n = 10
    for i in range(n):
        a, b = i / n * math.tau, (i + 1) / n * math.tau; V, F = [], []
        for j in range(5):
            u = j / 4; R_ = 1.5 * u; z = .42 * (1 - u ** 1.7) - (.06 if j == 4 else 0)
            for q, t in enumerate((a, (a + b) / 2, b)): V.append(M @ Vector((math.cos(t) * R_ * (.96 if q == 1 else 1), math.sin(t) * R_ * (.96 if q == 1 else 1), z - (.05 * u if q == 1 else 0))))
        for j in range(4): k = j * 3; F += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
        me = bpy.data.meshes.new('um'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.025); from_bm(bm, 'panel', G['red'] if i % 2 else G['cream'], True)
    ball(M @ Vector((0, 0, .45)), .07, 'knob', G['gold'], 2)
    tw = bmesh.new(); bmesh.ops.create_grid(tw, x_segments=8, y_segments=14, size=1); [setattr(v, 'co', Vector((v.co.x * .42 + .75, v.co.y * .85 - .9, .05 + .02 * noise.noise(v.co * 3)))) for v in tw.verts]; bmesh.ops.solidify(tw, geom=tw.faces[:], thickness=.03); from_bm(tw, 'towel', G['teal'], True)
def surfboard(): c = one('boardc', 'f4e8d0', 'plain', .2, .1); [(lambda bm: (bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1), from_bm(bm, 'board', m_, True, T((0, 0, .95)) @ RX(-.18) @ Matrix.Diagonal((*s, 1)))))(bmesh.new()) for m_, s in ((c, (.3, .05, 1.15)), (one('stripe', 'f08038', 'plain', .2, .1), (.09, .058, 1.1)))]
def shell(): c = one('shellc', 'f2b8a0', 'plain', .35, .6, cv=.2, f=.5); tube([(math.cos(a) * .2 * math.exp(-a * .16), math.sin(a) * .2 * math.exp(-a * .16), .17 + a * .024) for a in [i * .4 for i in range(36)]], [.17, .13, .09, .06, .035, .01], 9, 'whorl', c, 40); pose(0, RX(1.1))
def star(): pts = [((.3 if i % 2 == 0 else .12) * math.cos(i / 10 * math.tau), (.3 if i % 2 == 0 else .12) * math.sin(i / 10 * math.tau)) for i in range(10)]; slab(pts, .045, 'star', one('starc', 'e8683c', 'stucco', .85, 1., f=2.5), T((0, 0, .06)) @ RX(math.pi / 2), False, .03)
def coral(i):
    c = one('coral%d' % i, ('f07a8c', 'f09848')[i], 'stucco', .7, .9, f=1.8, cv=.2, z=(0, 1.2), grad=.25)
    def br(p, d, l, w, n): q = p + d * l; tube([p, p + d * l * .5 + Vector((r.uniform(-.06, .06), r.uniform(-.06, .06), 0)), q], [w, w * .85, w * .8], 7, 'coral', c, 3); ball(q, w * .86, 'bud', c, 2); [br(q, (d + Vector((r.uniform(-.8, .8), r.uniform(-.8, .8), .25))).normalized(), l * .72, w * .76, n - 1) for _ in range(2 + (n > 1))] if n else None
    k = len(parts); [br(Vector((x * .2, y * .2, -.2)), Vector((x * .5, y * .5, 1)).normalized(), .42, .12, 2) for x, y in ((0, 0), (1, .4), (-.7, .8))]; fuse(k, 'coral', c, .035, 1, None, 1.)
def clam(): c = one('clamc', 'f0dcc8', 'plain', .5, .5, cv=.2); [([ball((math.cos(a) * .42, 0, math.sin(a) * .42), (.36, .11, .13), 'clam', c, 3, (0, -a, 0)) for a in [math.pi * (i + .5) / 6 for i in range(6)]], pose(len(parts) - 6, RX(q))) for q in (-.55, -1.45)]; ball((0, -.2, .14), .12, 'pearl', one('pearl', 'fff8f4', 'plain', .1, 0), 3)
def rodprop(): # grip at the origin, pointing up
    RL.rod((0, 0, -.2), (0, 0, 1), 1.75, None)
    red = one('gripred', 'd84a3e', 'rubber', .3, .3)
    for o in parts:
        if o.name.startswith('cork'): o.data.materials.clear(); o.data.materials.append(red)
# ---------- trees, rocks, gulls: leaves are painted pale (class 6) so the game can tint and sway them ----------
def crown(c, s, m, n, r_, q0=.10, q1=.17): # a lumpy mass with loose leaves standing proud of it
    c = Vector(c); ball(c, s, 'crown', m, 4, lump=.3, freq=1.5, seed=r_.random() * 9); parts[-1]['cls'] = 6
    for _ in range(n):
        d = Vector((r_.gauss(0, 1), r_.gauss(0, 1), r_.gauss(.15, 1))).normalized(); p = c + Vector((d.x * s[0], d.y * s[1], d.z * s[2])) * r_.uniform(.98, 1.12); q = r_.uniform(q0, q1); M = T(p) @ d.to_track_quat('Y', 'Z').to_matrix().to_4x4() @ RY(r_.uniform(-3, 3)) @ RX(r_.uniform(.15, .8)); me = bpy.data.meshes.new('leaf'); me.from_pydata([M @ Vector(v) for v in ((0, -.05 * q, -.6 * q), (.62 * q, .08 * q, .1 * q), (0, -.03 * q, 1.2 * q), (-.62 * q, .08 * q, .1 * q))], [], [(0, 1, 2), (0, 2, 3)]); bm = bmesh.new(); bm.from_mesh(me); from_bm(bm, 'leaf', m, False); parts[-1]['cls'] = 6
def broadleaf(i):
    q = random.Random(30 + i); lf = [one('leaf%d%d' % (i, j), c, 'stucco', .75, .9, f=.45, cv=.32, edge=.25, ao=.75, dist=.6, z=(1.6, 4.3), grad=.35) for j, c in enumerate(('d8d8d0', 'ecece4'))]; b = G['bark']; ln = (.12, -.16)[i]
    tube([(0, 0, -.3), (ln, 0, .7), (-ln * .4, .05, 1.5), (ln * .8, 0, 2.4)], [.3, .19, .15, .11], 11, 'trunk', b, 9); [tube([(math.cos(a) * .1, math.sin(a) * .1, .3), (math.cos(a) * .34, math.sin(a) * .34, .06), (math.cos(a) * .6, math.sin(a) * .6, -.12)], [.14, .09, .03], 6, 'root', b, 3) for a in (.5, 2.4, 4.3)]; [tube([(0, 0, 1.5), (x * .6, y * .6, 1.95), (x, y, 2.4)], [.09, .07, .05], 6, 'limb', b, 3) for x, y in ((.7, .2), (-.65, -.3), (.1, .7))]
    L = (((0, 0, 3.05), (1.15, 1.05, .85)), ((.9, .25, 2.5), (.78, .72, .56)), ((-.85, -.2, 2.62), (.82, .76, .6)), ((.1, .85, 2.45), (.76, .72, .54)), ((.05, -.85, 2.6), (.72, .68, .52)), ((.1, .05, 3.7), (.68, .64, .52))) if i == 0 else (((-.1, 0, 2.9), (1.0, .95, .75)), ((.75, -.3, 2.35), (.68, .62, .48)), ((-.8, .35, 2.4), (.7, .66, .5)), ((-.2, -.75, 2.3), (.62, .56, .44)), ((.35, .4, 3.45), (.6, .56, .46)))
    [crown(c, s, lf[j % 2], 120, q) for j, (c, s) in enumerate(L)]
def pine(snow):
    q = random.Random(4); nd = one('needle', 'd2dcd8', 'wood', .85, 1., f=1.2, cv=.35, edge=.3, ao=.8, dist=.5); sn = RL.real('snowp', 'a8bcdc', 'f2f6fc', 'ffffff', 'stucco', .8, .5, f=.6, cv=.05, up=.3, ao=.4, z=(0, 4)) if snow else None
    tube([(0, 0, -.3), (.03, 0, 1.6)], [.24, .13], 9, 'trunk', G['bark'], 5)
    for i in range(5):
        u = i / 5; R_ = 1.28 * (1 - u * .8); z = .75 + i * .62; h = 1.15 - i * .07; ph = q.random() * 6; n = 9 - i; wob = [q.uniform(.86, 1.12) for _ in range(n)]
        def sc(v, R_=R_, ph=ph, n=n): a = math.atan2(v.y, v.x); k = (math.cos(a * n + ph) + 1) / 2; rr = math.hypot(v.x, v.y) / R_; return Vector((v.x * (.78 + .3 * k), v.y * (.78 + .3 * k), v.z - .3 * R_ * rr ** 2 * (.35 + .65 * k)))
        k0 = len(parts); lathe([(.02, .1), (R_ * .7, .03), (R_, .0), (R_ * .62, h * .36), (R_ * .26, h * .72), (.002, h)], 40, 'skirt', nd, 10, 1, T((q.uniform(-.04, .04), q.uniform(-.04, .04), z)) @ RZ(i), sc); tint(k0, 6)
        if snow: lathe([(R_ * .84, h * .13), (R_ * .83, h * .27), (R_ * .56, h * .54), (R_ * .27, h * .82), (.002, h * 1.12)], 40, 'snowcap', sn, 8, 1, T((0, 0, z + .05)) @ RZ(i), sc)
def palmtree():
    q = random.Random(2); lf = one('palmleaf', 'dce4d0', 'wood', .5, .9, axis='x', f=1.4, cv=.25, edge=.3, ao=.5, dist=.3); TR = [(0, 0, -.3), (.12, 0, 1.0), (.42, 0, 2.3), (.95, 0, 3.7)]; b = one('palmbark', '9a7050', 'wood', .9, 1., axis='x', f=1.5, cv=.3); tube(TR, [.26, .17, .14, .12], 11, 'trunk', b, 12)
    for c in curve(TR, 15)[1:-1]: lathe([(.13, -.05), (.2, .0), (.19, .03), (.12, .07)], 11, 'ring', b, 3, 1, T(c) @ RY(.2))
    top = Vector(TR[-1])
    for i in range(10):
        a = i / 10 * math.tau + .2; l = 1.95 * q.uniform(.88, 1.1); d = Vector((math.cos(a), math.sin(a), 0)); e = d.cross(Vector((0, 0, 1))); lift = q.uniform(.25, .5); V, F = [], []; n = 11
        sp = lambda u: top + d * l * u * (1 - .12 * u) + Vector((0, 0, lift * math.sin(u * 2.3) * 1.6 - u * u * 1.35))
        tube([sp(0), sp(.35), sp(.7), sp(.98)], [.035, .026, .016, .006], 5, 'rib', lf, 7); parts[-1]['cls'] = 6
        for s in (-1, 1):
            for j in range(n): # leaflets hang off the rib
                u = .1 + j / n * .88; p = sp(u); f = (sp(min(1, u + .03)) - sp(u - .03)).normalized(); w = .62 * math.sin(math.pi * min(1, u * .8 + .16)) ** .7; o = (e * s * .82 + f * .55 - Vector((0, 0, .42 + .2 * u))).normalized(); b0, b1 = p - f * .075, p + f * .085; m0 = p + o * w * .55; k = len(V); V += [b0, m0 - f * .07 + Vector((0, 0, .02)), p + o * w, m0 + f * .08 + Vector((0, 0, .02)), b1]; F.append((k, k + 1, k + 2, k + 3, k + 4) if s > 0 else (k + 4, k + 3, k + 2, k + 1, k))
        me = bpy.data.meshes.new('frond'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.014); from_bm(bm, 'frond', lf, False); parts[-1]['cls'] = 6
    nut = one('nut', '6a4830', 'wood', .7, .8); [ball(top + Vector((math.cos(t) * .2, math.sin(t) * .2, -.14)), (.15, .15, .17), 'nut', nut, 2) for t in (.3, 2.2, 4.4)]
def boulder(i): s = ((1, .9, .78), (1.15, .8, .6), (.85, .95, 1.05))[i]; q = random.Random(50 + i); stone((0, 0, s[2] * .3), s, G['rock'], q, 5, 1.); stone((s[0] * .75, -s[1] * .5, .02), (.42, .36, .3), G['rock'], q, 4, .9)
def drift(): # snow lying on a boulder
    sn = RL.real('snowd', 'a8bcdc', 'f2f6fc', 'ffffff', 'stucco', .8, .5, f=.6, cv=.05, up=.3, ao=.4); ball((0, 0, .82), (.82, .72, .3), 'drift', sn, 4, lump=.3, freq=2)
def floe(): ic = RL.real('floe', '5a9cc0', 'c8e8f4', 'ffffff', 'stucco', .25, .5, f=.4, cv=.08, up=.35, ao=.3); q = random.Random(3); slab([(math.cos(i / 9 * math.tau) * q.uniform(.75, 1.05), math.sin(i / 9 * math.tau) * q.uniform(.75, 1.05)) for i in range(9)], .1, 'floe', ic, RX(math.pi / 2), False, .05)
def bird(k): # body, wing, wing tip: the wing hinges at x = 0
    w = one('gullw', 'f6f4f0', 'plain', .8, .6, cv=.06, f=1.4); g = one('gullg', '8c9cb0', 'wood', .8, .8, axis='y', f=1.5, cv=.2); o = one('beakm', 'f0952c', 'plain', .4, .2)
    if k == 0:
        i = len(parts); ball((0, .04, 0), (.115, .27, .1), 'b', w, 4); ball((0, -.24, .055), (.078, .09, .076), 'b', w, 3); fuse(i, 'gull', w, .014, 3, None, 1.); lathe([(.026, 0), (.02, .06), (.004, .1)], 8, 'beak', o, 4, .8, T((0, -.31, .045)) @ RX(1.7)); [ball((s * .062, -.275, .075), .013, 'eye', G['ink'], 1) for s in (-1, 1)]; [slab([(-.02, 0), (.02, 0), (.045, .2), (-.045, .2)], .01, 'tail', w, T((a * .16, .26, .01)) @ RZ(-a) @ RX(-1.5), False, .004) for a in (-.35, 0, .35)]; return
    prof = [(0, -.13, .13), (.12, -.15, .13), (.24, -.17, .12), (.34, -.16, .11)] if k == 1 else [(0, -.16, .11), (.14, -.12, .12), (.28, -.05, .12), (.4, .04, .12), (.48, .1, .12)]
    for nm, m, z, sh in (('under', w, 0, 1.), ('top', g, .012, .86)): V = [p for x, a, b in prof for p in ((x, a, z), (x, (a + b) / 2 - .02, z + .03), (x, a + (b - a) * sh, z))]; F = [f for j in range(len(prof) - 1) for f in ((3 * j, 3 * j + 3, 3 * j + 4, 3 * j + 1), (3 * j + 1, 3 * j + 4, 3 * j + 5, 3 * j + 2))]; me = bpy.data.meshes.new(nm); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.012); from_bm(bm, nm, m, True)
    if k == 2: slab([(.3, -.03), (.42, .055), (.5, .105), (.42, .125), (.3, .11)], .016, 'tip', G['ink'], T((0, 0, .022)) @ RX(math.pi / 2) @ Matrix.Diagonal((1, 1, -1, 1)), False, .003)
SHEETS = dict(house=(2048, [('house', house, 9000), ('shopfront', shopfront, 1700), ('snowroof', snowroof, 1500)]),
    quay=(2048, [('lighthouse', lighthouse, 3600), ('stall', stall, 3800), ('boat', boat, 1700), ('lamp', lamppost, 520), ('crate', crate, 900), ('crateshut', lambda: crate(False), 300), ('barrel', barrel, 1000), ('sign', signpost, 420), ('plank0', lambda: plank(0), 80), ('plank1', lambda: plank(1), 80), ('plank2', lambda: plank(2), 80), ('pile', lambda: pile(False), 200), ('pilerope', lambda: pile(True), 640), ('coil', coil, 700)]),
    wild=(2048, [('tent', tent, 1000), ('firepit', firepit, 700), ('seat', seat, 300), ('snowman', snowman, 1700), ('woodpile', woodpile, 500), ('hut', hut, 2800), ('umbrella', umbrella, 900), ('surfboard', surfboard, 420), ('shell', shell, 320), ('star', star, 140), ('coral0', lambda: coral(0), 700), ('coral1', lambda: coral(1), 700), ('clam', clam, 520)]),
    nature=(2048, [('leafy0', lambda: broadleaf(0), 2700), ('leafy1', lambda: broadleaf(1), 2300), ('pine', lambda: pine(True), 1500), ('palm', palmtree, 1500), ('rock0', lambda: boulder(0), 260), ('rock1', lambda: boulder(1), 260), ('rock2', lambda: boulder(2), 260), ('drift', drift, 130), ('floe', floe, 60), ('gull', lambda: bird(0), 420), ('wing', lambda: bird(1), 60), ('wingtip', lambda: bird(2), 90)]),
    rod=(512, [('rod', rodprop, 900)]))
FISHES = ['sardine', 'dabber', 'clerk', 'minnow', 'carp', 'eel', 'smelt', 'pike', 'aurora', 'button', 'parasol', 'lantern', 'moonjaw']
if __name__ == '__main__':
    small = '--draft' in sys.argv
    for w in WORDS:
        random.seed(1); r.seed(7)
        if w == 'fish':
            for i in range(13): RL.KIND['b%d' % i] = ('scale', .26, .4, dict(f=1.5 if i < 12 else .8, cv=.08)); RL.KIND['n%d' % i] = ('plain', .36, .5, {})
            RL.KIND['b4c'] = ('scale', .26, .4, dict(f=1.5)); names = iter(FISHES)
            def catch(k, M): n = next(names); prop(n, 3000 if n == 'moonjaw' else 1900)
            cove.pose = catch; cove.n_fish(); sheet('fish', 1024 if small else 2048); continue
        cove.pose = kit.pose; G = mats(); size, L = SHEETS[w]
        for n, fn, tr in L: fn(); prop(n, tr)
        sheet(w, size // 2 if small else size)
        for m in list(bpy.data.materials): m.name = 'old_' + m.name
    print('DONE')

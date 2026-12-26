# The same quay at three steps of realism. F=real.py V="r1 r2 r3" sh art/bake.sh   (r1 crafted, r2 natural, r3 cinematic)
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, kit, cove
from kit import *
from cove import T, RZ, RX, RY, SC, mixh
from mathutils.bvhtree import BVHTree
flatpaint = kit.paint
LV = 1

# ---------- materials with grain, bump and shine ----------
def real(name, dark, mid, light, kind='plain', rough=.8, bump=.3, f=1., axis='z', cv=.12, rv=.15, wet=None, spots=(), fade=None, z=(0, 1), k=5, **o):
    m = flatpaint(name, dark, mid, light, z, k, **{**dict(grad=.15, dab=.07 / LV, edge=.12, ao=.45), **o}); nt = m.node_tree; N, L = nt.nodes, nt.links
    em = next(n for n in N if n.type == 'EMISSION'); out = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); col = em.inputs[0].links[0].from_socket; geo = N.new('ShaderNodeNewGeometry'); P = geo.outputs['Position']
    def M(op, a, b=0., c=None, clamp=False):
        n = N.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b) if c is None else (a, b, c)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    def noi(sc, det=4, ro=.55, st=(1, 1, 1), dist=0.):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = [s * sc for s in st]; L.new(P, mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = ro; n.inputs['Distortion'].default_value = dist; L.new(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def vor(sc, feat='F1', rnd=1., st=(1, 1, 1), rot=(0, 0, 0)):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = [s * sc for s in st]; mp.inputs['Rotation'].default_value = rot; L.new(P, mp.inputs[0]); n = N.new('ShaderNodeTexVoronoi'); n.feature = feat; n.inputs['Scale'].default_value = 1; n.inputs['Randomness'].default_value = rnd; L.new(mp.outputs[0], n.inputs['Vector']); return n.outputs['Distance']
    s = N.new('ShaderNodeSeparateXYZ'); L.new(P, s.inputs[0]); X, Y, Z = s.outputs; sin = lambda a, q: M('MULTIPLY_ADD', M('SINE', M('MULTIPLY', a, q)), .5, .5)
    if kind == 'wood': st = {'x': (.6, 9, 9), 'y': (9, .6, 9), 'z': (9, 9, .6)}[axis]; h = M('ADD', M('MULTIPLY', noi(3.2 * f, 5, .6, st, .6), .7), M('MULTIPLY', noi(11 * f, 2, .5, st), .3))
    elif kind == 'weave': h = M('ADD', M('MULTIPLY', M('MULTIPLY', sin(M('ADD', X, Y), 260 * f), sin(Z, 260 * f)), .5), M('MULTIPLY', noi(9, 5), .5))
    elif kind == 'knit': h = M('ADD', M('MULTIPLY', M('MULTIPLY', sin(M('ADD', X, M('MULTIPLY', Y, .6)), 150 * f), sin(M('ADD', Z, M('MULTIPLY', sin(X, 75 * f), .01)), 120 * f)), .75), M('MULTIPLY', noi(12, 3), .25))
    elif kind == 'stone': h = M('ADD', M('MULTIPLY', noi(3.5 * f, 9, .62), .75), M('MULTIPLY', M('MINIMUM', M('MULTIPLY', vor(3 * f, 'DISTANCE_TO_EDGE'), 9), 1.), .25))
    elif kind == 'sand': h = M('ADD', M('MULTIPLY', noi(75 * f, 3, .7), .5), M('MULTIPLY', sin(M('ADD', M('ADD', Y, M('MULTIPLY', X, .35)), M('MULTIPLY', noi(2.2, 3), .5)), 44), .3))
    elif kind == 'stucco': h = noi(13 * f, 7, .65)
    elif kind == 'skin': h = M('ADD', M('MULTIPLY', vor(75 * f), .5), M('MULTIPLY', noi(14, 4), .5))
    elif kind == 'scale': h = M('SUBTRACT', 1., vor(24 * f, 'F1', .12, (1, .25, 1), (0, .785, 0)))
    elif kind == 'straw': # plaited rings round a hat crown
        r_ = M('SQRT', M('ADD', M('MULTIPLY', X, X), M('MULTIPLY', M('SUBTRACT', Y, .03), M('SUBTRACT', Y, .03)))); an = M('ARCTAN2', X, M('SUBTRACT', Y, .03)); h = M('ADD', M('MULTIPLY', M('MULTIPLY', sin(M('ADD', r_, Z), 230 * f), sin(M('ADD', an, M('MULTIPLY', r_, 9)), 70)), .8), M('MULTIPLY', noi(14, 4), .2))
    elif kind == 'rubber': h = M('ADD', M('MULTIPLY', noi(5 * f, 3), .8), M('MULTIPLY', noi(60 * f, 2), .2))
    else: h = noi(22 * f, 5, .6)
    def mix(c, f_, b):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; L.new(f_, n.inputs[0]) if not isinstance(f_, (int, float)) else setattr(n.inputs[0], 'default_value', f_); L.new(c, n.inputs[6]); n.inputs[7].default_value = rgb(b); return n.outputs[2]
    d = M('SUBTRACT', h, .5); col = mix(col, M('MULTIPLY', M('MULTIPLY', d, -1.), cv * 6, None, True), mixh(dark, '1a1020', .35)); col = mix(col, M('MULTIPLY', d, cv * 4, None, True), light); ro = M('MULTIPLY_ADD', d, rv, rough)
    if fade: # second colour towards one side: (origin, direction, width, hex)
        q = N.new('ShaderNodeVectorMath'); q.operation = 'DOT_PRODUCT'; L.new(P, q.inputs[0]); q.inputs[1].default_value = Vector(fade[1]).normalized(); col = mix(col, M('MULTIPLY_ADD', M('SUBTRACT', q.outputs['Value'], Vector(fade[0]).dot(Vector(fade[1]).normalized())), 1 / fade[2], M('MULTIPLY', d, .5), True), fade[3])
    for c, r, hx, am in spots: # soft blushes of colour at points
        q = N.new('ShaderNodeVectorMath'); q.operation = 'DISTANCE'; L.new(P, q.inputs[0]); q.inputs[1].default_value = c; t = M('SUBTRACT', 1., M('DIVIDE', q.outputs['Value'], r), None, True); col = mix(col, M('MULTIPLY', M('SMOOTH_MIN', t, 1., .1), am), hx)
    if wet is not None: w = M('MULTIPLY', M('SUBTRACT', M('ADD', wet, M('MULTIPLY', M('SUBTRACT', noi(3, 4), .5), .22)), Z), 9, None, True); col = mix(col, M('MULTIPLY', w, .62), mixh(dark, '20202c', .5)); ro = M('SUBTRACT', ro, M('MULTIPLY', w, .5))
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = min(1, bump); b.inputs['Distance'].default_value = .02; L.new(h, b.inputs['Height']); p = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], p.inputs['Normal']); L.new(M('MAXIMUM', M('MINIMUM', ro, 1.), .06), p.inputs['Roughness']); L.new(col, em.inputs[0]); L.new(p.outputs[0], out.inputs[0]); m['bsdf'] = p.name; return m
def one(n, c, kind='plain', rough=.8, bump=.3, **o): return real(n, mixh(c, '241434', .38), c, mixh(c, 'fff2d0', .38), kind, rough, bump, **o)
# the Misty Cove builders ask for paint by name: hand them real surfaces instead
KIND = dict(sand=('sand', .95, .5, dict(wet=-.38)), grass=('plain', .95, .5), rock=('stone', .85, .8, dict(wet=-.42)), wall=('stucco', .92, .5), roof=('plain', .8, .5), teal=('wood', .5, .35), door=('wood', .55, .5), red=('wood', .5, .3), white=('weave', .85, .3), cream=('weave', .85, .3), wood=('wood', .75, .8, dict(axis='x')), iron=('plain', .4, .3), gold=('plain', .35, .3), glow=('plain', .15, 0), ink=('plain', .15, 0), fb=('scale', .25, .5), ff=('plain', .4, .3), grey=('plain', .8, .4), orange=('plain', .5, .3))
def swap(name, dark, mid, light, z=(0, 1), scale=7, stretch=.45, **o):
    kd, ro, bu, *x = KIND.get(name, ('plain', .8, .3)); return real(name, dark, mid, light, kd, ro, bu, z=z, k=scale, stretch=stretch, **(x[0] if x else {}), **o)
cove.paint = swap; cove.flat = lambda n, c: swap(n, c, c, c, dab=0, ao=0, edge=0, grad=0, up=0)

def bake_pbr(name, size):
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    ob = bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); ob.name = name; parts.clear(); t = time.time()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=.78 if name == 'hero_me' else 1.15, island_margin=.002, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); ms = list({m.name: m for m in ob.data.materials}.values()); im = {}
    for kind in ('EMIT', 'NORMAL', 'ROUGHNESS'):
        g = im[kind] = bpy.data.images.new(name + kind, size, size); g.colorspace_settings.name = 'sRGB' if kind == 'EMIT' else 'Non-Color'; S.cycles.samples = (24 if kit.SIZE > 1024 else 8) if kind == 'EMIT' else 4
        for m in ms:
            nt = m.node_tree; n = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = g; nt.nodes.active = n; out = next(q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL'); src = next(q for q in nt.nodes if q.type == 'EMISSION') if kind == 'EMIT' else nt.nodes[m['bsdf']]; nt.links.new(src.outputs[0], out.inputs[0])
        bpy.ops.object.bake(type=kind, margin=8, use_clear=True); g.pack()
    f = bpy.data.materials.new(name + '_real'); f.use_nodes = True; nt = f.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = 0; I = {}
    for kd, g in im.items(): I[kd] = nt.nodes.new('ShaderNodeTexImage'); I[kd].image = g
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(I['EMIT'].outputs[0], b.inputs['Base Color']); nt.links.new(I['NORMAL'].outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(I['ROUGHNESS'].outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness'])
    ob.data.materials.clear(); ob.data.materials.append(f); ob.data.polygons.foreach_set('material_index', [0] * len(ob.data.polygons)); ob.data.calc_loop_triangles(); print('BAKED', name, round(time.time() - t, 1), 's'); print('TRIS', name, len(ob.data.loop_triangles))
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), use_selection=True, export_image_format='JPEG', export_jpeg_quality=88); ob.hide_render = True

# ---------- sculpting ----------
TMP = None
def fuse(k, name, mat, vox, smooth=4, fn=None, keep=1.):
    """Melt everything since parts[k] into one continuous skin, then shape it vertex by vertex."""
    bm = bmesh.new()
    for o in parts[k:]: bm.from_mesh(o.data); bpy.data.objects.remove(o)
    del parts[k:]; me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('f', me); S.collection.objects.link(ob); m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; q = ob.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = smooth
    bm = bmesh.new(); bm.from_object(ob, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(ob); bm.normal_update()
    if fn:
        new = [fn(v.co.copy(), v.normal.copy()) for v in bm.verts]
        for v, c in zip(bm.verts, new): v.co = c
    if keep < 1:
        me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('d', me); S.collection.objects.link(ob); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = keep; bm = bmesh.new(); bm.from_object(ob, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(ob)
    return from_bm(bm, name, mat, True)
def tree(*obs):
    V, F = [], []
    for o in obs: n = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[n + i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(V, F)
def fall(d, r): t = max(0, 1 - d / r); return t * t * (3 - 2 * t)
fbm = lambda p, o=4: sum(noise.noise(p * 2 ** i) / 2 ** i for i in range(o))
def stone(c, s, mat, r, sub=5, amp=1.):
    cuts = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(.62, .88)) for _ in range(13)]; o = Vector((r.random() * 50, r.random() * 50, 0)); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        p = v.co.copy()
        for d, l in cuts: q = p.dot(d); p -= d * max(0, q - l) * .88
        p *= 1.2 + amp * (.12 * fbm(p * 1.6 + o, 3) + .05 * abs(noise.noise(p * 6 + o))); v.co = Vector((p.x * s[0], p.y * s[1], p.z * s[2]))
    return from_bm(bm, 'rock', mat, True, T(c) @ RZ(r.uniform(0, 6)))
def rays(A, B, tips, mat, n=16, rows=5, bow=.0, th=.005, M=None): # a fin: ridged rays fanning from base A-B to the tip outline
    A, B = Vector(A), Vector(B); C = curve(tips, n); V, F = [], []
    for i in range(n + 1):
        a = A.lerp(B, i / n); b = C[i] * (1 if i % 2 else .965) + a * (0 if i % 2 else .035)
        for j in range(rows + 1): u = j / rows; p = a.lerp(b, u); p.y += (.0035 if i % 2 else -.0035) * (.05 + 1.35 * u) + bow * u * u; V.append(p)
    for i in range(n):
        for j in range(rows): k = i * (rows + 1) + j; F.append((k, k + 1, k + rows + 2, k + rows + 1))
    me = bpy.data.meshes.new('fin'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=th); lo, hi = [[f(v[i] for v in V) for i in range(3)] for f in (min, max)]
    for v in bm.verts: v.co = Vector([max(lo[i] - .005, min(hi[i] + .005, v.co[i])) for i in range(3)]) # tight folds at the root can shoot out as spikes
    return from_bm(bm, 'fin', mat, True, M)
def carp(M): # head at local -Z, about .56 long
    c = M @ Vector((0, 0, 0)); belly = (M.to_3x3() @ Vector((-1, 0, 0))).normalized(); body = real('carp', '8a2418', 'e85a2a', 'ffb060', 'scale', .22, .7, f=1.5, cv=.2, fade=(tuple(c + belly * .025), tuple(belly), .07, 'fbe6c8'), z=(-9, 9), grad=0, up=0, ao=.25); head = real('carph', '9a2c1c', 'e4582c', 'ffa860', 'plain', .2, .2, fade=(tuple(c + belly * .025), tuple(belly), .07, 'fbe6c8'), z=(-9, 9), grad=0, up=0, ao=.25); fin = one('carpf', 'd84424', 'plain', .35, .3, ao=.2); wh = one('fishw', 'f8e8b0', 'plain', .1, 0, ao=0); k = len(parts)
    P = [(.004, -.29), (.034, -.275), (.062, -.235), (.088, -.17), (.108, -.08), (.106, 0), (.082, .1), (.05, .18), (.031, .235), (.034, .265)]; lathe(P, 36, 'body', body, 40, .56); lathe([(r + .003, z) for r, z in P if z < -.13] + [(.09, -.15)], 32, 'fhead', head, 16, .57)
    rays((.0, 0, .245), (.0, 0, .262), [(-.105, 0, .37), (-.07, 0, .355), (-.02, 0, .32), (.0, 0, .315), (.02, 0, .32), (.075, 0, .355), (.11, 0, .375)], fin, 22, 5, .02); rays((.1, 0, -.1), (.075, 0, .11), [(.165, 0, -.03), (.175, 0, .03), (.15, 0, .09), (.115, 0, .15)], fin, 18, 4, .01); rays((-.075, 0, .1), (-.045, 0, .18), [(-.13, 0, .16), (-.12, 0, .21), (-.08, 0, .225)], fin, 10, 3); rays((-.1, 0, -.02), (-.09, 0, .04), [(-.155, 0, .06), (-.14, 0, .1), (-.11, 0, .1)], fin, 8, 3)
    for a in (-1, 1):
        rays((-.045, a * .045, -.13), (-.02, a * .05, -.115), [(-.13, a * .1, -.03), (-.09, a * .125, -.0), (-.04, a * .11, .0)], fin, 10, 3); ball((.03, a * .034, -.222), (.017, .011, .017), 'fe', wh, 3); ball((.03, a * .0415, -.222), (.0105, .006, .0105), 'fp', cove.bpy.data.materials['ink'], 2); tube([(.07, a * .025, -.165), (.04, a * .05, -.143), (-.01, a * .056, -.138), (-.055, a * .03, -.165)], [.0035, .0045, .003], 6, 'gill', head, 12); tube([(-.012, a * .016, -.272), (-.03, a * .024, -.255), (-.05, a * .02, -.235)], [.005, .003], 6, 'lip', fin, 6); tube([(-.03, a * .024, -.258), (-.055, a * .035, -.27), (-.075, a * .036, -.255)], [.003, .001], 5, 'barbel', fin, 6)
    pose(k, M)
def fist(M, skin, s=1.): # a hand closed round local Z, wrist towards +Y
    k = len(parts); ball((.012, .036, 0), (.03, .032, .047), 'palm', skin, 3); tube([(.01, .05, -.004), (.008, .115, -.01)], [.031, .029], 10, 'wrist', skin, 3)
    for i in range(4): z = (i - 1.5) * .0225; q = 1 - .06 * abs(i - 1.3); tube([(math.cos(a) * .0265 * q, math.sin(a) * .029 * q, z + .002 * math.sin(a)) for a in (.9, .1, -.75, -1.6, -2.5, -3.3)], [.0125 * q, .0125 * q, .0118 * q, .0105 * q], 9, 'finger', skin, 14)
    tube([(.0, .045, .032), (-.024, .018, .036), (-.03, -.012, .031), (-.013, -.034, .024)], [.0155, .0145, .0135, .011], 9, 'thumb', skin, 10); fuse(k, 'hand', skin, .0042, 2, None, .5); pose(k, M @ SC(s))
def grip(at, wrist, axis): # frame for fist(): Z along the pole, Y towards the wrist
    z = Vector(axis).normalized(); y = Vector(wrist) - Vector(at); y = (y - z * y.dot(z)).normalized(); x = y.cross(z); return T(at) @ Matrix((x, y, z)).transposed().to_4x4()
def rod(A, d, L, hand): # cork, reel, guides, bending tip
    A, d = Vector(A), Vector(d).normalized(); cork = one('cork', 'c89058', 'stucco', .8, .5, f=3); cane = one('cane', '9a5a30', 'wood', .3, .3, axis='z'); br = one('brass', 'e0b050', 'plain', .25, .1); dk = one('steel', '3a4250', 'plain', .3, .1); tube([A, A + d * .16], [.017, .019], 14, 'cork', cork, 5); tube([A + d * .25, A + d * .42], [.019, .013], 14, 'cork', cork, 6); tube([A + d * .15, A + d * .27], [.014, .014], 12, 'seat', dk, 2); P = [A + d * .4, A + d * (L * .5), A + d * (L * .8) + Vector((0, -.03, 0)), A + d * L + Vector((0, -.14, -.03))]; tube(P, [.0125, .009, .006, .003], 9, 'cane', cane, 24); C = curve(P, 24)
    [tube([p + Vector((math.cos(a) * .013, -.016 + math.sin(a) * .013, 0)) for a in [i / 10 * math.tau for i in range(11)]], [.0025, .0025], 5, 'guide', br, 16) for p in C[4::4]]; q = A + d * .21 + Vector((0, -.05, 0)); M = T(q) @ RY(math.pi / 2); lathe([(.008, -.022), (.036, -.022), (.036, -.017), (.022, -.015), (.022, .015), (.036, .017), (.036, .022), (.008, .024)], 24, 'reel', br, 16, 1, M); tube([q + Vector((.022, 0, 0)), q + Vector((.036, 0, 0)), q + Vector((.036, 0, -.03))], [.004, .004], 6, 'crank', dk, 6); ball(q + Vector((.048, 0, -.03)), (.012, .007, .007), 'knob', cork, 2); return C

# ---------- the angler ----------
def me_crafted():
    """Same shapes as the approved sample, in rubber, wool and cork."""
    m = dict(ink=one('ink', '1c1624', 'plain', .08, 0, ao=0), white=one('wht', 'ffffff', 'plain', .1, 0, ao=0), pink=one('pink', 'f58a72', 'skin', .55, .1, ao=0), mouth=one('mouth', '6a2030', 'plain', .4, 0, ao=0)); yel = real('yellow', 'b06a10', 'ffc02a', 'ffe070', 'rubber', .32, .25, z=(0, 1.3), cv=.06, dist=.25); cream = one('cream', 'f4e6cc', 'plain', .95, .8, f=2.2, cv=.08); red = one('red', 'd8382e', 'rubber', .16, .1); hair = one('hair', '7a3c26', 'wood', .5, .6, axis='x', f=1.5); C = (0, -.135, .93); R = (.228, .225, .215); skin = real('skin', 'c87a58', 'f8c09a', 'ffe0c4', 'skin', .5, .12, z=(.7, 1.15), ao=.35, cv=.05, spots=[((s * .14, -.31, .88), .12, 'f07a60', .55) for s in (-1, 1)] + [((0, -.37, .92), .06, 'f08468', .5)])
    cove.hooded(yel, cream, 1.); f = cove.face(m, skin, hair, C, R, ears=False); tube([(math.cos(a) * .232, -.262 + .075 * math.cos(a) ** 2 + .03 * math.sin(a), .935 + math.sin(a) * .222) for a in [i / 16 * math.tau for i in range(17)]], [.045, .045], 12, 'rim', yel, 48); [ball(f(x, .155, -.01), (.05, .035, .034), 'fringe', hair, 3, (0, r, 0)) for x, r in ((-.07, .5), (0, .1), (.065, -.35))]
    horn = one('horn', 'e8d8b0', 'wood', .35, .2, axis='x'); [(tube([(-.035, y - .004, z), (.035, y - .004, z)], [.014, .018, .014], 9, 'toggle', horn, 6), tube([(-.075, y + .012, z), (0, y - .02, z), (.075, y + .012, z)], [.006, .006], 6, 'loop', m['ink'], 8)) for z, y in ((.62, -.292), (.5, -.302), (.38, -.318))]; tube([(.0, -.27, .7), (0, -.292, .5), (0, -.33, .24)], [.006, .006], 6, 'seam', yel, 14)
    cove.arm(-1, (-.42, -.12, .6), (-.4, -.36, .74), yel, cream, skin); cove.arm(1, (.42, -.12, .5), (.37, -.34, .6), yel, cream, skin); cove.boots(m, red, cream); rod((.4, -.34, .36), (-.06, .06, 1), 1.75, None); tube([(-.4, -.37, .74), (-.4, -.39, .62)], [.003, .003], 5, 'line', cream, 2); carp(T((-.42, -.41, .36)) @ RZ(.45) @ RX(math.pi) @ RY(.08) @ SC(.95))
def me_natural(L):
    A = L == 3; hr, hz, hem, sz, sw, w1, w2, ar, ak = (.176, 1.5, .6, 1.25, .165, .232, .178, .064, 1.) if A else (.232, 1.24, .4, .95, .17, .272, .2, .078, .84); hc = Vector((0, -.035, hz)); HM = T(hc) @ SC(hr); W = lambda p: tuple(HM @ Vector(p))
    ink = one('ink', '14101a', 'plain', .06, 0, ao=0); yel = real('coat', '8a4e0c', 'eaa41e' if A else 'f6b426', 'ffdc70', 'rubber', .36, .4, z=(hem, hz + hr), cv=.1, dist=.12, ao=.7, grad=.12); knit = one('knit', 'e8dcc4', 'knit', .95, .8, f=1.2); navy = one('denim', '34466a', 'weave', .9, .5); red = one('boot', 'b83028' if A else 'd03a2e', 'rubber', .2, .15, dist=.1, spots=[((s * .1, -.08, 0), .13, '5a3a2a', .5 if A else .2) for s in (-1, 1)]); horn = one('horn', 'd8c49a', 'wood', .35, .2, axis='x'); hair = one('hair', '6a3622', 'wood', .45, .8, axis='z', f=3)
    skin = real('skin', 'd08a68', 'f0b48e' if A else 'f8c4a0', 'ffe0c8', 'skin', .5, .1, z=(hz - hr, hz + hr), ao=.22, dist=.05, cv=.02, rv=.1, dab=.02, edge=0, f=2.4 if A else 1.7, spots=[(W((s * .45, -.78, -.25)), hr * .5, 'f08468', .55) for s in (-1, 1)] + [(W((0, -1.08, -.2)), hr * .3, 'f0866c', .5)])
    # coat, sleeves and hood melted into one garment
    sh = [Vector((s * sw, 0, sz)) for s in (-1, 1)]; el = [Vector((-sw - .13 * ak, -.05, sz - .23 * ak)), Vector((sw + .12 * ak, .03, sz - .27 * ak))]; wr = [Vector((-sw - .17 * ak, -.29 * ak, sz - .06 * ak)), Vector((sw + .1 * ak, -.23 * ak, sz - .2 * ak))]; k = len(parts)
    def folds(v): a = math.atan2(v.y, v.x); t = max(0, min(1, (sz - .1 - v.z) / (sz - hem))); q = 1 + t * t * (.055 * math.sin(a * 6 + .7) + .035 * math.sin(a * 11 + 2 + v.z * 3)); return Vector((v.x * q, v.y * q, v.z - t * t * .012 * math.sin(a * 5)))
    prof = [(w1 * .86, hem + .02), (w1 * .95, hem), (w1, hem + .01), (w1 * .95, hem + (sz - hem) * .3), (w2 * 1.04, hem + (sz - hem) * .58), (w2 * 1.08, sz - .1), (w2 * .95, sz - .0), (hr * .62, sz + .075), (.02, sz + .1)]; lathe([(.02, hem + .06)] + prof, 80, 'c', yel, 46, .74, None, folds)
    for i in (0, 1): d = (wr[i] - el[i]).normalized(); tube([sh[i] * .8 + Vector((0, 0, sz * .2)), sh[i], el[i], wr[i] - d * .015], [ar * 1.05, ar * 1.12, ar, ar * .93], 18, 's', yel, 26); tube([wr[i] - d * .05, wr[i] - d * .005], [ar * 1.03, ar * 1.05], 18, 'cuff', yel, 2)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1.27); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < 0 and (v.co.x / .82) ** 2 + ((v.co.z + .02) / .98) ** 2 < 1], context='VERTS')
    for v in bm.verts: p = v.co; q = max(0, p.z - .75) * max(0, p.y + .7); v.co = Vector((p.x * (1 - .08 * max(0, p.z)), p.y * 1.04 + .06 + q * .55, p.z + q * .32))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.13); from_bm(bm, 'h', yel, True, HM); RR = [Vector((.83 * math.cos(a), 0, -.02 + .99 * math.sin(a))) for a in [i / 32 * math.tau for i in range(33)]]; RR = [Vector((p.x, -math.sqrt(1.61 - p.x ** 2 - p.z ** 2), p.z)) for p in RR]; tube([HM @ Vector((p.x * (1 - .08 * max(0, p.z)), p.y * 1.04 + .06, p.z)) for p in RR], [hr * .1, hr * .1], 14, 'roll', yel, 96); tube([Vector((0, .03, sz + .01)), hc + Vector((0, .05, -hr * .7))], [hr * .85, hr * .92], 20, 'n', yel, 5)
    def crease(v, n):
        o = 0
        for i in (0, 1): d = (wr[i] - sh[i]).normalized(); o += fall((v - el[i]).length, .2 * ak) * .0075 * math.sin((v - el[i]).dot(d) * 95 + 2.5 * noise.noise(v * 9)) + fall((v - sh[i]).length, .14) * .004 * math.sin((v - sh[i]).dot(d) * 80 + 3 * noise.noise(v * 11))
        g = noise.noise(Vector((v.x * 7, v.y * 7, v.z * 3.2))); o += (.007 if v.z < hz - hr else .0015) * g + .004 * (1 - abs(noise.noise(Vector((v.x * 9, v.y * 9, v.z * 5)) + Vector((4, 1, 2)))) * 3) * (1 if v.z < hz - hr else .15); return v + n * o
    coat = fuse(k, 'coat', yel, .0085, 3, crease, .55); B = tree(coat)
    def on(x, z, out=0.): p, n, i, d = B.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0))); return (p + n * out, n) if p else (Vector((x, -.2, z)), Vector((0, -1, 0)))
    zs = [hem + .02 + (sz - hem - .06) * i / 14 for i in range(15)]; [tube([on(x, z, .001)[0] for z in zs], [.0035, .0035], 6, 'seam', yel, 30) for x in (.05,)]
    for i in range(4): z = sz - .07 - i * (sz - hem) * .17; p, n = on(.002, z, .012); tube([p + Vector((-.03, .004, 0)), p, p + Vector((.03, .004, 0))], [.007, .0105, .007], 9, 'toggle', horn, 8); [tube([on(s * .062, z, .002)[0], on(s * .035, z + .006, .007)[0], p + Vector((s * .008, -.003, 0))], [.0032, .0032], 6, 'cord', ink, 8) for s in (-1, 1)]
    for s in (-1, 1):
        pz = hem + (sz - hem) * .36; p, n = on(s * w1 * .56, pz, .003); Q = T(p) @ n.to_track_quat('-Y', 'Z').to_matrix().to_4x4(); q = .075 if A else .085; kk = len(parts); box((0, 0, -.045), (q * 1.5, .012, .11), 'pocket', yel, .005); box((0, -.005, .015), (q * 1.62, .014, .042), 'flap', yel, .006); ball((0, -.014, .006), (.008, .005, .008), 'snap', horn, 2); pose(kk, Q)
    for i in (0, 1): d = (wr[i] - el[i]).normalized(); tube([wr[i] - d * .02, wr[i] + d * .022], [ar * .74, ar * .66], 18, 'ribbing', knit, 4)
    # legs and boots
    bh = .3 if A else .2; br_ = .062 if A else .082
    for s in (-1, 1):
        x = s * (.085 if A else .105); y = -.03 * s; tube([(x * .9, y * .3, hem + .12), (x, y * .6, (hem + bh) / 2), (x, y, bh - .03)], [br_ * 1.25, br_ * 1.12, br_ * .98], 18, 'leg', navy, 12); k = len(parts); tube([(x, y, bh), (x, y + .004, bh * .5), (x, y + .008, .07)], [br_ * 1.14, br_ * .98, br_ * .95], 18, 'b', red, 8); ball((x + s * .008, y - .075, .052), (br_ * 1.02, br_ * 1.95, .054), 'b', red, 3, (0, 0, s * .16)); ball((x, y + .012, .045), (br_ * .98, br_ * 1.1, .05), 'b', red, 3)
        cr = lambda v, n, x=x, y=y: Vector((v.x, v.y, max(v.z, .012))) + n * (.0032 * math.sin(v.z * 130 + v.y * 25) * fall(abs(v.z - .13), .07)); fuse(k, 'boot', red, .0085, 3, cr, .6); tube([(x + math.cos(a) * br_ * 1.12, y + math.sin(a) * br_ * 1.12, bh) for a in [i / 16 * math.tau for i in range(17)]], [.0085, .0085], 7, 'lip', red, 32); k = len(parts); lathe([(.02, 0), (.98, 0), (1.02, .008), (1.02, .018), (.98, .024), (.02, .024)], 28, 'sole', ink, 7); [setattr(v, 'co', Vector((v.co.x * br_ * 1.02, v.co.y * br_ * 2.0 - .045, v.co.z * (1. if v.co.y < .1 else 1.25)))) for v in parts[k].data.vertices]; pose(k, T((x + s * .006, y - .012, -.008)) @ RZ(s * .16))
    # head: sculpted in unit size, then scaled on to the neck
    k = len(parts); e = .25 if A else .31; ex, ez = (.345, .0) if A else (.385, -.02); ball((0, .04, .12), (.82, .92, .9), 'x', skin, 4); ball((0, -.2, -.4), ((.6, .64, .48) if A else (.72, .68, .46)), 'x', skin, 4); [ball((s * .4, -.5, -.26), (.33, .3, .27), 'x', skin, 3) for s in (-1, 1)]; ball((0, -.66, -.72), (.2, .17, .15), 'x', skin, 3); [ball((s * .33, -.68, ez + .3), (.3, .12, .09), 'x', skin, 3, (0, s * .14, 0)) for s in (-1, 1)]
    nz = 1. if A else .72; tube([(0, -.82, .14), (0, -.9 - .06 * nz, -.04), (0, -.94 - .08 * nz, -.17)], [.05, .065, .085], 12, 'x', skin, 6); ball((0, -.95 - .1 * nz, -.19), (.105, .1, .09), 'x', skin, 3); [ball((s * .085, -.93, -.215), (.06, .08, .055), 'x', skin, 3) for s in (-1, 1)]; ball((0, -.82, -.44), (.24, .13, .13), 'x', skin, 3); tube([(0, .05, -.5), (0, .12, -1.35)], [.42, .44], 16, 'x', skin, 4)
    def carve(v, n):
        for s in (-1, 1): d = Vector(((v.x - s * ex) / 1.15, (v.y + .86) * .8, v.z - ez)).length; v = v + Vector((0, .1, 0)) * fall(d, e * 1.5); v = v + Vector((0, -.05, .02)) * fall((v - Vector((s * .4, -.74, -.24))).length, .3)
        v = v + Vector((0, .05, 0)) * fall(Vector((v.x * .8, v.y + .93, (v.z + .33) * 1.4)).length, .11); return v + n * .006 * noise.noise(v * 4)
    hd = fuse(k, 'head', skin, .034, 11, carve, .7); HB = tree(hd); hs = lambda x, z, o=0.: (lambda h: (h[0] + Vector((0, -o, 0))) if h[0] else Vector((x, -.8, z)))(HB.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0))))
    wt = one('sclera', 'f4eee8', 'plain', .12, 0, ao=.25, dist=.02); iris = one('iris', '7a4a28', 'plain', .08, 0, ao=0); rim = one('irisrim', '3a2014', 'plain', .08, 0, ao=0); lipm = real('lips', 'c06a58', 'e8907a', 'f8b09c', 'skin', .35, .15, f=2, ao=.2); gl = one('glint', 'ffffff', 'plain', .1, 0, ao=0)
    for s in (-1, 1):
        c = Vector((s * ex, -.62 if A else -.565, ez)); ball(c, e, 'eye', wt, 4); g = Vector((s * -.02 - .03, -1, .0)).normalized(); GM = T(c) @ g.to_track_quat('Z', 'Y').to_matrix().to_4x4(); [lathe([(math.sin(a0 * i / 8) * e * q + 1e-4, math.cos(a0 * i / 8) * e * q) for i in range(9)], 48, 'cap', mt, 10, 1, GM) for a0, q, mt in ((.66, 1.012, rim), (.6, 1.018, iris), (.36, 1.026, ink))]; ball(c + g * e * 1.0 + Vector((-.06, .015, .075)), (.034, .02, .036), 'glint', gl, 2)
        for up, co, sg in ((1, .2, 1), (0, -.44 if A else -.5, -1)): # eyelids: slices of a slightly larger ball
            bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=e * 1.09); no = Vector((s * .1, .5 if up else .25, sg)).normalized(); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=no * e * co * sg * sg if up else no * e * -co, plane_no=no, clear_inner=True); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.03); from_bm(bm, 'lid', skin, True, T(c))
            if up:
                ed = []
                for t in [-1.2 + 2.4 * i / 10 for i in range(11)]: kk = .5 * math.cos(t) - .1 * s * math.sin(t); D0 = e * co * 1.122; R0 = e * 1.13; q = (-D0 * kk + math.sqrt((D0 * kk) ** 2 + (1 + kk * kk) * (R0 * R0 - D0 * D0))) / (1 + kk * kk); ed.append(c + Vector((q * math.sin(t), -q * math.cos(t), D0 + kk * q)))
                tube(ed, [.005, .013, .016, .017, .006], 6, 'lash', ink, 16)
        tube([hs(s * (ex - .19 + .42 * u), ez + e + (.115 if A else .085) + .07 * math.sin(u * 2.7) - .05 * u, .012) for u in (0, .2, .4, .6, .8, 1)], [.02, .036, .036, .03, .022, .006] if A else [.03, .046, .046, .04, .03, .01], 8, 'brow', hair, 16)
    mz = -.44; sm = [(-.29, .085), (-.15, .012), (0, -.012), (.15, .012), (.29, .085)]; tube([hs(x, mz + z, .004) for x, z in sm], [.008, .016, .016, .016, .008], 7, 'mouthline', one('mouthl', '6a2028', 'plain', .5, 0, ao=0), 18); tube([hs(x * .86, mz + z * .8 + .035 - .012 * (x == 0), .0) for x, z in sm], [.004, .02, .02, .02, .004], 9, 'upper', lipm, 18); tube([hs(x * .74, mz + z * .9 - .045, -.004) for x, z in sm], [.004, .026, .036, .026, .004], 9, 'lower', lipm, 18)
    r = random.Random(4)
    for i in range(46 if A else 20): u = i / (45 if A else 19) * 2 - 1; x = u * .62 + r.uniform(-.03, .03); sw_ = .16 * (1 if u > -.25 else -1) + r.uniform(-.05, .05); w = r.uniform(.03, .05) if A else r.uniform(.07, .095); z0 = .8 - .42 * u * u; tip = (.5 if A else .64) - (.55 if A else .7) * abs(u) ** 1.5 + r.uniform(-.05, .05); x *= .92; tube([(x * .85, -.4, z0 + .1), (x, -.74 + .2 * u * u, z0), (x * 1.03 + sw_ * .45, -.93 + .34 * abs(u) ** 2, (z0 + tip) / 2 + .03), (x * 1.0 + sw_ * .8, -.92 + .4 * abs(u) ** 2, tip)], [w, w * 1.1, w * .8, w * .12], 7, 'lock', hair, 12)
    pose(k, HM)
    # hands, rod and the catch
    hs_ = .92 if A else 1.2; H = [wr[i] + (wr[i] - el[i]).normalized() * .095 * hs_ for i in (0, 1)]; ax = Vector((-.05, .07, 1)).normalized(); fist(grip(H[1], wr[1], ax), skin, hs_); rod(H[1] - ax * .085, ax, 1.65, None); fist(grip(H[0], wr[0], (0, .1, 1)), skin, hs_); q = H[0] + Vector((0, -.004, -.1)); tube([H[0], q], [.003, .003], 5, 'line', knit, 2); carp(T(q + Vector((-.02, -.02, -.27))) @ RZ(.45) @ RX(math.pi) @ RY(.08) @ SC(.95))

def me_hero():
    """The Crafted angler rebuilt for the cinematic quay: same outline, big head and button eyes, sculpted properly."""
    ink = one('ink', '14101a', 'plain', .05, 0, ao=0); yel = real('coat', '9a560c', 'f2ae22', 'ffdf78', 'rubber', .34, .35, z=(.25, 1.35), cv=.08, dist=.12, ao=.65, grad=.12); fluff = one('fluff', 'f2e6d0', 'plain', .98, 1., f=3, cv=.12, ao=.6, dist=.05); navy = one('denim', '34466a', 'weave', .9, .5); red = one('boot', 'c83428', 'rubber', .16, .15, dist=.1); horn = one('horn', 'dcc8a0', 'wood', .35, .2, axis='x'); brass = one('clasp', 'e0b050', 'plain', .22, .1); hair = one('hair', '7a3e26', 'wood', .42, .8, axis='z', f=2.6)
    hr = .245; hc = Vector((0, -.095, .975)); HM = T(hc) @ SC(hr); W = lambda p: tuple(HM @ Vector(p)); skin = real('skin', 'd48e6a', 'f6bc96', 'ffe2ca', 'skin', .5, .1, z=(.74, 1.2), ao=.25, dist=.05, cv=.02, rv=.1, dab=.02, edge=0, spots=[(W((s * .62, -.8, -.3)), hr * .5, 'f07a62', .8) for s in (-1, 1)] + [(W((0, -1.12, -.1)), hr * .3, 'f0806a', .6)])
    def folds(v): a = math.atan2(v.y, v.x); t = max(0, min(1, (.72 - v.z) / .47)); q = 1 + t * t * (.045 * math.sin(a * 6 + .7) + .025 * math.sin(a * 11 + 2)); return Vector((v.x * q, v.y * q, v.z - t * t * .012 * math.sin(a * 5)))
    def flop(v): k = max(0, v.z - 1.14); return Vector((v.x + k * k * .5, v.y + k * k * 1.35, v.z - k * k * .1))
    # coat, shoulder cape, hood and sleeves melted into one garment
    k = len(parts); lathe([(.02, .31), (.27, .26), (.325, .25), (.332, .27), (.315, .41), (.292, .55), (.272, .67), (.25, .76), (.18, .8), (.02, .83)], 90, 'c', yel, 46, .92, None, folds); lathe([(.16, .82), (.27, .775), (.322, .69), (.334, .632), (.322, .624), (.29, .66), (.2, .74)], 90, 'cape', yel, 30, .94, None, lambda v: v * 1 + Vector((0, 0, .008 * math.sin(math.atan2(v.y, v.x) * 7))))
    hood = lathe([(.17, .745), (.27, .765), (.322, .86), (.332, .97), (.305, 1.085), (.232, 1.2), (.14, 1.32), (.06, 1.43), (.004, 1.485)], 96, 'h', yel, 60, .99, None, flop); HT = tree(hood); ox, oz, ocz = .222, .212, .965
    RR = [HT.ray_cast(Vector((ox * math.cos(a), -2, ocz + oz * math.sin(a))), Vector((0, 1, 0)))[0] for a in [i / 40 * math.tau for i in range(41)]]; bm = bmesh.new(); bm.from_mesh(hood.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < 0 and (v.co.x / ox) ** 2 + ((v.co.z - ocz) / oz) ** 2 < 1], context='VERTS'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.03); bm.to_mesh(hood.data); bm.free(); tube(RR, [.034, .034], 16, 'brim', yel, 110)
    sh = [Vector((s * .22, 0, .7)) for s in (-1, 1)]; el = [Vector((-.395, -.07, .585)), Vector((.385, -.05, .52))]; wr = [Vector((-.365, -.285, .735)), Vector((.35, -.28, .6))]; ar = .083
    for i in (0, 1): d = (wr[i] - el[i]).normalized(); tube([sh[i] * .7 + Vector((0, 0, .2)), sh[i], el[i], wr[i] - d * .03], [ar * .95, ar * 1.08, ar, ar * .98], 18, 's', yel, 26)
    def crease(v, n):
        o = 0
        for i in (0, 1): d = (wr[i] - sh[i]).normalized(); o += fall((v - el[i]).length, .17) * .007 * math.sin((v - el[i]).dot(d) * 90 + 2.5 * noise.noise(v * 9))
        if v.z > 1.12: o += .0045 * math.sin(v.z * 58 + v.x * 16 + 5 * noise.noise(v * 6)) * min(1, (v.z - 1.12) * 6) * (.5 + noise.noise(v * 5 + Vector((3, 1, 0))))
        return v + n * (o + (.006 if v.z < .74 else .002) * noise.noise(Vector((v.x * 7, v.y * 7, v.z * 3.2))))
    coat = fuse(k, 'coat', yel, .0085, 3, crease, .5); B = tree(coat)
    def on(x, z, out=0.): p, n, i, d = B.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0))); return (p + n * out, n) if p else (Vector((x, -.3, z)), Vector((0, -1, 0)))
    # fleece at hem, cuffs and boot tops
    tuft_ = lambda v, n: v + n * (.011 * noise.noise(v * 34) + .007 * noise.noise(v * 71)); k = len(parts); lathe([(.29, .232), (.322, .212), (.356, .222), (.366, .252), (.346, .282), (.31, .285)], 90, 'hem', fluff, 14, .92, None, folds); fuse(k, 'hem', fluff, .0075, 2, tuft_, .6)
    for i in (0, 1): d = (wr[i] - el[i]).normalized(); k = len(parts); tube([wr[i] - d * .062, wr[i] - d * .035, wr[i] - d * .005, wr[i] + d * .016], [ar * .95, ar * 1.08, ar * 1.08, ar * .8], 20, 'cuff', fluff, 10); fuse(k, 'cuff', fluff, .0065, 2, tuft_, .6)
    # closing seam, stitches, toggles, pockets, clasp and a lucky lure
    tube([on(.052, z, .001)[0] for z in [.3 + .31 * i / 12 for i in range(13)]], [.0035, .0035], 6, 'seam', yel, 26)
    for z in (.575, .475, .375): p, n = on(.002, z, .014); tube([p + Vector((-.036, .005, 0)), p, p + Vector((.036, .005, 0))], [.009, .014, .009], 10, 'toggle', horn, 8); [tube([on(s * .078, z, .002)[0], on(s * .045, z + .007, .008)[0], p + Vector((s * .008, -.004, 0))], [.004, .004], 7, 'cord', ink, 8) for s in (-1, 1)]
    for s in (-1, 1):
        p, n = on(s * .185, .42, .003); Q = T(p) @ n.to_track_quat('-Y', 'Z').to_matrix().to_4x4(); kk = len(parts); box((0, 0, -.045), (.118, .014, .105), 'pocket', yel, .007); box((0, -.007, .014), (.13, .017, .044), 'flap', yel, .008); lathe([(.011, 0), (.009, .005), (.002, .007)], 14, 'snap', brass, 5, 1, T((0, -.016, .003)) @ RX(math.pi / 2)); pose(kk, Q)
    p, n = on(0, .705, .002); lathe([(.021, 0), (.02, .007), (.014, .011), (.002, .009)], 24, 'clasp', brass, 8, 1, T(p) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    p, n = on(.165, .715, .012); kk = len(parts); lure = one('lure', '2f8aa0', 'plain', .15, .1); ball((0, 0, 0), (.011, .009, .024), 'lure', lure, 3); ball((0, -.002, -.016), (.0098, .0085, .012), 'lure2', red, 3); ball((.003, -.009, .012), .0035, 'lureeye', ink, 2); tube([(0, 0, -.024), (.001, -.001, -.04), (.01, -.003, -.046), (.014, -.003, -.034)], [.0018, .0012], 5, 'hook', brass, 10); tube([(0, 0, .024), (0, .004, .036)], [.0018, .0018], 5, 'ring', brass, 2); pose(kk, T(p) @ RY(.25))
    # legs and boots
    b = .096; bh = .185
    for s in (-1, 1):
        x = s * .135; y = -.01 - .02 * s; tube([(x * .95, y * .3, .36), (x, y, bh - .03)], [b * .95, b * .86], 18, 'leg', navy, 6); k = len(parts); tube([(x, y, bh), (x, y + .004, bh * .55), (x, y + .006, .07)], [b * 1.08, b * .98, b * .98], 20, 'b', red, 8); ball((x + s * .01, y - .07, .06), (b * 1.08, b * 1.62, .066), 'b', red, 4, (0, 0, s * .2)); ball((x, y + .012, .05), (b, b * 1.08, .056), 'b', red, 3)
        fuse(k, 'boot', red, .0085, 3, lambda v, n, y=y: Vector((v.x, v.y, max(v.z, .012))) + n * .0035 * math.sin(v.z * 120 + v.y * 25) * fall(abs(v.z - .125), .055), .6); k = len(parts); tube([(x + math.cos(a) * b * 1.05, y + math.sin(a) * b * 1.05, bh + .004) for a in [i / 16 * math.tau for i in range(17)]], [.019, .019], 10, 'lining', fluff, 40); fuse(k, 'lining', fluff, .0065, 2, tuft_, .6)
        k = len(parts); lathe([(.02, 0), (.98, 0), (1.03, .009), (1.03, .02), (.98, .027), (.02, .027)], 32, 'sole', ink, 7); [setattr(v, 'co', Vector((v.co.x * b * 1.08, v.co.y * b * 1.72 - .045, v.co.z))) for v in parts[k].data.vertices]; pose(k, T((x + s * .008, y - .008, -.008)) @ RZ(s * .2))
    # head, sculpted in unit size
    k = len(parts); ball((0, 0, .02), (1.02, .97, .95), 'x', skin, 5); [ball((s * .46, -.5, -.3), (.46, .42, .38), 'x', skin, 4) for s in (-1, 1)]; ball((0, -.6, -.62), (.32, .26, .2), 'x', skin, 3); ball((0, -1.03, -.1), (.135, .14, .115), 'x', skin, 3); hd = fuse(k, 'head', skin, .034, 5, None, .8); HB = tree(hd)
    def hs(x, z, o=0.): p, n, i, d = HB.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0))); return p + n * o if p else Vector((x, -.8, z))
    nrm = lambda x, z: HB.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0)))[1]; gl = one('glint', 'ffffff', 'plain', .1, 0, ao=0); warm = one('warm', '7a4426', 'plain', .06, 0, ao=0); lash = ink; lip = one('lip', 'c8705a', 'skin', .4, .1, ao=0); mo = one('mouth', '5a1a28', 'plain', .4, 0, ao=.3, dist=.02); ton = one('tongue', 'ee7a74', 'skin', .3, .2, ao=.2, dist=.02); fr = one('freckle', 'd48a62', 'plain', .6, 0, ao=0); ex, ez = .385, .06
    for s in (-1, 1):
        kk = len(parts); ball((0, .012, 0), (.142, .06, .222), 'eye', ink, 5); ball((s * -.008, -.018, -.075), (.092, .042, .105), 'glow', warm, 4); ball((-.045, -.046, .085), (.043, .014, .053), 'glint', gl, 3); ball((.045, -.047, -.07), (.02, .01, .024), 'glint', gl, 3); pose(kk, T(hs(s * ex, ez)) @ nrm(s * ex, ez).to_track_quat('-Y', 'Z').to_matrix().to_4x4())
        tube([hs(s * (ex + dx), ez + dz, .014) for dx, dz in ((-.13, .13), (-.075, .205), (.01, .23), (.095, .195), (.17, .125))], [.008, .02, .026, .024, .006], 8, 'lash', lash, 18); tube([hs(s * (ex + dx), ez + dz, .02) for dx, dz in ((-.15, .315), (-.06, .365), (.06, .362), (.16, .295))], [.026, .038, .035, .01], 10, 'brow', hair, 16); [ball(hs(s * x, z, .0), (.014, .006, .013), 'freckle', fr, 2) for x, z in ((.52, -.2), (.61, -.15), (.6, -.25))]
    top = lambda x: -.32 + .06 * (x / .25) ** 2; bot = lambda x: top(x) - .235 * math.sqrt(max(0, 1 - (x / .25) ** 2))
    def patch(x0, zt, zb, o, name, mat, bulge=0., n=20, m=8):
        V, F = [], []
        for i in range(n + 1):
            x = x0 * -math.cos(i / n * math.pi)
            for j in range(m + 1): u = j / m; V.append(hs(x, zt(x) + (zb(x) - zt(x)) * u, o) + Vector((0, -bulge * math.sin(u * math.pi) * math.sin(i / n * math.pi), 0)))
        for i in range(n):
            for j in range(m): q = i * (m + 1) + j; F.append((q, q + m + 1, q + m + 2, q + 1))
        me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return from_bm(bm, name, mat, True)
    patch(.25, top, bot, .012, 'mouth', mo); patch(.19, lambda x: top(x) - .004, lambda x: top(x) - .062 * math.sqrt(max(0, 1 - (x / .19) ** 6)), .02, 'teeth', gl, .01); patch(.135, lambda x: -.545 + .075 * math.sqrt(max(0, 1 - (x / .135) ** 2)), lambda x: bot(x) + .012, .018, 'tongue', ton, .02)
    X = [.25 * math.sin(t) for t in [-1.5708 + 3.14159 * i / 12 for i in range(13)]]; tube([hs(x, top(x), .012) for x in X], [.015, .017, .015], 8, 'lipline', lip, 30); tube([hs(x, bot(x), .012) for x in X], [.015, .024, .015], 8, 'lipline', lip, 30); [tube([hs(s * .245, -.285, .006), hs(s * .275, -.25, .01), hs(s * .285, -.21, .004)], [.012, .014, .003], 7, 'dimple', lip, 8) for s in (-1, 1)]
    r = random.Random(11)
    for i in range(15): u = i / 14 * 2 - 1; x = u * .66; w = r.uniform(.085, .115); z0 = .7 - .3 * u * u; tip = .56 - .42 * abs(u) ** 2.6 + r.uniform(-.04, .05); d = .2 if u > -.35 else -.14; tube([(x * .85, -.45, z0 + .1), (x, -.58 + .2 * u * u, z0), (x + d * .4, -.83 + .34 * u * u, (z0 + tip) / 2 + .04), (x + d, -.89 + .4 * u * u, tip)], [w, w * 1.08, w * .85, w * .05], 10, 'lock', hair, 14)
    pose(k, HM)
    # hands, rod and the catch
    q = 1.22; H = [wr[i] + (wr[i] - el[i]).normalized() * .1 for i in (0, 1)]; ax = Vector((.03, .06, 1)).normalized(); fist(grip(H[1], wr[1], ax), skin, q); rod(H[1] - ax * .085, ax, 1.6, None); fist(grip(H[0], wr[0], (0, .1, 1)), skin, q); p = H[0] + Vector((0, -.004, -.11)); tube([H[0], p], [.0035, .0035], 5, 'line', fluff, 2); carp(T(p + Vector((-.02, -.02, -.235))) @ RZ(.45) @ RX(math.pi) @ RY(.08) @ SC(.85))

# ---------- the quay ----------
def quay_real(L):
    A = L == 3; r = random.Random(7); m = {}; dk = .5 if A else .15; aged = lambda c: mixh(c, '8a8078', .15 if A else .05)
    sand = real('sand', '8a6444', 'dcb684' if A else 'ecc48a', 'fbe6bc', 'sand', .95, .6, wet=-.36, z=(-1.1, .1), cv=.1, dist=.4, ao=.6); soil = real('soil', '2c5024', '5c9038', 'a0c058', 'stucco', 1., .6, z=(-.2, .2), cv=.2); rock = real('rock', '3c3a48', '8a8488', 'd8ccc0', 'stone', .85, 1., wet=-.4, z=(-1, .8), k=1.5, grad=.2, cv=.22, splat=.1, splat_scale=4, up=.3, dist=.4, spots=[] )
    W3 = lambda n, c, axis, **o: one(n, aged(c), 'wood', .78, 1., axis=axis, cv=.22 if A else .15, edge=.35, **o); plank = [W3('plank%d' % i, c, 'x') for i, c in enumerate(('a87248', '96643f', 'b8835a'))]; post = W3('post', '8a5c3e', 'z', wet=-.32); beam = W3('beam', '80563a', 'y', wet=-.4); wv = W3('timber', '8e6042', 'z'); board = [W3('board%d' % i, c, 'x', f=.8) for i, c in enumerate(('ece2d0', 'e2d6c4', 'f4ecdc'))]; boards = W3('boardside', 'e6dac8', 'y', f=.8); tr = one('trim', aged('2f8a9a'), 'wood', .6, .6, axis='z', cv=.16, edge=.4); trx = one('trimx', aged('2f8a9a'), 'wood', .6, .6, axis='x', cv=.16, edge=.4); door = one('doorp', aged('27708a'), 'wood', .6, .8, axis='z', cv=.18, edge=.4)
    tile = [one('tile%d' % i, aged(c), 'stucco', .85, .7, cv=.2, edge=.3, f=1.3) for i, c in enumerate(('c8503a', 'b8422f', 'd8644a', 'a83c30'))]; iron = one('ironr', '3a3c44', 'stucco', .5, .4, cv=.25); rope = one('rope', 'c8a878', 'weave', .95, .9, f=.5); glass = one('glass', '5a6a70', 'plain', .07, 0, ao=.2); lampg = one('lampg', 'fff0c0', 'plain', .12, 0, ao=0); redp = one('redp', aged('d8402f'), 'wood', .55, .5, axis='x', cv=.2, edge=.4); creamc = one('canvasw', 'efe4cc', 'weave', .95, .6, edge=0, cv=.05, ao=.2); redc = one('canvasr', 'c8402f', 'weave', .95, .6, edge=0, cv=.05, ao=.2); ink = one('ink', '14101a', 'plain', .08, 0, ao=0); white = one('feather', 'f6f2ea', 'plain', .85, .4)
    # island
    def dune(v): a = math.atan2(v.y, v.x); k = 1 + .09 * math.sin(a * 2 + .6) + .05 * math.sin(a * 5 + 1.8) + .05 * noise.noise(Vector((math.cos(a) * 2.5, math.sin(a) * 2.5, v.z))); q = Vector((v.x * k, v.y * k * .82, v.z)); q.z += .05 * fbm(Vector((q.x * 1.3, q.y * 1.3, 3)), 3) * min(1, max(0, (v.z + 1) * 2)); return q
    lathe([(.1, -1.3), (2.85, -1.2), (2.68, -.95), (2.42, -.6), (2.1, -.27), (1.75, -.07), (1.0, .01), (.002, .02)], 110, 'land', sand, 44, 1, None, dune)
    def mound(v): a = math.atan2(v.y, v.x); q = math.hypot(v.x, v.y) / 1.75; k = 1 + (.1 * math.sin(a * 3 + 2) + .09 * noise.noise(Vector((math.cos(a) * 3, math.sin(a) * 3, 7)))) * q; p = Vector((v.x * k - .1, v.y * k * .8 + .25, v.z)); p.z += .035 * noise.noise(Vector((p.x * 2, p.y * 2, 1))) * (1 - q ** 4); return p
    tf = lathe([(1.76, -.16), (1.7, -.06), (1.55, .02), (1.2, .075), (.7, .09), (.002, .09)], 90, 'turf', soil, 26, 1, None, mound); TB = tree(tf); G = []
    want = 9000 if A else 4200
    while len(G) < want:
        x, y = r.uniform(-2.1, 2.), r.uniform(-1.5, 2.); h = TB.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)))
        if not h[0] or h[0].z < -.06: continue
        q = (T((-.75, .55, 0)) @ RZ(-.15)).inverted() @ Vector((x, y, 0))
        if abs(q.x) < .84 and abs(q.y) < .72 or q.y < -.6 and q.y > -1.25 and abs(q.x + .1) < .28: continue
        cl = noise.noise(Vector((x * 2.2, y * 2.2, 5))); G.append([round(v, 3) for v in (x, h[0].z, -y, (.075 if A else .095) * (1 + .9 * max(0, cl)) * r.uniform(.6, 1.35), r.uniform(0, 6.28), cl)])
    json.dump(G, open(os.path.join(OUT, 'r%d_grass.json' % L), 'w'))
    for c, s in (((-2.2, .5, -.5), (.55, .5, .46)), ((-1.95, 1.15, -.3), (.6, .5, .56)), ((1.95, 1.0, -.45), (.58, .5, .5)), ((2.3, .3, -.75), (.42, .36, .32)), ((-2.35, -.5, -.72), (.4, .36, .3)), ((-1.2, 1.6, -.35), (.5, .4, .5)), ((.5, 1.75, -.5), (.6, .4, .46)), ((-1.75, -1.3, -.62), (.3, .26, .22)), ((-1.35, -1.62, -.72), (.2, .18, .14))): stone(c, s, rock, r)
    LB = tree(next(o for o in parts if o.name.startswith('land')))
    for i in range(46 if A else 22): a = r.uniform(-3.0, -.2); R = r.uniform(1.65, 2.35); p = LB.ray_cast(Vector((math.cos(a) * R, math.sin(a) * R * .82, 2)), Vector((0, 0, -1)))[0]; q = r.uniform(.02, .06); p and stone(p, (q, q * .85, q * .55), rock, r, 2, .6)
    # shop
    M = T((-.75, .55, .06)) @ RZ(-.15); k = len(parts); W, D, H, Gz = .72, .6, (1.12 if A else 1.02), (1.86 if A else 1.7); rh = .078 if A else .1; slab([(-W + .02, 0), (W - .02, 0), (W - .02, H), (0, Gz - .03), (-W + .02, H)], D - .02, 'core', wv); half = lambda z: W if z < H else max(.03, W * (Gz - z) / (Gz - H))
    for i in range(int((Gz - .12) / rh)):
        z = .1 + (i + .5) * rh; w = half(z + rh * .3); cut = r.uniform(-.5, .5) * w
        for a, b in ((-w, cut), (cut, w)): box(((a + b) / 2, -D - .004, z), (b - a - .006, .026, rh * 1.12), 'board', r.choice(board), .005, (-.12, r.uniform(-.006, .006), 0)); box(((a + b) / 2, D + .004, z), (b - a - .006, .026, rh * 1.12), 'board', r.choice(board), .005, (.12, 0, 0))
        if z < H: [box((s * (W + .004), 0, z), (.026, D * 2, rh * 1.12), 'board', boards, .005, (0, s * .12, 0)) for s in (-1, 1)]
    [box((s * W, y, H / 2 + .02), (.085, .085, H + .02), 'corner', tr, .01) for s in (-1, 1) for y in (-D, D)]; [stone((x, y, .03), (.11, .09, .085), rock, r, 3, .7) for y in (-D - .02, D + .02) for x in [-.68 + i * .17 for i in range(9)]]; [stone((s * (W + .02), y, .03), (.09, .11, .085), rock, r, 3, .7) for s in (-1, 1) for y in [-.45 + i * .18 for i in range(6)]]
    sl = math.atan2(Gz - H, W); RL = math.hypot(Gz - H, W) + .2; rows, n = (12, 13) if A else (9, 10)
    for s in (-1, 1):
        box((s * math.cos(sl) * RL / 2, 0, Gz + .015 - math.sin(sl) * RL / 2), (RL, 2 * D + .26, .03), 'deck', wv, .004, (0, s * sl, 0)); [box((s * math.cos(sl) * RL / 2, y, Gz + .0 - math.sin(sl) * RL / 2), (RL, .035, .1), 'fascia', trx, .008, (0, s * sl, 0)) for y in (-D - .135, D + .135)]
        for i in range(rows):
            t = (i + .55) / rows * RL
            for j in range(n + i % 2): cw = (2 * D + .3) / n; y = (j - (n - 1) / 2 - .5 * (i % 2)) * cw; y = max(-D - .13, min(D + .13, y)); lf = r.uniform(0, .012) * (1.6 if A else .8); box((s * (math.cos(sl) * t + math.sin(sl) * (.045 + lf)), y + r.uniform(-.004, .004), Gz + .01 - math.sin(sl) * t + math.cos(sl) * (.045 + lf)), (RL / rows * 1.45, cw * .95, .022), 'tile', r.choice(tile), .006, (r.uniform(-.03, .03), s * (sl - .13), r.uniform(-.035, .035)))
    [ball((0, y, Gz + .062), (.06, .085, .042), 'ridge', r.choice(tile), 3) for y in [-.68 + i * .136 for i in range(11)]]
    [stone((W * .52 + dx * .085, D * .45 + dy * .085, H + .32 + i * .1), (.092, .092, .066), rock, r, 3, .7) for i in range(6) for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1))]; box((W * .52, D * .45, H + .55), (.29, .29, .62), 'mortar', board[1], .01); box((W * .52, D * .45, H + .92), (.36, .36, .05), 'cap', rock, .015); lathe([(.05, 0), (.075, .02), (.06, .13), (.045, .13)], 14, 'pot', tile[1], 8, 1, T((W * .52, D * .45, H + .94)))
    dh = .98 if A else .84; dx = -.28; [box((dx + (i - 1.5) * .1, -D - .035, dh / 2 + .05), (.096, .035, dh), 'doorplank', door, .007) for i in range(4)]; [box((dx + s * .235, -D - .035, dh / 2 + .06), (.06, .06, dh + .08), 'jamb', tr, .01) for s in (-1, 1)]; box((dx, -D - .04, dh + .1), (.58, .075, .075), 'lintel', trx, .012); [box((dx - .06, -D - .058, z), (.26, .012, .03), 'hinge', iron, .004) for z in (.24, dh - .1)]; tube([(dx + .14 + math.cos(a) * .026, -D - .068, .5 + math.sin(a) * .026) for a in [i / 12 * math.tau for i in range(13)]], [.005, .005], 6, 'ring', iron, 20); stone((dx, -D - .17, .0), (.27, .14, .055), rock, r, 4, .4)
    wx, wz = .34, .62; box((wx, -D - .018, wz), (.3, .02, .32), 'glass', glass, .003); [box((wx + s * .16, -D - .035, wz), (.035, .05, .39), 'frame', tr, .007) for s in (-1, 0, 1)]; [box((wx, -D - .035, wz + z), (.35, .05, .035), 'frame', trx, .007) for z in (-.17, 0, .17)]; box((wx, -D - .06, wz - .205), (.44, .11, .035), 'sill', trx, .008)
    # striped canvas over the hatch, sagging a little
    for i in range(7):
        a, b = wx - .37 + i * .106, wx - .37 + (i + 1) * .106; V, F = [], []
        for j in range(9): u = j / 8; y = -D - .03 - .42 * min(1, u * 1.15); z = wz + .43 - .2 * u - .05 * math.sin(min(1, u * 1.15) * 3.14) - (.075 if j == 8 else .03 if j == 7 else 0); V += [(a, y, z), ((a + b) / 2, y, z - (.022 if j == 8 else .004)), (b, y, z)]
        for j in range(8): q = j * 3; F += [(q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)]
        me = bpy.data.meshes.new('aw'); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.02); from_bm(bm, 'awning', redc if i % 2 == 0 else creamc, True)
    [tube([(wx + s * .35, -D - .44, wz + .2), (wx + s * .35, -D - .02, wz + .02)], [.011, .011], 7, 'stay', iron, 2) for s in (-1, 1)]; o = [(-.2, 0), (-.15, .055), (-.05, .085), (.05, .07), (.13, .02), (.22, .1), (.195, 0), (.22, -.1), (.13, -.02), (.05, -.07), (-.05, -.085), (-.15, -.055)]; slab(o, .018, 'sign', one('gild', 'd8a038', 'wood', .45, .6, axis='x', cv=.2, edge=.4), T((0, -D - .05, H + .28)), False, .007); ball((-.13, -D - .07, H + .295), .012, 'signeye', ink, 2)
    # buoys and a rope coil on the wall
    for i, (x, z, c) in enumerate(((.62, .82, redp), (.66, .6, tr))): lathe([(.01, -.1), (.045, -.08), (.062, -.02), (.055, .05), (.02, .09), (.012, .12)], 16, 'buoy', c, 14, 1, T((x, -D - .085, z))); lathe([(.05, -.015), (.0645, -.012), (.064, .018), (.05, .02)], 16, 'band', creamc, 6, 1, T((x, -D - .085, z))); tube([(x, -D - .085, z + .11), (x, -D - .02, z + .2)], [.005, .005], 5, 'cord', rope, 3)
    pose(k, M)
    # barrel, crate of fish, coil of rope
    def barrel(x, y, s): k = len(parts); [box((math.cos(a) * .15, math.sin(a) * .15, .22), (.03, .07, .44), 'stave', wv, .006, (0, 0, a)) for a in [i / 14 * math.tau for i in range(14)]]; [setattr(v, 'co', Vector((v.co.x * (1.12 - 3.2 * (v.co.z - .22) ** 2), v.co.y * (1.12 - 3.2 * (v.co.z - .22) ** 2), v.co.z))) for q in parts[k:] for v in q.data.vertices]; [lathe([(.15, z - .014), (q, z - .014), (q, z + .014), (.15, z + .014)], 26, 'hoop', iron, 5) for z, q in ((.05, .174), (.15, .19), (.29, .19), (.39, .174))]; lathe([(.002, .39), (.15, .39), (.15, .4), (.002, .4)], 20, 'lid', wv, 4); pose(k, T((x, y, .05)) @ SC(s))
    barrel(-1.72, .12, 1.0); barrel(-1.52, -.15, .8); k = len(parts); [box((0, s * .17, z), (.4, .018, .085), 'slat', plank[1], .005) for s in (-1, 1) for z in (.05, .15, .25)]; [box((s * .2, 0, z), (.018, .34, .085), 'slat', beam, .005) for s in (-1, 1) for z in (.05, .15, .25)]; [box((a * .185, b * .155, .15), (.035, .035, .3), 'stud', wv, .005) for a in (-1, 1) for b in (-1, 1)]; box((0, 0, .03), (.38, .32, .02), 'floor', plank[0], .004); ice = one('ice', 'dcecf0', 'stucco', .2, .6, ao=.4); [stone((r.uniform(-.15, .15), r.uniform(-.12, .12), .22 + r.uniform(-.01, .02)), (.045, .04, .035), ice, r, 1, .5) for _ in range(38)]
    sil = real('silver', '2c4a66', '7a9ab4', 'e8f0f4', 'scale', .18, .5, f=1.8, cv=.2, up=-.3, grad=0, ao=.3); sfin = one('sfin', '4a6a84', 'plain', .4, .3)
    for x, y, a, z in ((-.07, .05, .3, .29), (.05, -.05, 2.9, .3), (.02, .09, .1, .32), (-.02, -.08, 3.3, .31)): kk = len(parts); lathe([(.003, -.17), (.022, -.155), (.037, -.1), (.042, -.03), (.032, .06), (.013, .13), (.011, .145)], 18, 'mack', sil, 18, .7); rays((-.004, 0, .135), (.004, 0, .135), [(-.045, 0, .2), (0, 0, .165), (.045, 0, .2)], sfin, 10, 2); [ball((.012, s * .02, -.13), (.009, .005, .009), 'me', ink, 2) for s in (-1, 1)]; pose(kk, T((x, y, z)) @ RZ(a) @ RX(1.5708 - .1) @ RZ(1.2))
    pose(k, T((.35, -.72, .05)) @ RZ(.3)); tube([(1.32 + math.cos(a) * (.13 - a * .0008), .02 + math.sin(a) * (.13 - a * .0008), .07 + a * .0032) for a in [i * .45 for i in range(56)]], [.017, .017], 8, 'coil', rope, 170)
    # counter bench
    k = len(parts); [box((.34, -.94 + i * .09, .3), (.8, .084, .035), 'top', plank[i], .007) for i in range(3)]; [box((x, y, .14), (.05, .05, .29), 'leg', wv, .007) for x in (0, .68) for y in (-.95, -.77)]; box((.34, -.86, .12), (.66, .04, .05), 'rail', plank[1], .006); pose(k, M)
    # pier
    y = -1.1
    while y > -2.72: d = r.uniform(.1, .135); w = .92 + r.uniform(-.05, .07); yc = y - d / 2; box((.95 + r.uniform(-.02, .02), yc, .06 + r.uniform(-.004, .004)), (w, d - .01, .042), 'plank', r.choice(plank), .008, (r.uniform(-.015, .015), r.uniform(-.01, .01), r.uniform(-.022, .022))); [ball((.95 + s * .32 + o, yc, .083), (.007, .007, .004), 'nail', iron, 1) for s in (-1, 1) for o in (-.02, .02)]; y -= d
    [box((.95 + s * .32, -1.9, -.005), (.085, 1.64, .085), 'beam', beam, .012) for s in (-1, 1)]
    for s in (-1, 1):
        for yy, h in ((-1.3, .28), (-2.62, .4)):
            x = .95 + s * .48; k = len(parts); tube([(x, yy, -1.35), (x + r.uniform(-.015, .015), yy, -.4), (x, yy, h)], [.08, .074, .07], 16, 'post', post, 16); [setattr(v, 'co', v.co + Vector((v.co.x - x, v.co.y - yy, 0)).normalized() * .01 * noise.noise(Vector((v.co.x * 14, v.co.y * 14, v.co.z * 1.5)))) for v in parts[k].data.vertices if (v.co.x - x) ** 2 + (v.co.y - yy) ** 2 > 1e-6]; lathe([(.06, -.012), (.078, -.01), (.07, .02), (.002, .035)], 16, 'cap', iron, 6, 1, T((x, yy, h)))
            if yy < -2: tube([(x + math.cos(a) * .083, yy + math.sin(a) * .083, .17 + a * .0042) for a in [i * .5 for i in range(44)]], [.012, .012], 7, 'wrap', rope, 130)
    # boat, lamp, gull
    cove.boat(T((2.12, -2.0, -.13)) @ RZ(1.25), redp, creamc if False else board[0], plank[0]); tube([(1.44, -2.62, .22), (1.62, -2.76, -.02), (1.84, -2.8, .1)], [.012, .012], 7, 'rope', rope, 14); P = (1.38, -.45); lathe([(.09, 0), (.095, .05), (.045, .1), (.034, .2), (.03, 1.3), (.05, 1.34), (.05, 1.38)], 14, 'post', iron, 22, 1, T((*P, .03))); K = T((*P, 1.6)) @ SC(1.15); lathe([(.02, -.17), (.085, -.17), (.09, -.15), (.03, -.14)], 6, 'lbase', iron, 5, 1, K, None, False); lathe([(.05, -.15), (.062, -.14), (.092, .06), (.05, .06)], 6, 'lglass', lampg, 5, 1, K, None, False); [tube([K @ Vector((math.cos(a) * .068, math.sin(a) * .068, -.15)), K @ Vector((math.cos(a) * .1, math.sin(a) * .1, .065))], [.006, .006], 5, 'bar', iron, 1) for a in [i / 6 * math.tau for i in range(6)]]; lathe([(.03, .06), (.125, .06), (.06, .13), (.03, .15), (.018, .19), (.002, .2)], 6, 'lcap', iron, 8, 1, K, None, False)
    k = len(parts); ball((0, .02, .2), (.075, .15, .08), 'g', white, 3, (-.28, 0, 0)); tube([(0, -.07, .23), (0, -.11, .3), (0, -.115, .33)], [.062, .046, .045], 12, 'g', white, 5); ball((0, -.125, .345), (.048, .06, .046), 'g', white, 3); fuse(k, 'gull', white, .009, 4); grey = one('wing', '8a98a8', 'plain', .85, .5); blk = one('tips', '2c2c34', 'plain', .8, .4); og = one('bill', 'e8a030', 'plain', .4, .2)
    for s in (-1, 1): [ball((s * (.066 + .004 * i), .03 + i * .035, .225 - i * .011), (.014, .12 - i * .012, .05 - i * .006), 'wing', grey if i < 3 else blk, 3, (-.3, 0, s * -.05)) for i in range(5)]; ball((s * .038, -.152, .358), .008, 'ge', ink, 2); tube([(s * .03, .02, .13), (s * .03, .03, .06), (s * .03, .0, 0)], [.008, .006], 6, 'leg', og, 5); [tube([(s * .03, .0, .004), (s * .03 + t * .02, -.04, .002)], [.005, .003], 5, 'toe', og, 2) for t in (-1, 0, 1)]
    lathe([(.019, 0), (.016, .04), (.008, .07), (.002, .076)], 10, 'bill', og, 7, .75, T((0, -.175, .34)) @ RX(1.72)); slab([(-.035, 0), (.035, 0), (.05, .1), (-.05, .1)], .006, 'tail', white, T((0, .13, .17)) @ RX(-1.75)); pose(k, M @ T((0, -.45, Gz + .1)) @ SC(1.05) @ RZ(.3))
# ---------- the approved cast, same designs, built with depth ----------
CAST = ['you', 'marlow', 'ines', 'bram', 'yuki', 'tavi']; CI = 0; ARMS = []; WANT = []
CLOTH = dict(yellow=('rubber', .36, .35, {}), peacoat=('weave', .92, .55, dict(f=1.05)), coral=('weave', .92, .55, dict(f=1.05)), olive=('weave', .92, .55, dict(f=1.)), olive2=('weave', .92, .55, dict(f=1.)), violet=('plain', .5, .3, dict(f=.7)), teal=('weave', .8, .22, dict(f=1.6, cv=.05)), orange=('weave', .85, .3, dict(f=1.4, cv=.06)), navy=('weave', .9, .5, dict(f=1.1)), rust=('weave', .95, .5, dict(f=1.1)),
    cream=('plain', .98, 1., dict(f=3, dist=.05, ao=.6)), fur=('plain', .98, 1., dict(f=3, dist=.06, ao=.6)), h1=('wood', .42, .8, dict(f=2.6)), brown=('wood', .42, .8, dict(f=2.2)), dark=('wood', .6, .8, dict(f=2.4)), black=('wood', .35, .7, dict(f=2.4)), curl=('plain', .7, .8, dict(f=2)), beard=('wood', .85, .7, dict(f=2.2)),
    gold=('plain', .24, .15, {}), iron=('stucco', .42, .35, {}), red=('rubber', .2, .15, {}), straw=('straw', .85, .9, {}), bootm=('skin', .42, .4, {}), bootb=('skin', .45, .4, {}), solev=('rubber', .5, .3, {}), dull=('plain', .1, .1, {}))
def cast_mat(n, c, z=(0, 1.3), k=5, grad=.18, **o):
    if n[0] == 's' and n[1:].isdigit() or n == 'leg6':
        hd = n in ('s1', 's5'); b = mixh(c, 'f4583e', .62); sp = [((q * .15, -.292 if hd else -.198, .878 if hd else .948), .066, b, .75) for q in (-1, 1)] + [((0, -.385 if hd else -.27, .915 if hd else .985), .05, b, .45)]
        return real(n, mixh(c, '6a2838', .3), c, mixh(c, 'ffecd0', .35), 'plain', .5, .06, z=z, f=.8, grad=.1, ao=.3, dist=.07, cv=.02, rv=.08, dab=.02, edge=0, spots=() if n == 'leg6' else sp)
    kd, ro, bu, x = CLOTH.get(n, ('plain', .8, .3, {})); return real(n, mixh(c, '241434', .42), c, mixh(c, 'fff2d0', .38), kd, ro, bu, z=z, k=k, grad=grad, **{**dict(dist=.12, ao=.7, cv=.1, edge=.15), **x})
RIG = '--rig' in sys.argv # the player: arms held away from the body, rod left out, so the game can move them
REST = lambda s, l: Vector((s * .225, 0, .69)) + Vector((s * .766, 0, -.643)) * l
def cast_arm(s, el, hand, coat, trim, glove, r=.086, skin=None):
    if RIG: el, hand = REST(s, .235), REST(s, .47)
    w, e = Vector(hand), Vector(el); d = (w - e).normalized(); a = Vector((s * .225, 0, .69)); ARMS.append((a, e, w))
    if skin: tube([a, e, w - d * .05], [.066, .062, .054], 16, 'bare', skin, 16); q = a.lerp(e, .85); u = (q - a).normalized(); tube([a, q], [r, r * 1.14], 18, 'arm', coat, 8); tube([q - u * .035, q - u * .008], [r * 1.17, r * 1.2], 18, 'arm', coat, 2)
    else: tube([a * .75 + Vector((0, 0, .17)), a, e, w - d * .08], [r, r * 1.1, r, r * 1.02], 18, 'arm', coat, 22); tube([w - d * .125, w - d * .1, w - d * .06, w - d * .045], [r * 1.02, r * 1.2, r * 1.2, r * .95], 20, 'acuff', trim, 10)
    if CI == 4 and RIG: glove = bpy.data.materials['s5'] # both hands bare
    elif CI == 4: # Yuki: one bare open hand, one mitten
        k = len(parts); ball(w, (.068, .05, .07) if s > 0 else (.074, .072, .078), 'hand', glove, 4); tube([w - d * .1, w], [.045, .05], 12, 'hand', glove, 3); tube([w + Vector((-s * .03, -.015, -.01)), w + Vector((-s * .072, -.03, .025)), w + Vector((-s * .08, -.035, .05))], [.03, .026, .021], 10, 'hand', glove, 8) if s > 0 else ball(w + Vector((.05, -.035, .045)), (.03, .03, .042), 'hand', glove, 3, (0, .5, 0))
        if s < 0: fuse(k, 'hand', glove, .006, 3, lambda v, n: v + n * .0018 * (math.sin(v.z * 210) + .6 * math.sin(math.atan2(v.y - w.y, v.x - w.x) * 26)), .6)
        return
    ax = (0, -1, 0) if RIG else {(0, 1): (-.06, .31, .35), (2, 1): (.24, -.32, .07)}.get((CI, s), (0, 0, 1)); fist(grip(w, w - d * .1, ax), glove, 1.32)
def cast_boots(m, col, sole, sh=.2):
    if sole.name.startswith('cream'): sole = one('solecream', 'f0e2c6', 'rubber', .5, .25)
    furry = 'fur' in col.name
    for s in (-1, 1):
        x = s * .155; tube([(x, .02, .32), (x, .02, .14)], [.085, .08], 14, 'leg', m['ink'], 3); k = len(parts); tube([(x, .02, sh), (x, .02, sh * .55), (x, .02, .06)], [.104, .098, .1], 20, 'b', col, 10); ball((x + s * .01, -.055, .066), (.112, .168, .078), 'b', col, 4, (0, 0, s * .2))
        fn = (lambda v, n: v + n * (.009 * noise.noise(v * 32) + .005 * noise.noise(v * 66))) if furry else (lambda v, n: v + n * (.0042 * math.sin(v.z * 105 + v.y * 22 + 2 * noise.noise(v * 8)) * fall(abs(v.z - .125), .07) + .002 * noise.noise(v * 14))); fuse(k, 'boot', col, .008, 3, fn, .55)
        tube([(x + math.cos(a) * .106, .02 + math.sin(a) * .106, sh) for a in [i / 16 * math.tau for i in range(17)]], [.013, .013], 8, 'collar', col, 40); M = T((x + s * .008, -.045, -.012)) @ RZ(s * .2); lathe([(.09, 0), (.116, .002), (.12, .008), (.12, .026), (.112, .032), (.09, .032)], 30, 'sole', sole, 8, 1.6, M)
        if col.name[:4] == 'boot': [tube([M @ Vector((-.04, y, z)), M @ Vector((0, y - .012, z + .012)), M @ Vector((.04, y, z))], [.0055, .0055], 6, 'lace', sole, 6) for y, z in ((-.075, .15), (-.045, .172), (-.02, .2))]
def grab(*names, mat=None):
    sel = [o for o in parts if o.name.split('.')[0] in names and (mat is None or o.data.materials[0] == mat)]; [parts.remove(o) for o in sel]; k = len(parts); parts.extend(sel); return k if sel else None
def cast_done(k0, M):
    """One character has just been laid out at the origin: sculpt it, dress it, bake it."""
    global CI
    i = CI; name = CAST[i]
    if 'c_' + name not in WANT: [bpy.data.objects.remove(o) for o in parts]; parts.clear(); ARMS.clear(); CI += 1; return
    if RIG: # clothes for players: nothing in the hands, and no hats or hair unless they belong to a hood
        gone = {'grip', 'rod', 'reel'} | (set() if i == 0 else set('coin fork tine handle pan finger glass strap bridge base bail'.split())) | (set() if i in (0, 4) else set('hair beard tache oh bob fringe cap band peak badge cuff beanie pom hat brim crown curl'.split()))
        drop = [o for o in parts if o.name.split('.')[0] in gone] + ([o for o in parts if o.name.split('.')[0] == 'mouth'][1:] if i == 1 else []); [(parts.remove(o), bpy.data.objects.remove(o)) for o in drop]
    r = random.Random(i + 5); arms = ARMS[:]; ARMS.clear(); mat_of = lambda k: parts[k].data.materials[0]
    def folds(v):
        a = math.atan2(v.x, -v.y); t = max(0, min(1, (.7 - v.z) / .5)); w = .3 + .7 * min(1, abs(a) / 1.1); q = 1 + t * t * w * (.05 * math.sin(a * 7 + i) + .028 * math.sin(a * 12 + 2 * i + v.z * 3)); return Vector((v.x * q, v.y * q, v.z - t * t * .012 * math.sin(a * 5 + i)))
    for o in parts:
        if o.name.split('.')[0] in ('coat', 'hem', 'trim', 'shirt', 'shorts') and abs(o.data.vertices[0].co.z) < 1.4:
            bm = bmesh.new(); bm.from_mesh(o.data); long = [e for e in bm.edges if e.calc_length() > .05]; long and bmesh.ops.subdivide_edges(bm, edges=long, cuts=2, use_grid_fill=True, smooth=.6); [setattr(v, 'co', folds(v.co)) for v in bm.verts]; bm.to_mesh(o.data); bm.free()
    coatm = next(o for o in parts if o.name.split('.')[0] in ('coat', 'shirt')).data.materials[0]
    def crease(v, n):
        o = 0
        for a, e, w in arms: d = (w - a).normalized(); o += fall((v - e).length, .17) * .0075 * math.sin((v - e).dot(d) * 85 + 2.6 * noise.noise(v * 9)) + fall((v - a).length, .13) * .0045 * math.sin((v - a).dot(d) * 75 + 3 * noise.noise(v * 11))
        if name == 'yuki' and v.z < .74: o += .008 * (1 - 2 * abs(math.sin((v.z - .2) * 17)) ** .5) * .8 # quilted parka
        if name in ('you', 'yuki') and v.z > 1.08: o += .004 * math.sin(v.z * 52 + v.x * 14 + 5 * noise.noise(v * 6)) * min(1, (v.z - 1.08) * 6) * (.5 + noise.noise(v * 5))
        g = Vector((v.x * 7, v.y * 7, v.z * 3)); return v + n * (o + (.008 if v.z < .74 else .002) * noise.noise(g) + (.003 if v.z < .74 else 0) * (1 - 3 * abs(noise.noise(g * 1.7))))
    k = grab('coat', 'arm', 'rim', 'shirt', mat=coatm); coat = fuse(k, 'garment', coatm, .0082, 3, crease, .5); B = tree(coat)
    def on(x, z, out=0.): p, n, _, _ = B.ray_cast(Vector((x, -2, z)), Vector((0, 1, 0))); return (p + n * out, n) if p else (Vector((x, -.3, z)), Vector((0, -1, 0)))
    tuft_ = lambda v, n: v + n * (.011 * noise.noise(v * 32) + .007 * noise.noise(v * 68))
    for g in ('hem', 'acuff', 'ruff', 'trim', 'pom'): # fleece and fur
        k = grab(g)
        if k is not None:
            mt = mat_of(k); soft = mt.name.split('.')[0] in ('cream', 'fur'); big = g in ('ruff', 'trim', 'pom'); fuse(k, g, mt, .0075, 2, (lambda v, n: v + n * (.02 * noise.noise(v * 22) + .011 * noise.noise(v * 48))) if big else tuft_ if soft else (lambda v, n: v + n * .003 * noise.noise(v * 20)), .6)
    # hair and beards: combed strands cut into the shape
    def strand(amp, fr, tw=1.5): return lambda v, n: v + n * amp * (.6 - 2.2 * abs(noise.noise(Vector((math.atan2(v.x, -(v.y - .02)) * fr + tw * noise.noise(v * 4), v.z * 1.7, 3)))) + .35 * noise.noise(Vector((math.atan2(v.x, -(v.y - .02)) * fr * 2.6, v.z * 3, 8))))
    for g, amp, fr in (('beard', .024, 8), ('hair', .013, 9), ('bob', .013, 11), ('tache', .012, 14), ('fringe', .008, 16)):
        k = grab(g)
        if k is not None: fuse(k, g, mat_of(k), .0075, 2, strand(amp, fr), .6)
    k = grab('curl')
    if k is not None: fuse(k, 'curl', mat_of(k), .0075, 1, lambda v, n: v + n * (.012 * math.sin(v.x * 85 + 6 * noise.noise(v * 9)) * math.sin(v.z * 85 + 6 * noise.noise(v * 8 + Vector((3, 0, 0)))) ), .6)
    # knitted hats and scarf: ribs with little v stitches
    def knit(ribs, amp, x0=0., top=9.): return lambda v, n: v + n * amp * min(1, max(0, (top - v.z) * 5)) * (abs(math.sin(math.atan2(v.y - .02, v.x - x0) * ribs / 2)) * 1.3 - .7 + .35 * math.sin(v.z * 230 + 1.6 * abs(math.sin(math.atan2(v.y - .02, v.x - x0) * ribs))))
    for g, ribs, amp, top in (('beanie', 34, .0085, 1.43), ('hat', 34, .0085, 1.5), ('scarf', 40, .006, 9), ('cuff', 46, .009, 9)):
        k = grab(g)
        if k is not None: fuse(k, g, mat_of(k), .0066, 1, knit(ribs, amp, 0., top), .55)
    k = grab('cap') if name == 'marlow' else None
    if k is not None: fuse(k, 'cap', one('canvascap', 'f6ead0', 'weave', .85, .4, f=1.2, cv=.06), .009, 3, lambda v, n: v + n * (.005 * noise.noise(v * 9) + .003 * math.sin(math.atan2(v.y, v.x) * 8) * (v.z > 1.24)), .5)
    k = grab('tail')
    if k is not None: mt = mat_of(k); fuse(k, 'tail', mt, .0066, 1, lambda v, n: v + n * .005 * (math.sin(v.x * 190) + .4 * math.sin(v.z * 230)), .7); [tube([(.082 + j * .017, -.325, .555), (.08 + j * .0175 + r.uniform(-.006, .006), -.34, .49)], [.0085, .005], 7, 'tassel', mt, 4) for j in range(6)]
    k = grab('creel')
    if k is not None: mt = mat_of(k); c = Vector((-.43, .02, 0)); fuse(k, 'creel', mt, .0066, 1, lambda v, n: v + n * .006 * (1 if v.z < .36 else .4) * math.sin(math.atan2((v.y - c.y) / .7, v.x - c.x) * 17) * (1 if math.sin(v.z * 150) > 0 else -1), .7); lathe([(.02, .355), (.137, .35), (.146, .362), (.137, .378), (.02, .392)], 40, 'lid', mt, 10, .72, T((-.43, .02, 0)))
    # one smooth head, blush painted in
    [(parts.remove(o), bpy.data.objects.remove(o)) for o in [o for o in parts if o.name.split('.')[0] in ('cheek', 'hem0')]]
    k = grab('head', 'nose', 'ear'); fuse(k, 'head', mat_of(k), .0078, 5, None, .6); k = grab('hand', 'finger') if name == 'yuki' else None
    if k is not None and any(o.name.startswith('finger') for o in parts[k:]): sel = [o for o in parts[k:] if o.data.materials[0].name.split('.')[0] == 's5']; [parts.remove(o) for o in sel]; k = len(parts); parts.extend(sel); fuse(k, 'palm', mat_of(k), .006, 3, None, .6)
    # tailoring: seams, pockets, buttons with rims
    ink = cove.bpy.data.materials['ink']; brass = one('snapm', 'e0b050', 'plain', .24, .1); line = lambda x0, z0, z1, x1=None, w=.0038: tube([on(x0 + ((x1 if x1 is not None else x0) - x0) * j / 12, z0 + (z1 - z0) * j / 12, .001)[0] for j in range(13)], [w, w], 6, 'seam', coatm, 24)
    def pocket(x, z, w=.115, h=.11):
        p, n = on(x, z, .003); Q = T(p) @ n.to_track_quat('-Y', 'Z').to_matrix().to_4x4(); kk = len(parts); box((0, 0, -h * .4), (w, .015, h), 'pocket', coatm, .007); box((0, -.007, .014), (w * 1.12, .018, .044), 'flap', coatm, .008); ball((0, -.018, .003), (.011, .006, .011), 'snap', brass, 3); pose(kk, Q)
    if name == 'you':
        line(.052, .66, .22); [pocket(s * .19, .4) for s in (-1, 1)]; [(parts.remove(o), bpy.data.objects.remove(o)) for o in [o for o in parts if o.name.split('.')[0] == 'strap']]; wd = bpy.data.materials['wood']; P = [Vector((-.33, .1, .42)) if RIG else Vector((-.47, .03, .37))] + [on(x, z, .012)[0] for x, z in ((-.27, .56), (-.2, .66), (-.13, .74))]; tube(P, [.017, .015], 8, 'strap', wd, 18)
    if name == 'marlow': line(.165, .72, .22, .185); [line(s * .02, .79, .66, s * .15) for s in (-1, 1)]; [pocket(s * .22, .4, .1, .09) for s in (-1, 1)]
    if name == 'ines': line(.0, .7, .24); [pocket(s * .19, .42) for s in (-1, 1)]
    if name == 'bram': line(.0, .74, .22); [pocket(s * .21, .38) for s in (-1, 1)]
    if name == 'tavi': line(.0, .8, .36); cm = bpy.data.materials['cream']; [ball(on(.012, z, .004)[0], (.011, .006, .011), 'sbutton', cm, 3) for z in (.74, .55, .44)]; [tube([on(s * .02, .8, .008)[0], on(s * .1, .765, .012)[0], on(s * .15, .8, .008)[0]], [.012, .018, .012], 8, 'collar', coatm, 10) for s in (-1, 1)]
    for o in [o for o in parts if o.name.split('.')[0] in ('button', 'print')]: # sit exactly on the folded cloth
        c = sum((v.co for v in o.data.vertices), Vector()) / len(o.data.vertices); p, n = on(c.x, c.z, .004); mt = o.data.materials[0]
        if o.name.startswith('print'): o.data.transform(T(p - c + n * .002)); continue
        parts.remove(o); bpy.data.objects.remove(o); kk = len(parts); lathe([(.002, .006), (.012, .006), (.018, .012), (.026, .011), (.029, .004), (.026, -.004), (.002, -.004)], 26, 'button', mt, 16); [ball((q * .006, 0, .007), (.0032, .0032, .002), 'hole', ink, 1) for q in (-1, 1)]; pose(kk, T(p) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    if RIG: [o.data.transform(T((-.2, .36, 0)) @ RZ(.62) @ T((.43, -.02, 0))) for o in parts if o.name.split('.')[0] in ('creel', 'lid')]
    if RIG:
        CLS = {k: c for c, ks in enumerate(('', 'garment pocket flap seam', 'hem acuff ruff trim', 'head nose palm fist hand bare shin foot', 'fringe brow', 'boot lace leg', 'scarf tail tassel', 'shorts thong')) for k in ks.split()}; P, C = [], []
        for o in parts: n = o.name.split('.')[0]; c = CLS.get(n, 0) if n != 'collar' else (1 if o.data.vertices[0].co.z > .5 else 5); c = 7 if name == 'tavi' and n == 'leg' else c; P += [tuple(o.matrix_world @ v.co) for v in o.data.vertices]; C += [c] * len(o.data.vertices)
        print('BAKED names', sorted({o.name.split('.')[0] for o in parts})); np.savez_compressed(os.path.join(OUT, 'c_' + name + '_rig_cls.npz'), p=np.array(P, np.float32), c=np.array(C, np.uint8))
    bake_pbr('c_' + name + ('_rig' if RIG else ''), kit.SIZE); CI += 1
def cast():
    cove.matte, cove.arm, cove.boots, cove.pose = cast_mat, cast_arm, cast_boots, cast_done
    if RIG: _f = cove.face; cove.face = lambda *a, **o: _f(*a, **{**o, 'mood': 'open', 'ears': CI not in (0, 4)}) # every player's face has the same open smile
    _l, _b = kit.lathe, kit.ball; cove.lathe = lambda pts, seg, name, mat, n=12, *a, **o: _l(pts, max(seg * 2, 28), name, mat, n * 2, *a, **o); cove.ball = lambda c, r, name, mat, sub=2, *a, **o: _b(c, r, name, mat, max(sub, 3), *a, **o); cove.n_cast()
def stage():
    r = random.Random(3); W3 = lambda n, c, ax, **o: one(n, mixh(c, '8a8078', .15), 'wood', .78, 1., axis=ax, cv=.22, edge=.35, **o); plank = [W3('plank%d' % i, c, 'x') for i, c in enumerate(('a87248', '96643f', 'b8835a'))]; wall = [W3('wall%d' % i, c, 'z') for i, c in enumerate(('8e6042', '80563a', '9a6a48'))]; post = W3('post', '7a5038', 'z'); rope = one('rope', 'c8a878', 'weave', .95, .9, f=.5); iron = one('ironr', '3a3c44', 'stucco', .5, .4)
    def deck(y0, y1, z, w):
        y = y0
        while y < y1 - .02: d = min(r.uniform(.14, .18), y1 - y); box((r.uniform(-.03, .03), y + d / 2, z - .025 + r.uniform(-.003, .003)), (w + r.uniform(-.07, .07), d - .009, .05), 'plank', r.choice(plank), .008, (0, 0, r.uniform(-.004, .004))); [ball((q * (w / 2 - .14), y + d / 2, z + .001), (.009, .009, .005), 'nail', iron, 1) for q in (-1, -.33, .33, 1)]; y += d
    deck(-.62, .62, 0, 4.5); deck(.6, 1.6, 1.5, 4.1)
    x = -2.02
    while x < 2.02: d = r.uniform(.15, .21); box((x + d / 2, .62, .74), (d - .009, .045, 1.49), 'wall', r.choice(wall), .008, (0, r.uniform(-.006, .006), 0)); x += d
    box((0, .59, 1.42), (4.08, .05, .09), 'rail', plank[1], .01); box((0, -.6, -.1), (4.4, .07, .13), 'beam', plank[1], .012); box((0, .55, -.1), (4.4, .07, .13), 'beam', plank[1], .012)
    for x in (-2.12, 0, 2.12):
        for y, h in ((-.7, .16 if x else -.04), (1.55, 1.42)): tube([(x, y, -1.5), (x, y, h)], [.1, .088], 18, 'post', post, 14); lathe([(.08, -.012), (.1, -.01), (.09, .02), (.002, .035)], 18, 'cap', iron, 6, 1, T((x, y, h)))
        x and tube([(x + math.cos(a) * .105, -.7 + math.sin(a) * .105, -.12 + a * .0045) for a in [i * .5 for i in range(44)]], [.014, .014], 7, 'wrap', rope, 130)
def quay_crafted(): cove.n_quay()
big = 4096 if kit.SIZE > 1024 else 2048
JOBS = dict(r1_me=(1, me_crafted, kit.SIZE), r1_quay=(1, quay_crafted, big), r2_me=(2, lambda: me_natural(2), kit.SIZE), r2_quay=(2, lambda: quay_real(2), big), r3_me=(3, lambda: me_natural(3), kit.SIZE), r3_quay=(3, lambda: quay_real(3), big), hero_me=(3, me_hero, kit.SIZE), stage=(3, stage, kit.SIZE))
want = [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('--')]
WANT = [w for w in want if w.startswith('c_')]
if WANT: LV = 3; cast()
for name, (lv, fn, size) in JOBS.items():
    if any(name.startswith(w) for w in want):
        LV = lv; random.seed(1); t = time.time(); fn(); print('BAKED', name, 'modelled in', round(time.time() - t, 1), 's'); bake_pbr(name, size)
        for m in list(bpy.data.materials): m.name = 'old_' + m.name
print('DONE')

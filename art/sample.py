# Style sample: the angler and a piece of island, modelled and painted by script.
# blender --background --factory-startup --python art/sample.py -- [angler] [island] [--draft]
import bpy, bmesh, math, random, os, sys, time
from mathutils import Vector, Matrix, noise
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
SIZE = 1024 if '--draft' in sys.argv else 2048
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='cycles')
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 12 if SIZE == 1024 else 32
try:
    P = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try: P.compute_device_type = kind
        except TypeError: continue
        P.get_devices()
        if any(d.type == kind for d in P.devices):
            for d in P.devices: d.use = d.type == kind
            S.cycles.device = 'GPU'; print('DEVICE', kind); break
except Exception as e: print('DEVICE cpu', e)

lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def rgb(h): return (*[lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1)

# ---------- paint ----------
def paint(name, dark, mid, light, z=(0, 1), scale=7, stretch=.45, grad=.3, dab=.2, tint=None, edge=.22, ao=.55, dist=.18):
    """Brushed colour: a vertical gradient, light from above, two sizes of dab, dark creases and pale worn edges."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
    def node(t, **k):
        n = N.new(t)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def math_(op, a, b=0., clamp=False):
        n = node('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    geo = node('ShaderNodeNewGeometry'); sep = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], sep.inputs[0])
    nrm = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], nrm.inputs[0])
    def dabs(sc, seed):
        mp = node('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sc, sc, sc * stretch); mp.inputs['Location'].default_value = (seed, seed * 2, seed * 3); mp.inputs['Rotation'].default_value = (.35, .25, .4); L.new(geo.outputs['Position'], mp.inputs[0])
        ns = node('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1.1; ns.inputs['Detail'].default_value = 2; L.new(mp.outputs[0], ns.inputs['Vector'])
        mx = node('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); L.new(ns.outputs['Color'], mx.inputs[0]); mx.inputs[1].default_value = (.8,) * 3; L.new(mp.outputs[0], mx.inputs[2])
        v = node('ShaderNodeTexVoronoi', feature='SMOOTH_F1'); v.inputs['Smoothness'].default_value = .07; L.new(mx.outputs[0], v.inputs['Vector'])
        c = node('ShaderNodeSeparateColor'); L.new(v.outputs['Color'], c.inputs[0]); return math_('SUBTRACT', c.outputs[0], .5), math_('SUBTRACT', c.outputs[1], .5)
    a1, a2 = dabs(scale * .8, 1.3); b1, b2 = dabs(scale * 1.7, 5.1)
    mp = node('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale * 7, scale * 7, scale * .7 if stretch < 1 else scale * 7); mp.inputs['Rotation'].default_value = (.35, .25, .4); L.new(geo.outputs['Position'], mp.inputs[0])
    br = node('ShaderNodeTexNoise'); br.inputs['Scale'].default_value = 1; br.inputs['Detail'].default_value = 1; L.new(mp.outputs[0], br.inputs['Vector']); bristle = math_('SUBTRACT', br.outputs[0], .5)
    g = math_('DIVIDE', math_('SUBTRACT', sep.outputs[2], z[0]), z[1] - z[0], True)
    t = math_('ADD', .5, math_('MULTIPLY', math_('SUBTRACT', g, .5), grad * 2))
    t = math_('ADD', t, math_('MULTIPLY', nrm.outputs[2], .15))
    t = math_('ADD', t, math_('MULTIPLY', a1, dab)); t = math_('ADD', t, math_('MULTIPLY', b1, dab * .5)); t = math_('ADD', t, math_('MULTIPLY', bristle, dab * .55))
    o = node('ShaderNodeAmbientOcclusion', samples=16); o.inputs['Distance'].default_value = dist
    t = math_('SUBTRACT', t, math_('MULTIPLY', math_('SUBTRACT', 1., o.outputs['AO']), ao))
    bv = node('ShaderNodeBevel', samples=8); bv.inputs['Radius'].default_value = .025
    dt = node('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(bv.outputs[0], dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1])
    e = math_('MULTIPLY', math_('SUBTRACT', .985, dt.outputs['Value']), 7, True); e = math_('MULTIPLY', e, math_('ADD', .6, a2)); e = math_('MULTIPLY', e, o.outputs['AO'])
    t = math_('ADD', t, math_('MULTIPLY', e, edge))
    r = node('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'EASE'; el = r.color_ramp.elements
    el[0].position, el[0].color = .08, rgb(dark); el[1].position, el[1].color = .92, rgb(light); k = el.new(.5); k.color = rgb(mid); L.new(t, r.inputs[0]); col = r.outputs[0]
    if tint: # a second hue breaks up the surface, as if from another brush load
        mi = node('ShaderNodeMix', data_type='RGBA'); f = math_('MULTIPLY', math_('ADD', math_('MULTIPLY', a2, 2.), math_('MULTIPLY', b2, .8)), .45, True); L.new(f, mi.inputs[0]); L.new(col, mi.inputs[6]); mi.inputs[7].default_value = rgb(tint); col = mi.outputs[2]
    em = node('ShaderNodeEmission'); L.new(col, em.inputs[0]); out = node('ShaderNodeOutputMaterial'); L.new(em.outputs[0], out.inputs[0]); return m

# ---------- shapes ----------
parts = []
def finish(me, name, mat, smooth=True, M=None):
    if M: me.transform(M)
    ob = bpy.data.objects.new(name, me); S.collection.objects.link(ob); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = smooth
    parts.append(ob); return ob
def from_bm(bm, name, mat, smooth=True, M=None):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return finish(me, name, mat, smooth, M)
def curve(pts, n):
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; seg = len(P) - 3
    for i in range(n + 1):
        u = i / n * seg; k = min(int(u), seg - 1); f = u - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return out
def rings(rs, close=True):
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rs]; n = len(V[0])
    for a, b in zip(V, V[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if close: bm.faces.new(V[0][::-1]); bm.faces.new(V[-1])
    return bm
def lathe(pts, seg, name, mat, n=12, sy=1., M=None, warp=None, smooth=True):
    rs = []
    for p in curve([(r, 0, z) for r, z in pts], n):
        r = max(.002, p.x); ring = [Vector((math.cos(i / seg * math.tau) * r, math.sin(i / seg * math.tau) * r * sy, p.z)) for i in range(seg)]
        rs.append([warp(v) if warp else v for v in ring])
    return from_bm(rings(rs), name, mat, smooth, M)
def tube(pts, rad, seg, name, mat, n=8, smooth=True):
    C = curve(pts, n); rs = []; up = Vector((.13, .97, .2)).normalized()
    for i, c in enumerate(C):
        d = (C[min(i + 1, n)] - C[max(i - 1, 0)]).normalized(); x = d.cross(up).normalized(); y = x.cross(d); u = i / n * (len(rad) - 1); k = min(int(u), len(rad) - 2); r = rad[k] + (rad[k + 1] - rad[k]) * (u - k)
        rs.append([c + (x * math.cos(j / seg * math.tau) + y * math.sin(j / seg * math.tau)) * r for j in range(seg)])
    return from_bm(rings(rs), name, mat, smooth)
def ball(c, r, name, mat, sub=2, rot=(0, 0, 0), lump=0, freq=2, smooth=True, seed=0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        if lump: v.co *= 1 + lump * noise.noise(v.co * freq + Vector((seed, seed * 1.7, 3)))
    r = (r,) * 3 if isinstance(r, (int, float)) else r
    M = Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Diagonal((*r, 1)); return from_bm(bm, name, mat, smooth, M)
def bevelled(bm, w, seg=1): bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > .4], offset=w, segments=seg, affect='EDGES', profile=.6, clamp_overlap=True); return bm
def box(c, s, name, mat, w=.012, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=s, verts=bm.verts); bevelled(bm, w)
    return from_bm(bm, name, mat, False, Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'))
def boulder(c, s, name, mat, rnd, n=16, w=.05): # hull of scattered points: big readable planes with worn edges
    bm = bmesh.new()
    for _ in range(n):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); bm.verts.new((v.x * s[0], v.y * s[1], v.z * s[2]))
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)], context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=.3, verts=bm.verts, edges=bm.edges); bevelled(bm, w); return from_bm(bm, name, mat, False, Matrix.Translation(c))

def bake(name):
    """Join what has been built, unwrap it, bake the paint into one texture, export one-material GLB."""
    global parts
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    ob = bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); ob.name = name; parts = []
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.003, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(name, SIZE, SIZE); mats = list(ob.data.materials)
    for m in {m.name: m for m in mats}.values():
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    t = time.time(); bpy.ops.object.bake(type='EMIT', margin=10, use_clear=True); print('BAKED', name, round(time.time() - t, 1), 's')
    img.filepath_raw = os.path.join(OUT, name + '.png'); img.file_format = 'PNG'; img.save()
    f = bpy.data.materials.new(name + '_painted'); f.use_nodes = True; nt = f.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = 1; b.inputs['Metallic'].default_value = 0
    i = nt.nodes.new('ShaderNodeTexImage'); i.image = img; nt.links.new(i.outputs[0], b.inputs['Base Color'])
    idx = [0] * len(ob.data.polygons); ob.data.materials.clear(); ob.data.materials.append(f); ob.data.polygons.foreach_set('material_index', idx)
    ob.data.calc_loop_triangles(); print('TRIS', name, len(ob.data.loop_triangles))
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), use_selection=True, export_image_format='JPEG', export_jpeg_quality=90); ob.hide_render = True

# ---------- the angler (faces -Y) ----------
def angler():
    coat = paint('coat', 'b0621c', 'f0aa2c', 'ffdc6a', (.15, .72), 8, tint='f58a2e'); trim = paint('trim', 'a88a68', 'eedcb4', 'fff6dc', (.1, .7), 12)
    skin = paint('skin', 'cf8262', 'f6bf98', 'ffe2c0', (.5, 1.05), 6, dab=.1, grad=.2, tint='f9b08c', ao=.28); hat = paint('hat', '86202c', 'd8412f', 'ff8250', (.95, 1.4), 8, tint='e8603a')
    boot = paint('boot', '2d3a58', '4a6a86', '86aab0', (0, .24), 11, tint='5a7f8a'); dark = paint('dark', '1c2038', '333a5c', '56608a', (0, 1.2), 12, dab=.2)
    hair = paint('hair', '3a1a1c', '71382c', 'b4663e', (.6, 1.05), 12, stretch=.2, tint='8c4630'); wick = paint('wick', '6e4028', 'b9803f', 'efc67c', (.3, .7), 16, stretch=2.4, dab=.4)
    wood = paint('wood', '4a2a26', '8f5a38', 'd09a5e', (0, 2), 16, stretch=.12); eye = paint('eye', '14121f', '1d1a2c', '2c2a44', dab=0, ao=0, edge=0); white = paint('white', 'ffffff', 'ffffff', 'ffffff', dab=0, ao=0, edge=0, grad=0)
    blush = paint('blush', 'd9553f', 'f07a5c', 'f98e6c', (.7, .9), 14, dab=.3, ao=0, edge=0); lip = paint('lip', '6e2430', '7c2c34', '8c3a3a', dab=.1, ao=0, edge=0)
    fishc = paint('fish', '1f5f86', '3f9cba', '9fe0d8', (.28, .62), 18, tint='5a7fc4'); finc = paint('fin', '9c3a3a', 'e8703e', 'ffb45c', (.2, .6), 18)
    # body: a bean in a raincoat
    lathe([(.02, .2), (.2, .19), (.315, .2), (.325, .24), (.3, .38), (.272, .52), (.25, .63), (.2, .69), (.02, .7)], 22, 'coat', coat, 16, .92)
    lathe([(.25, .6), (.285, .615), (.292, .65), (.27, .69), (.235, .7), (.225, .67)], 22, 'collar', coat, 9, .95, Matrix.Rotation(.07, 4, 'X'))
    tube([(.0, -.268, .62), (.012, -.262, .5), (.004, -.288, .36), (0, -.306, .215)], [.026, .03, .034, .036], 6, 'placket', trim, 6)
    for z, y in ((.56, -.29), (.44, -.303), (.32, -.323)): ball((.004, y, z), (.024, .013, .024), 'button', dark, 2)
    for s in (-1, 1): box((s * .185, -.232, .305), (.135, .03, .105), 'pocket', coat, .012, (-.08, 0, s * .66)); box((s * .186, -.24, .362), (.15, .035, .035), 'flap', coat, .01, (-.08, 0, s * .66))
    # head straight onto the coat, no neck
    ball((0, 0, .87), (.262, .245, .255), 'head', skin, 3, lump=.03)
    ball((0, -.262, .835), (.052, .05, .046), 'nose', skin, 2)
    for s in (-1, 1):
        ball((s * .262, .01, .85), (.03, .045, .058), 'ear', skin, 2)
        ball((s * .112, -.219, .895), (.038, .02, .056), 'eye', eye, 2, (0, 0, s * .42)); ball((s * .112 + .012, -.239, .918), (.013, .007, .016), 'glint', white, 1)
        ball((s * .178, -.18, .805), (.045, .012, .027), 'cheek', blush, 2, (0, 0, s * .72))
        tube([(s * .235, .03, .86), (s * .285, .045, .74), (s * .3, .02, .61), (s * .275, -.03, .52)], [.05, .066, .052, .012], 8, 'braid', hair, 9)
        ball((s * .294, .015, .625), (.05, .05, .024), 'tie', hat, 2)
    ball((0, .055, .905), (.274, .235, .25), 'hairback', hair, 3, lump=.05, freq=3)
    for x, r in ((-.13, .5), (-.02, .12), (.1, -.35)): ball((x, -.178, 1.0), (.088, .06, .06), 'fringe', hair, 2, (0, r, 0))
    tube([(-.07, -.226, .778), (-.03, -.24, .752), (.03, -.24, .75), (.076, -.225, .782)], [.006, .012, .012, .006], 6, 'mouth', lip, 6)
    # floppy sou'wester: the silhouette breaker
    def flop(v):
        r = math.hypot(v.x, v.y); k = max(0, (r - .25) / .22); a = math.atan2(v.y, v.x); return Vector((v.x, v.y * (1 + (.14 * k if v.y > 0 else 0)), v.z + k * (.03 * math.sin(a * 3 + .6) - (.085 if v.y > 0 else -.02) * abs(math.sin(a)))))
    HM = Matrix.Translation((0, .01, 1.005)) @ Matrix.Rotation(-.07, 4, 'X') @ Matrix.Rotation(.09, 4, 'Y')
    lathe([(.2, 0), (.33, -.012), (.445, -.05), (.468, -.04), (.455, -.018), (.35, .024), (.272, .05), (.23, .05)], 26, 'brim', hat, 13, 1, HM, flop)
    lathe([(.284, .02), (.284, .1), (.262, .19), (.2, .27), (.1, .315), (.002, .325)], 22, 'crown', hat, 11, .98, HM, lambda v: Vector((v.x + v.z * .12, v.y + v.z * .1, v.z)))
    lathe([(.27, .04), (.298, .05), (.3, .075), (.294, .1), (.27, .105)], 22, 'band', dark, 6, .98, HM, lambda v: Vector((v.x + v.z * .12, v.y + v.z * .1, v.z)))
    # legs and big wellies
    for s in (-1, 1):
        x = s * .125; tube([(x, 0, .27), (x, 0, .12)], [.082, .08], 10, 'leg', dark, 2)
        lathe([(.02, .0), (.098, .005), (.1, .06), (.098, .13), (.116, .185), (.11, .2), (.07, .195)], 14, 'shaft', boot, 9, 1, Matrix.Translation((x, .01, 0)))
        ball((x + s * .008, -.065, .062), (.108, .168, .075), 'toe', boot, 2, (0, 0, s * .16)); lathe([(.09, 0), (.112, .002), (.114, .026), (.09, .03)], 14, 'sole', dark, 4, 1.62, Matrix.Translation((x + s * .006, -.055, -.012)) @ Matrix.Rotation(s * .16, 4, 'Z'))
        lathe([(.1, .165), (.123, .172), (.124, .198), (.1, .204)], 14, 'cuff', trim, 5, 1, Matrix.Translation((x, .01, 0)))
    # arms, mitts: one holds the rod, one shows off the catch
    A = [(-.225, 0, .585), (-.36, -.03, .5), (-.415, -.16, .475)]; tube(A, [.088, .082, .088], 12, 'armL', coat, 7); tube([(-.408, -.145, .476), (-.42, -.185, .476)], [.098, .1], 12, 'cufL', trim, 2)
    ball((-.428, -.232, .482), (.062, .07, .066), 'handL', skin, 2); ball((-.375, -.245, .51), (.026, .045, .026), 'thumbL', skin, 2, (0, 0, .6))
    B = [(.225, 0, .585), (.39, -.02, .58), (.49, -.1, .72)]; tube(B, [.088, .084, .088], 12, 'armR', coat, 7); tube([(.483, -.093, .705), (.499, -.11, .742)], [.098, .1], 12, 'cufR', trim, 2)
    ball((.522, -.14, .795), (.066, .068, .068), 'handR', skin, 2); ball((.478, -.185, .8), (.03, .034, .04), 'thumbR', skin, 2)
    # rod, reel, line, float
    tube([(-.41, .0, .28), (-.43, -.24, .49), (-.445, -.42, .65)], [.026, .028, .024], 8, 'grip', wick, 5); tube([(-.445, -.42, .65), (-.49, -.95, 1.13), (-.52, -1.32, 1.36), (-.535, -1.6, 1.44)], [.017, .013, .009, .006], 6, 'rod', wood, 9)
    lathe([(.02, -.035), (.055, -.033), (.05, 0), (.055, .033), (.02, .035)], 10, 'reel', boot, 6, 1, Matrix.Translation((-.437, -.3, .455)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); ball((-.5, -.325, .44), .02, 'knob', trim, 1)
    tube([(-.535, -1.6, 1.44), (-.535, -1.61, 1.1), (-.53, -1.6, .84)], [.0035, .0035], 4, 'line', trim, 4); ball((-.53, -1.6, .79), (.05, .05, .056), 'float', hat, 2); ball((-.53, -1.6, .772), (.0515, .0515, .042), 'floatlow', trim, 2)
    # the catch, held by the tail
    F = Matrix.Translation((.55, -.225, .87)) @ Matrix.Rotation(math.pi - .1, 4, 'Y')
    k = len(parts); lathe([(.004, .08), (.03, .1), (.072, .2), (.088, .29), (.06, .38), (.006, .42)], 12, 'fish', fishc, 10, .55, F)
    def fan(pts, y=.011): # flat fin, pushed out from a soft outline in the xz plane
        bm = bmesh.new(); P = [bm.verts.new((x, -y, z)) for x, z in pts]; Q = [bm.verts.new((x, y, z)) for x, z in pts]; n = len(pts); bm.faces.new(P); bm.faces.new(Q[::-1])
        for k in range(n): bm.faces.new((P[k], Q[k], Q[(k + 1) % n], P[(k + 1) % n]))
        from_bm(bm, 'fin', finc, False, F)
    fan([(-.02, .11), (-.075, .03), (-.1, -.06), (-.05, -.045), (0, -.015), (.05, -.045), (.1, -.06), (.075, .03), (.02, .11)]); fan([(.06, .17), (.125, .19), (.14, .25), (.115, .31), (.07, .32)]); fan([(-.055, .2), (-.1, .19), (-.105, .24), (-.07, .27)])
    for a in (-1, 1): ball(F @ Vector((.018, a * .041, .355)), (.023, .012, .023), 'fw', white, 2); ball(F @ Vector((.018, a * .05, .358)), (.012, .007, .013), 'fe', eye, 1)
    # creel on the back
    lathe([(.03, .3), (.13, .3), (.155, .36), (.168, .46), (.158, .56)], 14, 'creel', wick, 9, .62, Matrix.Translation((0, .335, 0))); lathe([(.166, .55), (.182, .565), (.175, .595), (.1, .62), (.004, .625)], 14, 'lid', wood, 7, .64, Matrix.Translation((0, .335, 0))); box((0, .447, .535), (.05, .02, .1), 'strap', dark, .006)

# ---------- a piece of island ----------
def island():
    r = random.Random(11); top = .0
    rock = paint('rock', '3f3a5e', '8d7583', 'e6bd9c', (-1.15, .1), 3.2, .5, grad=.24, dab=.24, tint='7f86a0', edge=.42, dist=.4); grass = paint('grass', '2f6a4e', '74ad45', 'd8de62', (-.25, .12), 6, 1, grad=.22, dab=.26, tint='5aa656', dist=.3)
    bark = paint('bark', '46293a', '8a5647', 'd29a6c', (0, 1.9), 7, .16, dab=.3, tint='7a4a5a'); leaf = paint('leaf', '1f5a56', '3f9a55', 'c6dc5c', (1.35, 2.75), 5.5, .7, grad=.36, dab=.34, tint='2f8a6a', dist=.45, ao=.7)
    blade = paint('blade', '3a7a4a', '8cc048', 'eef07a', (0, .22), 9, .3, dab=.3); wood = paint('plank', '5a3436', 'b0703f', 'f0bc74', (0, .46), 9, .25, dab=.26, tint='9a5a4a', edge=.4); rope = paint('rope', '7a5a48', 'd8b27a', 'fff0c0', (0, .5), 20); petal = paint('petal', 'd8607a', 'f8909a', 'ffd8c8', (.1, .25), 20); cream = paint('cream', 'd8a860', 'ffe08a', 'fff4c8', (.1, .3), 20)
    for i in range(13):
        a = i / 13 * math.tau + r.uniform(-.1, .1); R = r.uniform(1.02, 1.3); boulder((math.cos(a) * R, math.sin(a) * R * .86, r.uniform(-.76, -.62)), (r.uniform(.42, .6), r.uniform(.42, .6), r.uniform(.42, .66)), 'rock', rock, r, 18)
    for i in range(9):
        a = i / 9 * math.tau + .3; R = r.uniform(1.35, 1.6); boulder((math.cos(a) * R, math.sin(a) * R * .86, r.uniform(-1.0, -.8)), (r.uniform(.3, .5), r.uniform(.3, .5), r.uniform(.25, .4)), 'rock', rock, r, 14, .04)
    boulder((1.02, .62, .1), (.36, .32, .3), 'rock', rock, r, 16, .04); boulder((.72, .86, .02), (.24, .2, .2), 'rock', rock, r, 14, .03)
    # turf laid over the rock, hanging in uneven tongues
    def turf(v):
        a = math.atan2(v.y, v.x); R = math.hypot(v.x, v.y); k = 1 + .13 * math.sin(a * 3 + 1) + .07 * math.sin(a * 7) + .05 * math.sin(a * 11 + 2); q = max(0, (R - 1.12) / .3); return Vector((v.x * k, v.y * k * .87, v.z - q * .24 * (.5 + .5 * math.sin(a * 9 + 2 * math.sin(a * 4))) + .035 * noise.noise(Vector((v.x * 1.6, v.y * 1.6, 0))) * (1 - q)))
    lathe([(1.0, -.3), (1.36, -.24), (1.46, -.15), (1.4, -.05), (1.2, -.005), (.6, .015), (.002, .02)], 56, 'turf', grass, 15, 1, None, turf)
    # wind-bent tree
    tube([(-.82, .5, -.1), (-.86, .52, .35), (-.72, .5, .85), (-.78, .46, 1.35), (-.6, .44, 1.8)], [.2, .135, .11, .1, .06], 10, 'trunk', bark, 12)
    for a in (.4, 2.2, 3.9, 5.3): tube([(-.82 + math.cos(a) * .08, .5 + math.sin(a) * .08, .14), (-.82 + math.cos(a) * .24, .5 + math.sin(a) * .24, .02), (-.82 + math.cos(a) * .4, .5 + math.sin(a) * .4, -.06)], [.09, .06, .02], 7, 'root', bark, 5)
    tube([(-.75, .49, 1.05), (-.98, .46, 1.35), (-1.12, .42, 1.62)], [.065, .045, .03], 7, 'branch', bark, 5)
    for i, (c, s) in enumerate([((-.55, .42, 2.1), (.66, .6, .42)), ((-1.12, .4, 1.86), (.46, .44, .32)), ((-.08, .36, 1.86), (.44, .42, .29)), ((-.72, .5, 2.48), (.44, .42, .3)), ((-.62, .02, 1.88), (.4, .36, .27)), ((-.6, .86, 1.95), (.44, .38, .3))]): ball(c, s, 'leaf', leaf, 3, lump=.42, freq=2.1, seed=i * 5 + 1)
    # tufts, flowers
    def tuft(x, y, n, h):
        for _ in range(n):
            a = r.uniform(0, math.tau); l = r.uniform(.6, 1.15) * h; b = Vector((x + math.cos(a) * .03, y + math.sin(a) * .03, .0)); d = Vector((math.cos(a), math.sin(a), 0)) * l * r.uniform(.25, .6); tube([b, b + d * .35 + Vector((0, 0, l * .65)), b + d + Vector((0, 0, l))], [.021, .017, .002], 4, 'blade', blade, 4)
    for x, y in ((.55, -.55), (-.5, -.62), (.95, -.1), (-1.0, -.05), (-.35, .75), (.3, .8), (.72, .42), (-.62, .12), (.1, -.86), (-.9, -.42)): tuft(x, y, 7, r.uniform(.13, .22))
    for x, y, m in ((.68, -.42, petal), (.8, -.55, cream), (-.72, -.45, petal), (.18, .62, cream), (-.98, .1, petal)):
        tube([(x, y, 0), (x + .015, y, .1), (x, y - .01, .17)], [.009, .008], 5, 'stem', blade, 3)
        for k in range(5): a = k / 5 * math.tau; ball((x + math.cos(a) * .028, y - .01 + math.sin(a) * .028, .18), (.024, .024, .012), 'petal', m, 1)
        ball((x, y - .01, .19), .015, 'heart', cream if m is petal else petal, 1)
    # crate
    cx, cy = .74, .2; C = lambda x, y, z: (cx + x * math.cos(.45) - y * math.sin(.45), cy + x * math.sin(.45) + y * math.cos(.45), z)
    box(C(0, 0, .215), (.36, .36, .36), 'core', wood, .01, (0, 0, .45))
    for i in range(3):
        z = .1 + i * .118
        for s in (-1, 1): box(C(0, s * .195, z), (.42, .035, .1), 'slat', wood, .01, (0, r.uniform(-.03, .03), .45)); box(C(s * .195, 0, z), (.035, .4, .1), 'slat', wood, .01, (r.uniform(-.03, .03), 0, .45))
        box(C(0, -.13 + i * .13, .41), (.43, .118, .035), 'lidslat', wood, .01, (0, 0, .45 + r.uniform(-.03, .03)))
    for sx in (-1, 1):
        for sy in (-1, 1): box(C(sx * .205, sy * .205, .215), (.055, .055, .42), 'post', wood, .012, (0, 0, .45))

want = [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('--')] if '--' in sys.argv else []
for name, make in (('angler', angler), ('island', island)):
    if not want or name in want: make(); bake(name)
print('DONE')

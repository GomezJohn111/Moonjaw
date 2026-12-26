# Shared kit for the painted models: brush materials, shape builders, texture baking and GLB export.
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
def paint(name, dark, mid, light, z=(0, 1), scale=7, stretch=.45, grad=.3, dab=.2, tint=None, edge=.22, ao=.55, dist=.18, splat=0, splat_scale=3, up=.15):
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
    t = math_('ADD', t, math_('MULTIPLY', nrm.outputs[2], up))
    t = math_('ADD', t, math_('MULTIPLY', a1, dab)); t = math_('ADD', t, math_('MULTIPLY', b1, dab * .5)); t = math_('ADD', t, math_('MULTIPLY', bristle, dab * .55))
    if splat: # crisp chalky patches, as if sponged on
        sp = node('ShaderNodeTexNoise'); sp.inputs['Scale'].default_value = splat_scale; sp.inputs['Detail'].default_value = 5; sp.inputs['Roughness'].default_value = .62; L.new(geo.outputs['Position'], sp.inputs['Vector'])
        t = math_('ADD', t, math_('MULTIPLY', math_('MULTIPLY', math_('SUBTRACT', sp.outputs[0], .54), 22, True), splat))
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
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    ob = bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); ob.name = name; parts.clear()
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


def pose(k, M):
    """Move everything built since parts[k]."""
    for o in parts[k:]: o.data.transform(M)
def slab(pts, y, name, mat, M=None, smooth=False, bev=0): # flat outline in xz, given thickness along y
    bm = bmesh.new(); P = [bm.verts.new((x, -y, z)) for x, z in pts]; Q = [bm.verts.new((x, y, z)) for x, z in pts]; n = len(pts); bm.faces.new(P); bm.faces.new(Q[::-1])
    for k in range(n): bm.faces.new((P[k], Q[k], Q[(k + 1) % n], P[(k + 1) % n]))
    if bev: bevelled(bm, bev)
    return from_bm(bm, name, mat, smooth, M)
def pebble(c, s, name, mat, rnd, n=12, sub=2, rot=0): # boulder worn smooth: a hull softened by subdivision
    bm = bmesh.new()
    for _ in range(n):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); bm.verts.new((v.x * s[0] * 1.22, v.y * s[1] * 1.22, v.z * s[2] * 1.22))
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[g for g in h['geom_interior'] + h['geom_unused'] if isinstance(g, bmesh.types.BMVert)], context='VERTS')
    me = bpy.data.meshes.new('tmp'); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new('tmp', me); S.collection.objects.link(ob); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = sub
    bm = bmesh.new(); bm.from_object(ob, bpy.context.evaluated_depsgraph_get()); bpy.data.objects.remove(ob); return from_bm(bm, name, mat, True, Matrix.Translation(c) @ Matrix.Rotation(rot, 4, 'Z'))
def leaves(c, r, n, size, name, mat, rnd, droop=.5): # loose leaves on an invisible ball, lit as if they were the ball
    V, F, Ns = [], [], []; c = Vector(c)
    for i in range(n):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        if d.z < -.55: d.z *= -1
        p = c + Vector((d.x * r[0], d.y * r[1], d.z * r[2])) * rnd.uniform(.78, 1.06); t = d.cross(Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)))).normalized(); t = (t + Vector((0, 0, -droop)) + d * .35).normalized(); w = d.cross(t).normalized(); q = size * rnd.uniform(.7, 1.3); k = len(V)
        V += [p, p + t * q * .45 + w * q * .36 + d * q * .08, p + t * q, p + t * q * .45 - w * q * .36 + d * q * .08]; F += [(k, k + 1, k + 2), (k, k + 2, k + 3)]; Ns += [(d + Vector((0, 0, .25))).normalized()] * 6
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update(); ob = finish(me, name, mat, True); me.normals_split_custom_set(Ns); return ob
def fish(M, body, fin, white, eye, s=1.):
    """Head at -Z, tail at +Z, about .55 long."""
    M = M @ Matrix.Scale(s, 4); lathe([(.004, -.27), (.05, -.24), (.085, -.14), (.092, -.04), (.066, .08), (.026, .17), (.018, .2)], 14, 'fish', body, 12, .56, M)
    slab([(-.018, .16), (-.06, .23), (-.115, .32), (-.05, .285), (0, .255), (.05, .285), (.115, .32), (.06, .23), (.018, .16)], .009, 'fin', fin, M); slab([(.075, -.13), (.13, -.07), (.15, .02), (.11, .0), (.055, .09)], .009, 'fin', fin, M); slab([(-.07, -.03), (-.115, .05), (-.08, .035), (-.045, .1)], .009, 'fin', fin, M)
    for a in (-1, 1):
        ball(M @ Vector((.018, a * .043, -.175)), (.021 * s, .021 * s, .021 * s), 'fw', white, 2); ball(M @ Vector((.02, a * .057, -.178)), (.012 * s,) * 3, 'fe', eye, 1); slab([(0, 0), (.045, .05), (.02, .075), (-.02, .03)], .006, 'pec', fin, M @ Matrix.Translation((-.01, a * .056, -.09)) @ Matrix.Rotation(a * .5, 4, 'Z'))
def main(**jobs):
    want = [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('--')] if '--' in sys.argv else []
    for name, make in jobs.items():
        if not want or any(name.startswith(w) for w in want): random.seed(1); make(); bake(name)
    print('DONE')

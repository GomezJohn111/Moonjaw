# A light copy of a finished model with the heavy one's detail baked on.  F=lite.py V="c_yuki" sh art/bake.sh   writes art/out/<name>_lite.glb
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import *
TRIS = 8000; GAP = 4

def load(name):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, name + '.glb'))
    ob = next(o for o in bpy.data.objects if o not in before and o.type == 'MESH'); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.ops.object.transform_apply(); return ob

def lighten(name, export=True):
    t = time.time(); hi = load(name); lo = hi.copy(); lo.data = hi.data.copy(); lo.name = name + '_lite'; S.collection.objects.link(lo)
    bm = bmesh.new(); bm.from_mesh(lo.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5) # glTF splits vertices along texture seams: weld them first
    bm.verts.ensure_lookup_table(); seen, isles = set(), []
    for v in bm.verts:
        if v in seen: continue
        st, g = [v], []; seen.add(v)
        while st:
            a = st.pop(); g.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen: seen.add(b); st.append(b)
        isles.append(g)
    # faces and eyes keep more of their share than fleece and cloth: protect small smooth pieces
    fc = {id(g): {f for v in g for f in v.link_faces} for g in isles}; area = {id(g): sum(f.calc_area() for f in fc[id(g)]) for g in isles}; n = {id(g): sum(len(f.verts) - 2 for f in fc[id(g)]) for g in isles}
    # pull the pieces apart while baking, or touching ones smear on to each other; both models move the same way
    key = lambda c: (round(c.x, 4), round(c.y, 4), round(c.z, 4)); home = {}
    for i, g in enumerate(isles):
        for v in g: home[key(v.co)] = i
    from mathutils.kdtree import KDTree
    kd = KDTree(sum(map(len, isles))); q = 0; own = []
    for i, g in enumerate(isles):
        for v in g: kd.insert(v.co, q); own.append(i); q += 1
    kd.balance()
    for v in hi.data.vertices: i = home.get(key(v.co)); v.co.x += GAP * (own[kd.find(v.co)[1]] if i is None else i)
    for i, g in enumerate(isles):
        for v in g: v.co.x += GAP * i
    def face(g): # eyes, sparkle, brows and mouth: small pieces at the front of the head, worth far more than their size
        c = sum((v.co for v in g), Vector()) / len(g); return area[id(g)] < .03 and c.y < -.2 and .78 < c.z < 1.14 and abs(c.x - GAP * round(c.x / GAP)) < .2
    share = {id(g): area[id(g)] ** .62 for g in isles}; tot = sum(share.values()); want = {k: min(n[k], max(12, TRIS * s / tot)) for k, s in share.items()}
    for g in isles:
        if face(g): want[id(g)] = min(n[id(g)], 260 if area[id(g)] > .003 else 90); print('BAKED face piece', n[id(g)], '->', round(want[id(g)]), round(area[id(g)], 5))
    print('BAKED pieces', len(isles), 'from', sum(n.values()))
    me = lo.data; out = []
    for g in isles:
        k = id(g); b2 = bmesh.new(); mp = {v: b2.verts.new(v.co) for v in g}
        for f in fc[k]:
            try: b2.faces.new([mp[v] for v in f.verts])
            except ValueError: pass
        m2 = bpy.data.meshes.new('p'); b2.to_mesh(m2); b2.free(); o = bpy.data.objects.new('p', m2); S.collection.objects.link(o); out.append((o, want[k], n[k]))
    bm.free(); bpy.data.objects.remove(lo)
    def shrink(scale):
        for o, w, c in out:
            o.modifiers.clear()
            if w * scale < c: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = max(.0005, w * scale / c)
        dg = bpy.context.evaluated_depsgraph_get(); q = 0
        for o, _, _ in out: e = o.evaluated_get(dg).to_mesh(); e.calc_loop_triangles(); q += len(e.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
        return q
    a, b = .3, 2.
    for _ in range(9):
        c = (a + b) / 2; q = shrink(c)
        if q > TRIS: b = c
        else: a = c
    q = shrink(a); bpy.ops.object.select_all(action='DESELECT')
    for o, _, _ in out: o.select_set(True)
    bpy.context.view_layer.objects.active = out[0][0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); lo = bpy.context.view_layer.objects.active; lo.name = name + '_lite'
    lo.data.polygons.foreach_set('use_smooth', [True] * len(lo.data.polygons)); lo.data.calc_loop_triangles(); print('TRIS', lo.name, len(lo.data.loop_triangles), 'from', sum(c for _, _, c in out))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.uv.smart_project(angle_limit=1.0, island_margin=.004, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT')
    # carry colour, bumps and shine over from the heavy model
    hm = hi.data.materials[0]; nt = hm.node_tree; pb = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); outn = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(pb.inputs['Base Color'].links[0].from_socket, em.inputs[0])
    lm = bpy.data.materials.new('lite'); lm.use_nodes = True; lo.data.materials.clear(); lo.data.materials.append(lm); lt = lm.node_tree; im = {}
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    for kd in ('EMIT', 'NORMAL', 'ROUGHNESS'):
        g = im[kd] = bpy.data.images.new(name + kd, SIZE, SIZE); g.colorspace_settings.name = 'sRGB' if kd == 'EMIT' else 'Non-Color'; x = lt.nodes.new('ShaderNodeTexImage'); x.image = g; lt.nodes.active = x
        nt.links.new((em if kd == 'EMIT' else pb).outputs[0], outn.inputs[0]); S.cycles.samples = 8 if kd == 'NORMAL' else 4
        bpy.ops.object.bake(type=kd, use_selected_to_active=True, cage_extrusion=.02, max_ray_distance=.05, margin=8, use_clear=True); g.pack()
    for v in lo.data.vertices: v.co.x -= GAP * round(v.co.x / GAP)
    b = next(x for x in lt.nodes if x.type == 'BSDF_PRINCIPLED'); I = {k: next(x for x in lt.nodes if x.type == 'TEX_IMAGE' and x.image == g) for k, g in im.items()}; lt.links.new(I['EMIT'].outputs[0], b.inputs['Base Color']); nm = lt.nodes.new('ShaderNodeNormalMap'); lt.links.new(I['NORMAL'].outputs[0], nm.inputs['Color']); lt.links.new(nm.outputs[0], b.inputs['Normal']); sp = lt.nodes.new('ShaderNodeSeparateColor'); lt.links.new(I['ROUGHNESS'].outputs[0], sp.inputs[0]); lt.links.new(sp.outputs[1], b.inputs['Roughness'])
    if not export: bpy.data.objects.remove(hi); return lo, im
    hi.select_set(False); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '_lite.glb'), use_selection=True, export_image_format='JPEG', export_jpeg_quality=88); print('BAKED', name + '_lite', round(time.time() - t, 1), 's')

if __name__ == '__main__':
    for w in [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('--')]: lighten(w)
    print('DONE')

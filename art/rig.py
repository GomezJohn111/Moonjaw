# Game copies of the cast: about 8,000 triangles, with bones.   blender --background --python art/rig.py -- you marlow ines bram yuki tavi [--draft]
# writes public/models/<name>.glb, _c.webp (colour) and _n.webp (bumps + shine). 'you' comes from c_you_rig.glb (real.py -- c_you --rig).
# wear_marlow wear_ines wear_bram wear_yuki wear_tavi: the same clothes for players, from c_<name>_rig.glb, with bare heads (hair and hats are art/dress.py).
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import collections, numpy as np, lite, kit
from kit import *
DST = os.path.join(OUT, '..', '..', 'public', 'models'); os.makedirs(DST, exist_ok=True); SM = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (x - a) / (b - a))))
PIV = dict(body=(0, 0, 0), chest=(0, 0, .34), head=(0, .02, .76), eyes=(0, -.24, 1.02), armL=(-.225, 0, .69), armR=(.225, 0, .69), elbowL=(-.405, 0, .539), elbowR=(.405, 0, .539), legL=(-.155, .02, .44), legR=(.155, .02, .44), kneeL=(-.155, .02, .2), kneeR=(.155, .02, .2))
PAR = dict(chest='body', head='chest', eyes='head', armL='chest', armR='chest', elbowL='armL', elbowR='armR', legL='body', legR='body', kneeL='legL', kneeR='legR')
def isles(bm):
    seen = set()
    for v in bm.verts:
        if v in seen: continue
        st, g = [v], []; seen.add(v)
        while st:
            a = st.pop(); g.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen: seen.add(b); st.append(b)
        yield g
def weights(ob, you, hood):
    bm = bmesh.new(); bm.from_mesh(ob.data); W = {}; box = []; eye = []
    for g in isles(bm): c = sum((v.co for v in g), Vector()) / len(g); lo = Vector([min(v.co[i] for v in g) for i in range(3)]); hi = Vector([max(v.co[i] for v in g) for i in range(3)]); box.append((g, c, lo, hi, hi - lo))
    for g, c, lo, hi, d in box:
        if .035 < d.x < .07 and .08 < d.z < .12 and .07 < abs(c.x) < .12 and c.y < -.2 and .88 < c.z < 1.08: eye.append((c, lo, hi))
    print('BAKED eyes', len(eye)); piv = {**PIV, 'eyes': (0, -.24, eye[0][0].z if eye else 1.02)}
    for g, c, lo, hi, d in box:
        rad = math.hypot(c.x, c.y); ax = abs(c.x); isH = rad < .33 and (hi.z > 1.1 or c.z > .8); face = c.z > .8 and lo.z > .62 and ax < .3 and rad < (.43 if hood else .33);  # a hooded face stands further forward
        isE = max(d) < .13 and any((c - e[0]).length < .06 and c.y < -.2 and c.z < e[2].z and abs(c.z - e[0].z) < .055 for e in eye); hand = you and ax > .4; boot = you and hi.z < .34 and .06 < ax < .3 and d.x < .3
        for v in g:
            p = v.co; w = {}; s = 1 if p.x > 0 else -1; S_ = 'R' if s > 0 else 'L'
            if isE: w['eyes'] = 1
            elif face: w['head'] = 1
            elif hand: w['elbow' + S_] = 1
            elif boot: k = SM(.26, .16, p.z); w['knee' + S_] = k; w['leg' + S_] = 1 - k
            else:
                h = SM(.68, .8, p.z) * (1 - SM(.36, .42, abs(p.x))) if isH else 0; a = e = 0
                if you:
                    q = p - Vector(PIV['arm' + S_]); u = Vector((s * .766, 0, -.643)); l = q.dot(u); r = (q - u * l).length; a = SM(.0, .13, l) * (1 - SM(.13, .19, r)) * (1 - h); e = a * SM(.18, .29, l)
                b = 1 - h - a; legs = SM(.42, .14, p.z) * .5 * b if you else 0; t = SM(-.12, .12, p.x); up = SM(.2, .5, p.z)
                w = dict(head=h, chest=(b - legs) * up, body=(b - legs) * (1 - up), legL=legs * (1 - t), legR=legs * t); w['arm' + S_] = a - e; w['elbow' + S_] = e
            W[v.index] = w
    bm.free(); return W, piv
def save(img, path, q): img.file_format = 'WEBP'; img.filepath_raw = path; img.save(quality=q)
def classes(ob, src): # which part of the outfit each point belongs to, so the game can recolour it
    from mathutils.kdtree import KDTree
    z = np.load(os.path.join(OUT, src + '_cls.npz')); P, C = z['p'], z['c']; kd = KDTree(len(P)); [kd.insert(p, i) for i, p in enumerate(P)]; kd.balance(); me = ob.data
    v = [int(C[kd.find(q.co)[1]]) for q in me.vertices]; bm = bmesh.new(); bm.from_mesh(me); fix = {}
    for g in isles(bm): k = collections.Counter(v[q.index] for q in g).most_common(1)[0][0]; fix.update({q.index: k for q in g})
    bm.free(); a = me.color_attributes.new('cls', 'BYTE_COLOR', 'CORNER'); print('BAKED classes', sorted(collections.Counter(fix.values()).items())); a.data.foreach_set('color_srgb', [x for l in me.loops for x in (*[fix[l.vertex_index] / 16] * 3, 1)])
def rig(n):
    you = n == 'you' or n.startswith('wear_'); src = 'c_' + n.replace('wear_', '') + ('_rig' if you else ''); lo, im = lite.lighten(src, False); W, piv = weights(lo, you, n in ('you', 'yuki', 'wear_yuki')); you and classes(lo, src); N = list(PIV); arm = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', arm); S.collection.objects.link(ao); bpy.ops.object.select_all(action='DESELECT'); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    if not you: N = N[:4]
    for b in N: q = arm.edit_bones.new(b); q.head = piv[b]; q.tail = Vector(piv[b]) + Vector((0, 0, .1)); q.roll = 0
    for b in N[1:]: arm.edit_bones[b].parent = arm.edit_bones[PAR[b]]
    bpy.ops.object.mode_set(mode='OBJECT'); vg = {b: lo.vertex_groups.new(name=b) for b in N}
    for i, w in W.items(): [vg[b].add([i], x, 'REPLACE') for b, x in w.items() if x > .004 and b in vg]
    lo.name = n; lo.parent = ao; lo.modifiers.new('a', 'ARMATURE').object = ao; m = bpy.data.materials.new(n); lo.data.materials.clear(); lo.data.materials.append(m)
    z = lite.SIZE; a = np.empty(z * z * 4, np.float32); b = np.empty_like(a); im['NORMAL'].pixels.foreach_get(a); im['ROUGHNESS'].pixels.foreach_get(b); a[2::4] = b[1::4]; a[3::4] = 1; g = bpy.data.images.new(n + 'NR', z, z); g.colorspace_settings.name = 'Non-Color'; g.pixels.foreach_set(a); g.scale(z // 2, z // 2); save(g, os.path.join(DST, n + '_n.webp'), 92); save(im['EMIT'], os.path.join(DST, n + '_c.webp'), 88)
    lo.select_set(True); bpy.ops.export_scene.gltf(filepath=os.path.join(DST, n + '.glb'), use_selection=True, export_image_format='NONE', export_vertex_color='ACTIVE' if you else 'NONE', export_all_vertex_colors=False, export_skins=True, export_animations=False, export_yup=True); print('BAKED', n); [bpy.data.objects.remove(o) for o in (lo, ao)]
for w in [a for a in sys.argv[sys.argv.index('--') + 1:] if not a.startswith('--')]: rig(w)
print('DONE')

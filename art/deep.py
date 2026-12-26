# Models for the deep-water update:   blender --background --python art/deep.py -- deep [--draft]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import plenty; from plenty import *
from plenty import P_
game = plenty.game; G = plenty.G; S2 = (-1, 1); TAU = math.tau

def carve(ob, pts, op, thick=2.): # keep what is inside (INTERSECT) or outside (DIFFERENCE) a flat outline in xz
    c = slab(pts, thick, 'cut', ob.data.materials[0], None, False, 0); parts.remove(c); m = ob.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.solver = 'EXACT'; m.object = c; bpy.context.view_layer.update()
    bm = bmesh.new(); bm.from_object(ob, bpy.context.evaluated_depsgraph_get()); ob.modifiers.clear(); bm.to_mesh(ob.data); bm.free(); bpy.data.objects.remove(c); [setattr(p, 'material_index', 0) for p in ob.data.polygons]; return ob
def twin(ob, name, mat, y=1.): # a copy, a touch narrower, in another colour
    me = ob.data.copy(); q = bpy.data.objects.new(name, me); S.collection.objects.link(q); me.materials.clear(); me.materials.append(mat); me.transform(Matrix.Diagonal((1, y, 1, 1))); parts.append(q); return q
PROFILE = [(.004, 0), (.46, .04), (.84, .15), (1., .34), (.88, .56), (.5, .78), (.2, .94), (.14, 1.)]; CX = -.66 # where the corners of the mouth are
roof = lambda x: -.045 - (CX - x) * .13 # the line the mouth is cut along
tooth = lambda M, s, m: lathe([(.030 * s, 0), (.024 * s, .035 * s), (.002, .085 * s)], 5, 'tooth', m, 3, .5, M, None, False)
def edge(o, dz, inset, n): # points along the lip, corner to front to corner
    xs = [CX - .06 - .60 * (i / n) ** .8 for i in range(n + 1)]; R_ = []
    for x in xs:
        z = roof(x) + dz; h = o.r(x)
        if h * .985 <= abs(z): break
        R_.append(Vector((x + inset * .5, max(0, o.W * math.sqrt(h * h - z * z) - inset), z)))
    k = R_[-1]; R_.append(Vector((k.x - .02, 0, k.z))); return [Vector((p.x, -p.y, p.z)) for p in R_] + R_[-2::-1]
def skin_(): return RL.real('shk2', 'f4f4f0', '5f7488', '8aa0b0', 'skin', .35, .4, z=(-.3, .3), k=8, grad=.0, cv=.08, up=.52)
def bodyof(b): o = Fish(3., .42, .82, b, PROFILE); return o, parts[-1]
RED = lambda: P_('shm2', '8a2036', .3, .15, ao=.3); GUM = lambda: P_('shg2', 'b04860', .25, .2, ao=.2); DARK = lambda: P_('shd2', '2c0814', .5, 0, ao=0); IVORY = lambda: P_('sht2', 'fffaf0', .25, .1, ao=0)
def shark2():
    b = skin_(); k = len(parts); o, B = bodyof(b); n = P_('shf2', '4c6074', .4, .4); w = IVORY(); lo = [(CX, roof(CX)), (-1.7, roof(-1.7)), (-1.7, -.9), (CX, -.9)]
    pal = twin(B, 'palate', RED(), .985); carve(pal, [(CX + .02, roof(CX) + .02), (-1.7, roof(-1.7) + .02), (-1.7, roof(-1.7) - .012), (CX - .014, roof(CX) - .012), (CX - .014, -.34), (CX + .02, -.34)], 'INTERSECT'); carve(B, lo, 'DIFFERENCE')
    ball((CX - .012, 0, -.17), (.02, .17, .11), 'gullet', DARK(), 3); L = edge(o, -.004, .006, 16); tube(L, [.007, .011, .007], 8, 'gum', GUM(), 60)
    T_ = curve(edge(o, -.012, .02, 16), 24); [tooth(T(p) @ RZ(math.atan2(p.y, -p.x - .55)) @ RY(.12) @ RX(math.pi), (1.25 - abs(i - 12) * .055) * (1 if i % 2 else .82), w) for i, p in enumerate(T_) if 0 < i < 24]
    o.fin([(-.28, .36), (-.02, .92), (.14, .9), (.22, .3)], n, .035); o.fin([(1., .1), (1.12, .24), (1.2, .22), (1.22, .06)], n, .02); X = 1.62; slab([(X - .1, -.06), (X + .22, -.42), (X + .36, -.46), (X + .22, .0), (X + .56, .8), (X + .4, .78), (X - .1, .07)], .035, 'fin', n, None, False, .01)
    [slab([(0, .1), (.3, .02), (.72, -.02), (.8, -.1), (.42, -.2), (0, -.16)], .025, 'pec', n, T((-.32, a * .3, -.14)) @ RX(-a * .35) @ RZ(a * .95) @ RX(1.5708), False, .008) for a in S2]
    [(ball(o.at(-.98, .13, a, -.012), (.06, .034, .055), 'eye', G['ink'], 3), ball(o.at(-1., .152, a, .016), .014, 'glint', G['white'], 1), ball(o.at(-.965, .178, a, -.004), (.13, .042, .03), 'brow', n, 3, (0, -.42, 0)), ball(o.at(-1.24, .06, a, -.004), (.02, .012, .012), 'nostril', G['ink'], 2), [tube([o.at(x, .14, a, .002), o.at(x + .03, 0, a, .004), o.at(x, -.12, a, .002)], [.008, .012, .008], 6, 'gill', n, 7) for x in (-.52, -.44, -.36)]) for a in S2]; pose(k, SPIN)
def sharkjaw():
    b = skin_(); k = len(parts); o, B = bodyof(b); d = -.026; w = IVORY(); fl = twin(B, 'floor', RED(), .97)
    carve(fl, [(CX - .01, roof(CX) + d + .010), (-1.7, roof(-1.7) + d + .010), (-1.7, roof(-1.7) + d - .02), (CX - .01, roof(CX) + d - .02)], 'INTERSECT'); carve(B, [(CX - .005, roof(CX) + d), (-1.7, roof(-1.7) + d), (-1.7, -.9), (CX - .005, -.9)], 'INTERSECT')
    ball((CX - .26, 0, roof(-.92) + d + .006), (.2, .11, .028), 'tongue', GUM(), 3); tube(edge(o, d + .004, .012, 16), [.007, .011, .007], 8, 'gum', GUM(), 60)
    T_ = curve(edge(o, d + .008, .032, 16), 21); [tooth(T(p) @ RZ(math.atan2(p.y, -p.x - .55)) @ RY(-.1), (1.02 - abs(i - 10.5) * .05) * (.8 if i % 2 else 1), w) for i, p in enumerate(T_) if 0 < i < 21]; pose(k, SPIN)

# ---------- what the arms in the Long Drop belong to. It lies on its back in the dark with its mouth open upwards. One unit is about four metres ----------
SKIN = lambda: RL.real('lev', 'c88a8c', '6a2140', 'a84a5c', 'skin', .28, .7, z=(-.6, .6), k=4, grad=.3, cv=.18)
def leviathan():
    b = SKIN(); q = random.Random(5); lathe([(.002, -1.0), (.6, -.9), (1., -.5), (1.1, -.05), (.98, .2), (.72, .33), (.4, .38), (.002, .39)], 48, 'body', b, 26, .96); ball((0, 1.0, -.1), (.86, 1.15, .74), 'mantle', b, 5, (.12, 0, 0), .06, 1.6); [ball((math.cos(t) * .86, math.sin(t) * .84, .16), (.2, .2, .13), 'swell', b, 3) for t in [i / 8 * TAU + .39 for i in range(8)]]
    [ball((a * .5, -.7, .3), (.29, .27, .25), 'socket', b, 4) for a in S2]; [(lambda t, r_: ball((math.cos(t) * r_, math.sin(t) * r_, .1 + .27 * (1.1 - r_)), .03 + q.random() * .05, 'wart', b, 2))(q.random() * TAU, .6 + q.random() * .42) for i in range(54)]; [(lambda x, y: ball((x, y, -.1 + .74 * math.sqrt(max(0, 1 - (x / .86) ** 2 - ((y - 1.) / 1.15) ** 2))), .03 + q.random() * .06, 'wart', b, 2))(-.6 + q.random() * 1.2, .7 + q.random() * 1.2) for i in range(40)]
    for i in range(8): # the thick ends of its arms
        t = i / 8 * TAU + .2; c, s = math.cos(t), math.sin(t); tube([(c * .7, s * .7, -.1), (c * 1.25, s * 1.22, .02), (c * 1.75, s * 1.7, -.32), (c * 2.15 - s * .25, s * 2.1 + c * .25, -.62), (c * 2.35 - s * .7, s * 2.3 + c * .7, -.5)], [.34, .3, .22, .13, .03], 14, 'arm', b, 34)
    RL.fuse(0, 'lev', b, .034, 3, None, .5); ye = P_('ley', 'ffd23c', .12, .1, ao=0); hot = P_('leh', 'ff7a2c', .2, .1, ao=0); ink = G['ink']; k = len(parts)
    look = Vector((0, -.32, .95)).normalized()
    for a in S2: c = Vector((a * .5, -.72, .42)); k = len(parts); ball(c, (.215, .205, .2), 'eye', ye, 4); tint(k, 5); d = Vector((a * .1, -.3, .95)).normalized(); M = T(c + d * .188) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); k = len(parts); lathe([(.002, .022), (.07, .014), (.115, -.012), (.125, -.06)], 26, 'iris', hot, 7, 1, M); tint(k, 5); lathe([(.002, .040), (.022, .036), (.034, -.03)], 18, 'slit', ink, 5, 2.9, M @ RZ(a * .25)); ball(c + d * .225 + Vector((.06, .05, .0)), .02, 'glint', G['white'], 2)
    [tube([c0 + Vector((math.cos(t) * .235, math.sin(t) * .225, .06 + .06 * math.sin(t))) for t in [j / 14 * math.pi * 1.15 - .25 for j in range(15)]], [.05, .085, .05], 10, 'lid', b, 30) for c0 in [Vector((a * .5, -.72, .42)) for a in S2]]
    for x, y, s in ((-.82, -.3, .075), (.82, -.32, .07), (-.9, .02, .055), (.92, .0, .06), (-.24, -.93, .05), (.22, -.95, .055)): z = .33 - (math.hypot(x, y) - .8) * .5; k = len(parts); ball((x, y, z), s, 'eye2', ye, 3); tint(k, 5); ball((x, y - s * .2, z + s * .72), (s * .3, s * .55, s * .4), 'slit', ink, 2)
    bo = P_('leb', 'e8d8c0', .4, .5); [tube([(x, y, z), (x * 1.1, y + .06, z + h * .6), (x * 1.16, y + .2, z + h)], [.06, .035, .003], 7, 'spine', bo, 8) for x, y, z, h in ((0, .55, .52, .34), (0, .95, .6, .42), (0, 1.4, .54, .38), (0, 1.8, .36, .3), (-.4, .75, .46, .26), (.4, .75, .46, .26), (-.44, 1.25, .46, .28), (.44, 1.25, .46, .28))]
    cup = P_('lec', 'f0c8bc', .5, .3)
    for i in range(8):
        t = i / 8 * TAU + .2; c, s = math.cos(t), math.sin(t)
        for j in range(2): u = 1.13 + j * .17; rr_ = .29 - j * .035; [lathe([(.02, 0), (.055, 0), (.06, .03), (.03, .02)], 10, 'cup', cup, 4, 1, T((c * u - s * v * rr_ * .5, s * u * .97 + c * v * rr_ * .5, .02 - max(0, u - 1.25) * .62 + rr_ * .86 + .05)) @ RZ(t) @ RY(max(0, u - 1.2) * .7) @ Matrix.Scale(rr_ * 4.6, 4)) for v in S2]
def levimaw(): # its mouth, on its own so it can open wide and clench
    b = SKIN(); red = P_('lem', '7a1430', .22, .5, ao=.5); dark = P_('led', '12040a', .6, 0, ao=0); lip = P_('lel', 'c0506c', .22, .6, ao=.3); w = P_('let', 'f4e6c8', .3, .3, ao=.15); q = random.Random(3); Z0 = .3
    lathe([(.74, Z0 - .06), (.66, Z0 + .06), (.6, Z0 + .2), (.52, Z0 + .3)], 44, 'rim', b, 10); tube([(math.cos(t) * .5, math.sin(t) * .5, Z0 + .3 + .02 * math.sin(t * 7)) for t in [i / 60 * TAU for i in range(61)]], [.075, .075], 12, 'lip', lip, 90); lathe([(.5, Z0 + .3), (.46, Z0 + .2), (.38, Z0 + .13), (.27, Z0 + .10), (.2, Z0 + .09)], 40, 'wall', red, 10); lathe([(.24, Z0 + .096), (.002, Z0 + .092)], 30, 'hole', dark, 4)
    [tube([(math.cos(t) * .44, math.sin(t) * .44, Z0 + .2), (math.cos(t) * .33, math.sin(t) * .33, Z0 + .135), (math.cos(t) * .22, math.sin(t) * .22, Z0 + .11)], [.014, .022, .01], 6, 'fold', lip, 6) for t in [i / 16 * TAU for i in range(16)]]
    for n_, r_, z, h, lean in ((17, .455, .29, .25, .75), (13, .36, .15, .2, .55), (9, .255, .105, .14, .35)):
        for i in range(n_): t = (i + .5 * (n_ % 2)) / n_ * TAU + q.random() * .1; s = h * (.8 + q.random() * .4); M = T((math.cos(t) * r_, math.sin(t) * r_, Z0 + z - .03)) @ RZ(t) @ RY(-lean); tube([M @ Vector((0, 0, 0)), M @ Vector((.02 * s, 0, s * .5)), M @ Vector((-.16 * s, 0, s))], [.036 * h / .2, .026 * h / .2, .002], 8, 'fang', w, 7)
LIST = dict(deep=lambda: [('shark2', shark2, 3000), ('sharkjaw', sharkjaw, 1300), ('leviathan', leviathan, 13000), ('levimaw', levimaw, 3200)])
if __name__ == '__main__':
    small = '--draft' in sys.argv
    for w in game.WORDS:
        random.seed(1); r.seed(7); game.PROPS.clear()
        for n, fn, tr in LIST[w]():
            try: fn(); prop(n, tr)
            except Exception as e: print('Error in', n); raise
        sheet(w, 1024 if small else 2048)
    print('DONE')

# The sea creatures of Moonjaw: tools to shape and paint them, and pictures of each one.
#   blender --background --python art/moon.py -- look sardine clerk ...     draws art/out/moon/<name>.png
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import game; from game import *
TAU = math.tau; S2 = (-1, 1); PI = math.pi

# ---------- painting: a picture formula instead of a brush. x runs from the head (-) to the tail (+), z is up ----------
class E:
    nt = None
    def __init__(s, v): s.v = v
    @staticmethod
    def op(o, *a, clamp=False):
        n = E.nt.nodes.new('ShaderNodeMath'); n.operation = o; n.use_clamp = clamp
        for i, v in enumerate(a):
            v = v.v if isinstance(v, E) else v
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: E.nt.links.new(v, n.inputs[i])
        return E(n.outputs[0])
    __add__ = __radd__ = lambda s, o: E.op('ADD', s, o)
    __mul__ = __rmul__ = lambda s, o: E.op('MULTIPLY', s, o)
    __sub__ = lambda s, o: E.op('SUBTRACT', s, o); __rsub__ = lambda s, o: E.op('SUBTRACT', o, s); __truediv__ = lambda s, o: E.op('DIVIDE', s, o); __neg__ = lambda s: s * -1; __pow__ = lambda s, o: E.op('POWER', s, o)
sin_ = lambda a: E.op('SINE', a); abs_ = lambda a: E.op('ABSOLUTE', a); min_ = lambda a, *b: min_(E.op('MINIMUM', a, b[0]), *b[1:]) if b else a; max_ = lambda a, *b: max_(E.op('MAXIMUM', a, b[0]), *b[1:]) if b else a
cut = lambda v, e=.012: E.op('ADD', v * (1 / e), .5, clamp=True) # 1 where v is above 0, with a soft edge
frac = lambda a, q: E.op('PINGPONG', a, q)
def noise(P, s, det=3, st=(1, 1, 1)):
    n = E.nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; m = E.nt.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = [s * q for q in st]; E.nt.links.new(P, m.inputs[0]); E.nt.links.new(m.outputs[0], n.inputs['Vector']); return E(n.outputs[0]) - .5
def cells(P, s, st=(1, 1, 1), rnd=1., feat='F1'):
    n = E.nt.nodes.new('ShaderNodeTexVoronoi'); n.feature = feat; n.inputs['Scale'].default_value = 1; n.inputs['Randomness'].default_value = rnd; m = E.nt.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = [s * q for q in st]; E.nt.links.new(P, m.inputs[0]); E.nt.links.new(m.outputs[0], n.inputs['Vector']); return E(n.outputs['Distance'])
def dot(x, z, cx, cz, r, ez=1.): return r - E.op('SQRT', (x - cx) * (x - cx) + (z - cz) * (z - cz) * (1 / ez ** 2)) # a spot; above 0 inside
def moon(x, z, cx, cz, r, d=.45, up=.2): return min_(dot(x, z, cx, cz, r), 0 - dot(x, z, cx + r * d, cz + r * up, r * .86)) # a crescent
CNT = [0]
def skin(base, marks=None, rough=.32, bump=.25, grain='smooth', f=1., ao=.45, wob=.04, loc=False): # loc: measure along a bent body instead of straight through the world
    """base: [(height, hex), …] from the belly up. marks(x, y, z, P) gives [(mask, hex), …] painted on top in order."""
    CNT[0] += 1; m = bpy.data.materials.new('moon%d' % CNT[0]); m.use_nodes = True; nt = E.nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes, nt.links
    ge = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], s.inputs[0]); X = E(s.outputs[0]); x = E.op('SUBTRACT', E.op('FLOORED_MODULO', X + GAP / 2, GAP), GAP / 2); y, z = E(s.outputs[1]), E(s.outputs[2])
    if loc: at_ = N.new('ShaderNodeAttribute'); at_.attribute_name = 'loc'; sl = N.new('ShaderNodeSeparateXYZ'); L.new(at_.outputs['Vector'], sl.inputs[0]); x, y, z = [E(q) - 4 for q in sl.outputs]
    c = N.new('ShaderNodeCombineXYZ'); [L.new(a.v, c.inputs[i]) for i, a in enumerate((x, y, z))]; P = c.outputs[0]
    def mix(a, k, b):
        n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; L.new(k.v, n.inputs[0]); n.inputs[7].default_value = rgb(b) if isinstance(b, str) else b
        if isinstance(a, str): n.inputs[6].default_value = rgb(a)
        else: L.new(a, n.inputs[6])
        return n.outputs[2]
    big = noise(P, 3.2, 3); col = base[0][1]; col = mix(col, cut(z - 99), col)
    for h, c_ in base[1:]: col = mix(col, cut(z + big * wob * 2 - h, .05), c_)
    for k, c_ in (marks(x, y, z, P) if marks else ()): col = mix(col, k, c_)
    br = noise(P, 9, 4, (1, 1, 2.2)); h = N.new('ShaderNodeHueSaturation'); L.new(col, h.inputs['Color']); L.new((1 + br * .32 + big * .22).v, h.inputs['Value']); col = h.outputs[0]
    a = N.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = .16; a.samples = 8; col = mix(col, E.op('MULTIPLY', 1 - E(a.outputs['AO']), ao * 1.5, clamp=True), '2a1c40')
    H = {'smooth': lambda: noise(P, 26, 3) * .5, 'scale': lambda: 1 - cells(P, 26 * f, (1, .25, 1), .15), 'plate': lambda: min_(cells(P, 6 * f, (1, .6, 1), .8, 'DISTANCE_TO_EDGE') * 7, 1), 'rough': lambda: noise(P, 12 * f, 6), 'pit': lambda: cells(P, 34 * f)}[grain]()
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = .03; L.new(H.v, b.inputs['Height']); p = N.new('ShaderNodeBsdfPrincipled'); L.new(b.outputs[0], p.inputs['Normal']); L.new(max_(rough + br * .12, .06).v, p.inputs['Roughness']); L.new(col, p.inputs['Base Color']); em = N.new('ShaderNodeEmission'); L.new(col, em.inputs[0]); o = N.new('ShaderNodeOutputMaterial'); L.new(p.outputs[0], o.inputs[0]); m['bsdf'] = p.name; return m
def fin_(root, tip, rays=9., rough=.4, spot=None): # a fin's paint: v runs from where it grows (0) to its edge (1), u along it
    m = skin([(0, root)], None, rough, .1, ao=.25); nt = E.nt; N, L = nt.nodes, nt.links; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'fin'; s = N.new('ShaderNodeSeparateColor'); L.new(a.outputs['Color'], s.inputs[0]); u, v = E(s.outputs[0]), E(s.outputs[1]); q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; L.new(E.op('MULTIPLY', v * v, 1.15, clamp=True).v, q.inputs[0]); q.inputs[6].default_value = rgb(root); q.inputs[7].default_value = rgb(tip); w = q.outputs[2]
    def over(k, h):
        nonlocal w; n = N.new('ShaderNodeMix'); n.data_type = 'RGBA'; L.new(k.v, n.inputs[0]); L.new(w, n.inputs[6]); n.inputs[7].default_value = rgb(h); w = n.outputs[2]
    over(E.op('MULTIPLY', cut(sin_(u * TAU * rays) - .55, .5), .5), mixh(root, '1c1430', .35))
    if spot: over(spot(u, v), spot.hex)
    h = next(n for n in N if n.type == 'HUE_SAT'); L.new(w, h.inputs['Color']); return m
def shine(c, rough=.12, lit=0): m = skin([(0, c)], None, rough, 0, ao=.1); m['lit'] = lit; b = m.node_tree.nodes[m['bsdf']]; b.inputs['Emission Color'].default_value = rgb(c); b.inputs['Emission Strength'].default_value = lit; return m

# ---------- shaping ----------
def smoothed(P, n): # a gentle curve through rows of numbers, first number rising
    out = []; m = len(P) - 1; k = len(P[0])
    def slope(i, j):
        if i in (0, m): a, b = (0, 1) if i == 0 else (m - 1, m); return (P[b][j] - P[a][j]) / (P[b][0] - P[a][0])
        a = (P[i][j] - P[i - 1][j]) / (P[i][0] - P[i - 1][0]); b = (P[i + 1][j] - P[i][j]) / (P[i + 1][0] - P[i][0]); return 0 if a * b <= 0 else 2 * a * b / (a + b)
    for q in range(n):
        t = (1 - math.cos(PI * q / (n - 1))) / 2 * .5 + q / (n - 1) * .5; x = P[0][0] + (P[-1][0] - P[0][0]) * t; i = max(j for j in range(m) if P[j][0] <= x + 1e-9); h = P[i + 1][0] - P[i][0]; s = (x - P[i][0]) / h
        out.append([x] + [(2 * s ** 3 - 3 * s * s + 1) * P[i][j] + (s ** 3 - 2 * s * s + s) * h * slope(i, j) + (3 * s * s - 2 * s ** 3) * P[i + 1][j] + (s ** 3 - s * s) * h * slope(i + 1, j) for j in range(1, k)])
    return out
class Body:
    """rows of (x, middle height, up, down, half width[, squareness 2 = round]) from the nose to the tail"""
    def __init__(o, rows, mat, seg=28, n=46, warp=None):
        o.R = smoothed([tuple(q) + (2,) * (6 - len(q)) for q in rows], n); V = []; F = []; o.warp = warp or (lambda p: p); W_ = []
        for q in o.R:
            for k in range(seg): W_.append(o.ring(q, TAU * k / seg)); V.append(o.warp(W_[-1]))
        for i in range(n - 1):
            for k in range(seg): a = i * seg; l = (k + 1) % seg; F.append((a + k, a + l, a + seg + l, a + seg + k))
        for i in (0, n - 1): V.append(sum((Vector(v) for v in V[i * seg:(i + 1) * seg]), Vector()) / seg); W_.append(Vector((o.R[i][0], 0, o.R[i][1]))); c = len(V) - 1; F += [(c, i * seg + (k + 1) % seg, i * seg + k)[::1 if i == 0 else -1] for k in range(seg)]
        me = bpy.data.meshes.new('b'); me.from_pydata(V, [], F); at_ = me.color_attributes.new('loc', 'FLOAT_COLOR', 'POINT'); [setattr(at_.data[i], 'color', (w[0] + 4, w[1] + 4, w[2] + 4, 1)) for i, w in enumerate(W_)] # + 4: colours cannot go below nothing
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); from_bm(bm, 'body', mat, True)
    @staticmethod
    def ring(q, t): x, c, u, d, w, s = q; a, b = math.cos(t), math.sin(t); e = 2 / s; return Vector((x, w * math.copysign(abs(a) ** e, a), c + (u if b > 0 else d) * math.copysign(abs(b) ** e, b)))
    def row(o, x):
        for a, b in zip(o.R, o.R[1:]):
            if a[0] <= x <= b[0]: k = (x - a[0]) / (b[0] - a[0]); return [p + (q - p) * k for p, q in zip(a, b)]
        return o.R[0] if x < o.R[0][0] else o.R[-1]
    def top(o, x, d=0.): q = o.row(x); return o.warp(Vector((x, 0, q[1] + q[2] - d)))
    def bot(o, x, d=0.): q = o.row(x); return o.warp(Vector((x, 0, q[1] - q[3] + d)))
    def at(o, x, z, a, out=0.): # the skin at this height; z from -1 (belly) to 1 (back)
        q = o.row(x); p = o.ring(q, math.asin(max(-1, min(1, z)))); return o.warp(Vector((x, a * (p.y + out), p.z)))
def sheet_(rows, mat, name='fin'): # a thin skin between rows of points
    n = len(rows); m = len(rows[0]); V = [tuple(p) for q in rows for p in q]; F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)]; me = bpy.data.meshes.new('f'); me.from_pydata(V, [], F); me.update(); ob = finish(me, name, mat, True); a = ob.data.color_attributes.new('fin', 'FLOAT_COLOR', 'POINT'); [setattr(a.data[i * m + j], 'color', (j / (m - 1), i / (n - 1), 0, 1)) for i in range(n) for j in range(m)]; return ob
def fin(A, B, mat, n=12, rows=4, notch=.12, spikes=0, bow=0., ripple=.012, side=None):
    """A web from curve A (on the body) to curve B (its edge). notch: how deep the edge dips between the spines"""
    a, b = curve([tuple(p) for p in A], n * 2), curve([tuple(p) for p in B], n * 2); N = side or Vector((0, 1, 0)); R = []
    for i in range(rows):
        t = i / (rows - 1); row = []
        for j, (p, q) in enumerate(zip(a, b)):
            k = 1 - (notch * .6 if j % 2 else 0) * (1 if i == rows - 1 else .3 if i == rows - 2 else 0); row.append(p.lerp(q, t * k) + N * (math.sin(t * PI * .5) * bow + (ripple if j % 2 else -ripple) * t))
        R.append(row)
    return sheet_(R, mat)
def dorsal(o, a, b, H, mat, n=9, lean=.25, under=False, **k): # H: heights along it, front to back
    X = [a + (b - a) * i / (len(H) - 1) for i in range(len(H))]; f = o.bot if under else o.top; s = -1 if under else 1; return fin([f(x, .02) for x in X], [f(x) + Vector((h * lean + .02 * i, 0, s * h)) for i, (x, h) in enumerate(zip(X, H))], mat, n, **k)
def tail(o, mat, up, dn, mid=.45, root=.05, n=14, back=None, **k): # up, dn: (backwards, height) of the two tips
    x = o.R[-1][0]; c = o.R[-1][1]; q = lambda dx, dz: o.warp(Vector((x + dx, 0, c + dz))); m = min(up[0], dn[0]) * mid
    return fin([q(-.03, root), q(-.02, root * .4), q(-.02, -root * .4), q(-.03, -root)], [q(*up), q(up[0] * .62 + m * .38, up[1] * .52), q(m, 0), q(dn[0] * .62 + m * .38, dn[1] * .52), q(*dn)], mat, n, **{**dict(notch=.05), **k})
def pecs(o, x, z, L, W, mat, back=.75, drop=-.25, n=7, out=.6, **k): # a pair of side fins: L long, W wide
    for a in S2:
        p = o.at(x, z, a, -.015); d = Vector((back, a * out, drop)).normalized(); w = Vector((-drop, 0, back)).normalized()
        fin([p + w * W * .16, p, p - w * W * .16], [p + d * L * .72 + w * W * .5, p + d * L + w * W * .05, p + d * L * .7 - w * W * .42, p + d * L * .3 - w * W * .4], mat, n, **{**dict(notch=.08, side=d.cross(w).normalized(), ripple=.006), **k})
def along(pts, x0, x1): # bend a straight body along a path
    C = curve(pts, 90)
    def w(p):
        u = max(0, min(89.999, (p.x - x0) / (x1 - x0) * 90)); i = int(u); d = (C[min(i + 2, 90)] - C[max(i - 1, 0)]).normalized(); s = Vector((0, 0, 1)).cross(d).normalized(); return C[i].lerp(C[i + 1], u - i) + s * p.y + d.cross(s) * p.z
    return w
def web(A, B, mat, rows=4, bow=0.): # like fin, but every corner stays a corner
    A = [Vector(a) for a in A]; B = [Vector(b) for b in B]; n = len(B) - 1; m = len(A) - 1; a = [A[min(int(i / n * m), m - 1)].lerp(A[min(int(i / n * m), m - 1) + 1], i / n * m - min(int(i / n * m), m - 1)) for i in range(n + 1)]; return sheet_([[p.lerp(q, i / (rows - 1)) + Vector((0, bow * math.sin(i / (rows - 1) * PI) * (1 if j % 2 else -1), 0)) for j, (p, q) in enumerate(zip(a, B))] for i in range(rows)], mat)
def hoop(o, x, w, mat, th=.012): q = o.row(x); rows = [(x - w, th * .2), (x - w * .8, th), (x + w * .8, th), (x + w, th * .2)]; return sheet_([[o.warp(o.ring([*(lambda k: (X, k[1], k[2] + t, k[3] + t, k[4] + t, k[5]))(o.row(X))], TAU * j / 28)) for j in range(29)] for X, t in rows], mat, 'hoop')
def cone(p, d, r_, h, mat, seg=7, name='spike'): d = Vector(d).normalized(); return lathe([(r_, 0), (r_ * .62, h * .5), (.001, h)], seg, name, mat, 5, 1, T(p) @ d.to_track_quat('Z', 'X').to_matrix().to_4x4())
MAPLE = [(0, .03), (.12, .15), (.12, .31), (.19, .25), (.2, .38), (.28, .22), (.43, .26), (.38, .11), (.56, 0), (.38, -.11), (.43, -.26), (.28, -.22), (.2, -.38), (.19, -.25), (.12, -.31), (.12, -.15), (0, -.03)]
def maple(p, s, mat, turn=0., y=0.): c, q = math.cos(turn), math.sin(turn); p = Vector(p); P_ = [p + Vector((x * c - z * q, y * x, x * q + z * c)) * s for x, z in MAPLE]; return web([p + Vector((-.02, 0, .02 * s)), p + Vector((-.02, 0, -.02 * s))], P_, mat, 4, .006)
INK = {}
DARK = {'goby', 'heart', 'moonjaw', 'abyss', 'gulper', 'lantern', 'boglantern', 'furnace', 'obsidian', 'magma', 'coal', 'thunder'} # creatures too dark for a dark eye: theirs is a plain glowing button instead
NOW = ['']
def eye(o, x, z, r, iris='f0b030', lid=None, lidz=.35, look=(-.2, 0), pup=.6, p=None, face=None):
    """The same eye as everybody else in the game: one plain dark button with one white glint. lid: a sleepy or stern eyelid"""
    if 'ink' not in INK: INK.update(ink=shine('14101a', .22), glint=shine('ffffff', .2, 1.2))
    dark = NOW[0] in DARK; m = INK.setdefault(iris, shine(iris, .25, 1.6)) if dark else INK['ink']; r *= .98
    for a in S2:
        c = p[0 if a < 0 else -1] if p else o.at(x, z, a, -r * .3); e = Vector((-.22, a, .08)).normalized() if face is None else Vector((face[0], a * face[1], face[2])).normalized(); M = T(c) @ e.to_track_quat('Y', 'Z').to_matrix().to_4x4()
        def cap(dx, dy, dz, s, mat, nm, fl, tall=1.): ob = ball((0, 0, 0), (s, s * fl, s * tall), nm, mat, 3); ob.data.transform(M @ T((dx * -a, dy, dz)))
        cap(0, 0, 0, r, m, 'eye', .62, 1.12)
        if not dark: cap(-r * .3, r * (.53 if lid else .47), r * (.08 if lid else .42), r * .27, INK['glint'], 'glint', .5)
        if lid:
            ob = ball((0, 0, 0), (r * 1.17, r * .84, r * 1.3), 'lid', lid, 3); bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(0, 0, r * max(lidz, .3)), plane_no=(a * -.22, -.12, -1), clear_outer=True); bm.to_mesh(ob.data); bm.free(); ob.data.transform(M)
def lips(o, x0, x1, z, mat, w=.012, dip=.0, n=9): # a mouth line round the front, corner to corner
    X = [x1 + (x0 - x1) * math.sin(i / (n - 1) * PI / 2) for i in range(n)]; L = [o.at(x, z + dip * (i / (n - 1)), -1, .002) for i, x in enumerate(X)]; R_ = [o.at(x, z + dip * (i / (n - 1)), 1, .002) for i, x in enumerate(X)]; P = L + [L[-1].lerp(R_[-1], .5) + Vector((-.004, 0, 0))] + R_[::-1]; tube([tuple(p) for p in P], [w * .4, w, w, w * .4], 7, 'lip', mat, 26)
def whisk(p, q, e, mat, w=.012): tube([tuple(p), tuple(q), tuple(e)], [w, w * .6, .002], 6, 'whisker', mat, 9)
def limb(P, rad, mat, seg=10, n=22, name='limb'): return tube([tuple(p) for p in P], rad, seg, name, mat, n)
MAKE = {}; KIND_ = {}
def kind(k):
    def w(f): MAKE[f.__name__.rstrip('_')] = f; KIND_[f.__name__.rstrip('_')] = k; return f
    return w

# ---------- pictures ----------
def stage():
    W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.62, .74, .9, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .55; S.render.film_transparent = True; S.render.resolution_x, S.render.resolution_y = 760, 520; S.cycles.samples = 24; S.cycles.use_denoising = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
    for d, e, c, s in (((-.5, -.75, .9), 3.6, (1, .93, .82), .25), ((.8, .5, .5), 2.6, (.65, .85, 1), .5), ((-.6, -.5, -.6), .8, (.6, .8, 1), .8)): l = bpy.data.lights.new('l', 'SUN'); l.energy = e; l.color = c; l.angle = s; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler()
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o; return o
def shoot(cam, name, turn=.42, tip=.2):
    d = Vector((-math.sin(turn) * math.cos(tip), -math.cos(turn) * math.cos(tip), math.sin(tip))); cam.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); M = d.to_track_quat('Z', 'Y').to_matrix().transposed(); pts = [M @ v.co for o in parts for v in o.data.vertices]; lo = [min(p[i] for p in pts) for i in range(3)]; hi = [max(p[i] for p in pts) for i in range(3)]; c = M.transposed() @ Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2])); cam.location = c + d * 6; cam.data.ortho_scale = max(hi[0] - lo[0], (hi[1] - lo[1]) * 760 / 520) * 1.06; S.render.filepath = os.path.join(OUT, 'moon', name + '.png'); bpy.ops.render.render(write_still=True)
def look(names):
    cam = stage(); os.makedirs(os.path.join(OUT, 'moon'), exist_ok=True)
    for n in names:
        random.seed(1); r.seed(7)
        for o in list(parts): bpy.data.objects.remove(o)
        parts.clear(); NOW[0] = n; MAKE[n](); print('MADE', n, sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons)); shoot(cam, n, *VIEW.get(n, ()))
VIEW = {}
# ---------- for the game: each creature as one light model, all of a sheet sharing one painted picture. The number is how many triangles it may use ----------
few = lambda names, t=2000, **o: [(n, o.get(n, t)) for n in names.split()]
BAKES = dict(
    fish=(2048, few('aurora button carp clerk dabber eel lantern minnow moonjaw parasol pike sardine smelt', 2100, button=2700, dabber=2400, moonjaw=3000, clerk=2200, minnow=1500, sardine=1500, smelt=1500)),
    fish2=(2048, few('asheel boglantern cod croaker dart discus gar goby gurnard koi mackerel magma mudcat narling perch phoenix postcard ray sunfish sword tide tuna', 1950, tuna=2500, cod=2200, tide=2600, mackerel=1500, phoenix=2300)),
    fish3=(2048, few('baker brolly firefly globe grayling lamplighter mitten tench thunder vane', 2000, lamplighter=2400, brolly=2400)),
    fish4=(2048, few('abyss anchor coal diver doubloon ghost glacier gulper herring jester lilycarp lolly mossback oldmaple sunking teapot', 2200, abyss=3000, glacier=2800, ghost=2600, mossback=3600, oldmaple=2800, sunking=3000, herring=1500)),
    fish5=(2048, few('bonelord cinderling drake furnace heart obsidian', 2400, bonelord=3400, drake=3200, heart=3000)),
    deep=(2048, few('shark2 sharkjaw serpent serpentjaw leviathan levimaw tentacle jelly', 2400, sharkjaw=1100, serpent=3600, serpentjaw=1100, leviathan=5200, levimaw=1800, tentacle=2000, jelly=1700)),
    palm=(512, [('palm', 1300)]))
def bake_sheet(w, size, L):
    for n, f, t in L:
        random.seed(1); r.seed(7); NOW[0] = n; f()
        for o in parts: # lamps, and the plain glowing eyes of the dark ones, shine at night
            if o.name.split('.')[0] != 'glint' and o.data.materials and o.data.materials[0].get('lit', 0) >= 1: o['cls'] = 5
            o['keep'] = {'eye': 260 if w == 'deep' else 110, 'glint': 24, 'lid': 70, 'body': 0 if w == 'deep' else 640}.get(o.name.split('.')[0], 0) # faces stay smooth however far it is
        game.prop(n, t)
    game.sheet(w, size)
if __name__ == '__main__':
    sys.modules['moon'] = sys.modules['__main__']
    import glob, importlib
    for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moon_*.py'))): importlib.import_module(os.path.basename(f)[:-3])
    W = game.WORDS
    if W[0] == 'bake': # one sheet for the game:   blender --background --python art/moon.py -- bake fish2
        from moon_foes import RAW
        for w in W[1:]:
            size, L = BAKES[w]; bake_sheet(w, size, [(n, RAW.get(n) if w in ('deep', 'palm') else MAKE[n], t) for n, t in L])
    if W[0] == 'look': look([n for n in (W[1:] or MAKE) if n in MAKE])
    print('DONE')

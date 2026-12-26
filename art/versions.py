# Three style directions for Small Fry. blender --background --factory-startup --python art/versions.py -- [a] [b] [c] [--draft]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
T, RZ, RX, RY = Matrix.Translation, lambda a: Matrix.Rotation(a, 4, 'Z'), lambda a: Matrix.Rotation(a, 4, 'X'), lambda a: Matrix.Rotation(a, 4, 'Y')
flat = lambda n, c: paint(n, c, c, c, dab=0, ao=0, edge=0, grad=0, up=0)

# ================= A. MISTY COVE: smooth matte shapes, sponge-textured rock =================
def a_me():
    q = dict(dab=.07, edge=.1, ao=.35); coat = paint('coat', 'e09018', 'ffc42e', 'ffdf6a', (.1, 1.3), 4, grad=.2, **q); trim = paint('trim', 'd8c8a8', 'fff2d8', 'fffaf0', (0, 1), 6, **q); skin = paint('skin', 'e09a70', 'ffc79c', 'ffdcb8', (.7, 1.15), 5, grad=.18, **q)
    red = paint('red', 'a82a34', 'ea4a3c', 'ff7a58', (0, .3), 6, grad=.25, **q); ink = flat('ink', '241c30'); white = flat('white', 'ffffff'); pink = flat('pink', 'ff8a7a'); mouth = flat('mouth', '7a2436'); hair = paint('hair', '5a2c2a', '8a4632', 'b0643c', (.9, 1.2), 9, **q)
    wood = paint('wood', '6a3a2c', 'a8683e', 'd0935a', (0, 1.6), 10, stretch=.2, dab=.12); body = paint('fishc', 'f0503a', 'ff8648', 'ffe0a0', (0, 1.2), 9, grad=.1, **q); fin = paint('fin', 'c03048', 'f05a4a', 'ff9a60', (0, 1.2), 9, **q)
    # one bean: coat and hood in a single sweep, tip flopping back
    def flop(v): k = max(0, v.z - 1.1); return Vector((v.x + k * .25, v.y + k * k * 2.4, v.z + k * .22))
    lathe([(.02, .17), (.26, .165), (.345, .19), (.345, .27), (.32, .45), (.292, .62), (.285, .72), (.31, .86), (.312, .99), (.265, 1.13), (.165, 1.25), (.075, 1.34), (.004, 1.4)], 28, 'coat', coat, 26, .94, None, flop)
    lathe([(.335, .185), (.36, .195), (.36, .24), (.34, .25)], 28, 'hem', trim, 5, .94)
    ball((0, -.135, .92), (.228, .225, .215), 'face', skin, 4)
    tube([(math.cos(a) * .232, -.262 + .075 * math.cos(a) ** 2 + .03 * math.sin(a), .925 + math.sin(a) * .222) for a in [i / 16 * math.tau for i in range(17)]], [.045, .045], 10, 'rim', coat, 40)
    f = lambda x, z, o=0: (x, -.135 - .225 * math.sqrt(max(.02, 1 - (x / .228) ** 2 - ((z - .92) / .215) ** 2)) - o, z)
    for s in (-1, 1):
        ball(f(s * .092, .945), (.03, .013, .05), 'eye', ink, 3, (0, 0, s * .42)); ball(f(s * .092 + .011, .966, .01), (.01, .006, .013), 'glint', white, 2); ball(f(s * .15, .872), (.034, .01, .021), 'cheek', pink, 2, (0, 0, s * .75))
        tube([f(s * .05, 1.02, .004), f(s * .092, 1.028, .006), f(s * .13, 1.012, .004)], [.007, .011, .006], 7, 'brow', hair, 6)
    ball(f(0, .912, -.006), (.02, .02, .017), 'nose', skin, 2); ball(f(0, .838), (.052, .013, .036), 'mouth', mouth, 3); ball(f(0, .82, .006), (.03, .008, .014), 'tongue', pink, 2); ball(f(0, .863, .006), (.034, .007, .008), 'teeth', white, 2)
    for x, r in ((-.07, .5), (.0, .1), (.065, -.35)): ball(f(x, 1.075, -.01), (.05, .035, .034), 'fringe', hair, 2, (0, r, 0))
    for y, z in ((-.318, .62), (-.325, .5), (-.337, .38)): ball((0, y + .035, z), (.026, .014, .026), 'button', red, 2)
    # both mitts hauling on the rod
    for s, hand, el in ((-1, (-.035, -.56, .66), (-.33, -.3, .54)), (1, (.045, -.5, .52), (.35, -.26, .5))):
        w = Vector(hand); e = Vector(el); d = (w - e).normalized(); tube([(s * .235, -.03, .64), tuple(e), tuple(w - d * .09)], [.095, .086, .09], 14, 'arm', coat, 10); tube([tuple(w - d * .115), tuple(w - d * .07)], [.101, .103], 14, 'cuff', trim, 2); ball(hand, (.07, .07, .07), 'mitt', skin, 3)
    tube([(.06, -.4, .36), (.02, -.52, .56), (0, -.62, .74)], [.028, .032, .026], 10, 'grip', red, 6); R = [(0, -.62, .74), (0, -.88, 1.14), (0, -1.25, 1.46), (0, -1.62, 1.5), (0, -1.88, 1.3)]; tube(R, [.02, .016, .012, .009, .006], 8, 'rod', wood, 20)
    lathe([(.02, -.035), (.062, -.033), (.05, 0), (.062, .033), (.02, .035)], 14, 'reel', ink, 7, 1, T((.03, -.44, .5)) @ RY(math.pi / 2)); ball((.09, -.42, .53), .02, 'knob', red, 2)
    pose(0, RX(-.24)); k = len(parts)
    # planted wellies
    for s, y in ((-1, -.2), (1, .06)):
        x = s * .17; tube([(x * .8, .02, .3), (x, y + .02, .14)], [.085, .08], 12, 'leg', ink, 3); lathe([(.02, 0), (.1, .004), (.102, .07), (.1, .15), (.118, .2), (.1, .212), (.07, .2)], 16, 'shaft', red, 12, 1, T((x, y + .02, 0))); ball((x + s * .01, y - .055, .068), (.112, .17, .08), 'toe', red, 3, (0, 0, s * .2)); lathe([(.09, 0), (.116, .002), (.118, .026), (.09, .03)], 16, 'sole', trim, 4, 1.6, T((x + s * .008, y - .045, -.012)) @ RZ(s * .2))
    tip = RX(-.24) @ Vector(R[-1]); F = Vector((.12, -2.35, .62)); tube([tuple(tip), tuple(F + Vector((0, 0, -.0)))], [.005, .005], 4, 'line', trim, 2)
    fish(T(F + Vector((.05, -.08, -.28))) @ RX(-.5) @ RZ(1.2) @ RX(math.pi) @ RY(.35), body, fin, white, ink, 1.35)
    pose(0, T((-.22, .05, .02)) @ RZ(.78))
def a_land():
    r = random.Random(5); q = dict(dab=.08, edge=.12); rock = paint('rock', '6f6a88', 'a89aa0', 'e8d4c0', (-1.2, 1.2), 1.4, grad=.26, splat=.2, splat_scale=2.6, ao=.6, dist=.5, up=.24, **q); sand = paint('sand', 'a8744e', 'f2c886', 'ffe6b4', (-1.1, -.15), 2, grad=.25, splat=.07, splat_scale=7, ao=.5, dist=.4, **q)
    bark = paint('bark', '7a4a3a', 'b87a50', 'e0a870', (0, 2.6), 4, dab=.1, ao=.5); leaf = paint('leaf', '1f7a5a', '3fae5a', 'b4e060', (1.9, 3.0), 3, grad=.3, dab=.12, edge=.1, ao=.5, dist=.4); nut = paint('nut', '4a2a2a', '7a4632', 'a8683c', (2, 2.7), 6); grass = paint('grass', '2f8a5a', '66be54', 'cbea6a', (0, .3), 5, dab=.1, edge=0)
    foam = flat('foam', 'f4fffa'); tin = paint('tin', '3a6a8a', '5aa0b8', 'a8dcd8', (0, .26), 6, **q); star = paint('star', 'd84a4a', 'ff7a58', 'ffb080', (-.1, .1), 9, **q)
    def dune(v): a = math.atan2(v.y, v.x); k = 1 + .1 * math.sin(a * 2 + .6) + .06 * math.sin(a * 5); return Vector((v.x * k, v.y * k * .85, v.z))
    lathe([(.1, -1.3), (2.05, -1.2), (1.95, -.95), (1.6, -.55), (1.2, -.16), (.85, -.02), (.4, .015), (.002, .02)], 48, 'sand', sand, 20, 1, None, dune)
    for c, s in (((-1.1, .75, -.1), (.75, .62, .72)), ((-.35, 1.15, .05), (.7, .5, .95)), ((.55, 1.0, -.2), (.62, .5, .6)), ((-1.45, .1, -.6), (.55, .5, .42)), ((-1.0, .95, .62), (.42, .36, .4)), ((1.25, .55, -.62), (.45, .4, .34)), ((-1.0, -.85, -.72), (.36, .3, .24)), ((1.5, -.35, -.98), (.34, .3, .26)), ((-1.75, -.35, -1.0), (.4, .34, .3)), ((.42, -1.3, -.6), (.13, .1, .08)), ((.62, -1.22, -.59), (.08, .07, .05)), ((-.5, -1.38, -.68), (.1, .09, .06))): pebble(c, s, 'rock', rock, r, 13, 3, r.uniform(0, 6))
    TR = [(-.72, .5, -.1), (-.62, .5, .6), (-.4, .46, 1.3), (-.02, .4, 1.95), (.42, .32, 2.42)]; tube(TR, [.15, .105, .09, .08, .075], 14, 'trunk', bark, 16)
    for c in curve(TR, 13)[1:-1]: lathe([(.085, -.03), (.118, .0), (.118, .02), (.08, .05)], 14, 'ring', bark, 4, 1, T(c) @ RY(.28))
    top = Vector((.42, .32, 2.42))
    for i in range(9):
        a = i / 9 * math.tau + .2; l = r.uniform(.95, 1.2); d = Vector((math.cos(a), math.sin(a), 0)); e = d.cross(Vector((0, 0, 1))); V, Fs = [], []; n = 9; lift = r.uniform(.2, .36)
        for j in range(n + 1): # fronds: a folded blade with a saw-tooth edge
            u = j / n; p = top + d * l * u * (1 - .12 * u) + Vector((0, 0, lift * math.sin(u * 2.3) * 1.25 - u * u * .82)); w = .2 * math.sin(math.pi * min(1, u * .86 + .12)) ** .8 * (1.12 if j % 2 else .72)
            V += [p + e * w - Vector((0, 0, w * .55)), p, p - e * w - Vector((0, 0, w * .55))]
            if j: k = 3 * (j - 1); Fs += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
        me = bpy.data.meshes.new('frond'); me.from_pydata(V, [], Fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.018); from_bm(bm, 'frond', leaf, False)
    for a in (.3, 2.3, 4.4): ball(top + Vector((math.cos(a) * .11, math.sin(a) * .11, -.1)), .092, 'nut', nut, 2)
    for x, y, h in ((-.95, -.15, .3), (.5, .45, .26), (-1.15, -.3, .22), (.75, .25, .2)):
        for _ in range(9): a = r.uniform(0, math.tau); l = h * r.uniform(.6, 1.2); d = Vector((math.cos(a), math.sin(a), 0)) * l * .5; b = Vector((x, y, -.08)); tube([b, b + d * .35 + Vector((0, 0, l * .7)), b + d + Vector((0, 0, l))], [.024, .02, .002], 5, 'blade', grass, 5)
    B = T((.42, -.62, .0)) @ RZ(.3); lathe([(.1, 0), (.115, .01), (.15, .23), (.16, .24), (.145, .245), (.1, .06), (.002, .05)], 18, 'bucket', tin, 12, 1, B); tube([tuple(B @ Vector((math.cos(a) * .15, .02 * math.sin(a), .23 + .13 * math.sin(a)))) for a in [i / 8 * math.pi for i in range(9)]], [.008, .008], 6, 'handle', nut, 12)
    pts = [((.1 if i % 2 == 0 else .042) * math.cos(i / 10 * math.tau), (.1 if i % 2 == 0 else .042) * math.sin(i / 10 * math.tau)) for i in range(10)]; slab(pts, .018, 'star', star, T((-.3, -.95, -.0)) @ RX(math.pi / 2 - .5), False, .012)
    # splash under the leaping fish
    sp = (T((-.22, .05, 0)) @ RZ(.78)) @ Vector((.12, -2.4, 0)); 
    for i in range(11): a = i / 11 * math.tau; h = r.uniform(.24, .55); d = Vector((math.cos(a), math.sin(a), 0)); b = Vector((sp.x, sp.y, -1.0)) + d * .16; tube([b, b + d * .07 + Vector((0, 0, h * .6)), b + d * .2 + Vector((0, 0, h))], [.05, .035, .008], 6, 'splash', foam, 6); ball(b + d * r.uniform(.2, .36) + Vector((0, 0, h + r.uniform(.02, .3))), r.uniform(.014, .034), 'drop', foam, 1)

# ================= B. STORYBOOK: loose brush dabs everywhere =================
def b_me():
    straw = paint('straw', 'b8782e', 'f0c25a', 'fff0a8', (.95, 1.3), 13, stretch=2.2, dab=.26, tint='e89a48'); red = paint('ribbon', '8a2438', 'd84848', 'ff8a68', (0, 1.4), 9, tint='e86a4a'); knit = paint('knit', 'c0a488', 'f4e4c4', 'fffaea', (.1, .75), 9, tint='e8cfa8', dab=.22); den = paint('denim', '26406e', '4a7cae', '9cc8d8', (-.45, .6), 8, tint='5a6cae', dab=.24)
    skin = paint('skin', 'd07a5a', 'f8b890', 'ffe2c4', (-.6, 1.0), 6, dab=.13, tint='fba084', ao=.32, grad=.12); hair = paint('hair', '4a1c22', '9a4228', 'e8883e', (.4, 1.05), 10, stretch=.18, dab=.32, tint='c0602e'); ink = flat('ink', '2a1c28'); white = flat('white', 'ffffff'); blush = paint('blush', 'f07a62', 'f88a70', 'fc9c80', dab=.12, ao=0, edge=0); lip = flat('lip', '9a3440')
    wood = paint('rodw', '4a2a26', '9a6238', 'dca260', (0, 1.4), 12, stretch=.15); fur = paint('fur', '3a3444', '6a5e6e', 'a89aa0', (0, .45), 12, dab=.28, tint='7a6a86'); furw = paint('furw', 'c8b8b0', 'fff4e8', 'ffffff', (0, .45), 12, dab=.15); eyeg = flat('eyeg', 'c8e05a')
    # seated on the dock's end, legs dangling
    lathe([(.02, .0), (.2, .0), (.235, .06), (.222, .2), (.2, .36), (.165, .47), (.09, .53), (.02, .54)], 20, 'jumper', knit, 14, .84); lathe([(.21, -.01), (.246, .03), (.24, .16), (.226, .24), (.2, .245)], 20, 'dungarees', den, 9, .87); slab([(-.105, .2), (.105, .2), (.09, .4), (-.09, .4)], .02, 'bib', den, T((0, -.182, .0)) @ RX(-.08), False, .01); slab([(-.05, .27), (.05, .27), (.045, .34), (-.045, .34)], .012, 'bibpocket', den, T((0, -.203, .0)) @ RX(-.08), False, .005)
    lathe([(.1, .47), (.135, .48), (.138, .52), (.11, .55), (.08, .54)], 18, 'neck', knit, 7, .95)
    for s in (-1, 1):
        tube([(s * .085, -.19, .37), (s * .12, -.13, .47), (s * .12, .05, .5), (s * .08, .16, .36)], [.022, .024, .022], 6, 'strap', den, 9); ball((s * .085, -.212, .375), .02, 'button', straw, 2)
        kx = .13 * s; tube([(s * .1, -.02, .075), (kx, -.24, .1), (kx, -.4, .07)], [.105, .098, .088], 14, 'thigh', den, 8); swing = .05 if s > 0 else -.07; tube([(kx, -.385, .1), (kx, -.43, -.02), (kx + s * .01, -.42 + swing * .4, -.2)], [.09, .092, .082], 14, 'shin', den, 7); tube([(kx + s * .01, -.42 + swing * .4, -.17), (kx + s * .01, -.42 + swing * .4, -.215)], [.095, .097], 14, 'turnup', knit, 2)
        tube([(kx + s * .01, -.42 + swing * .4, -.2), (kx + s * .012, -.42 + swing, -.37)], [.055, .043], 12, 'calf', skin, 4); ball((kx + s * .02, -.475 + swing, -.405), (.052, .1, .04), 'foot', skin, 3, (.25, 0, s * .15))
        for t in range(4): ball((kx + s * .02 + (t - 1.5) * .024 * s, -.565 + swing + abs(t - 1) * .006, -.39), (.016 if t else .02, .02, .017), 'toe', skin, 1)
    k = len(parts)
    ball((0, 0, .77), (.232, .222, .222), 'head', skin, 4); f = lambda x, z, o=0: (x, -.222 * math.sqrt(max(.02, 1 - (x / .232) ** 2 - ((z - .77) / .222) ** 2)) - o, z)
    for s in (-1, 1):
        ball((s * .226, .015, .755), (.026, .04, .05), 'ear', skin, 2); ball(f(s * .088, .785), (.024, .012, .037), 'eye', ink, 3, (0, 0, s * .4)); ball(f(s * .088 + .009, .799, .009), (.008, .005, .01), 'glint', white, 1); tube([f(s * .058, .826, .002), f(s * .092, .834, .003), f(s * .122, .82, .002)], [.004, .007, .004], 6, 'lid', hair, 5); ball(f(s * .135, .72), (.038, .009, .025), 'blush', blush, 2, (0, 0, s * .65))
        for a, b in ((.115, .738), (.14, .745), (.128, .757)): ball(f(s * a, b, .002), .0045, 'freckle', lip, 1)
        # loose plaits over the shoulders
        P = curve([(s * .2, .02, .73), (s * .245, -.04, .6), (s * .2, -.15, .47), (s * .17, -.2, .3)], 8)
        for i, p in enumerate(P): ball(p + Vector(((i % 2 - .5) * .02, 0, 0)), (.05 - i * .002, .046 - i * .002, .042), 'plait', hair, 2, (0, (i % 2 - .5) * 1.1, 0))
        ball(P[-1] + Vector((0, 0, -.045)), (.036, .034, .02), 'tie', red, 2); ball(P[-1] + Vector((0, 0, -.095)), (.034, .032, .05), 'brush', hair, 2)
    ball(f(0, .752, -.004), (.02, .02, .016), 'nose', skin, 2); tube([f(-.042, .699, .001), f(-.015, .687, .002), f(.02, .687, .002), f(.05, .704, .001)], [.003, .007, .007, .003], 6, 'smile', lip, 7)
    ball((0, .045, .795), (.244, .222, .222), 'hair', hair, 4, lump=.05, freq=4)
    for x, z, w, a in ((-.165, .865, .07, .95), (-.09, .9, .085, .6), (.0, .915, .085, .15), (.09, .9, .085, -.5), (.165, .862, .07, -.95)): ball(f(x, z, -.028), (w, .045, .045), 'fringe', hair, 3, (0, a, 0))
    def wave(v): r = math.hypot(v.x, v.y); q = max(0, (r - .23) / .25); a = math.atan2(v.y, v.x); return Vector((v.x, v.y, v.z + q * q * (.05 * math.sin(a * 2 + .8) + .025 * math.sin(a * 5) - .035)))
    H = T((0, .075, .915)) @ RX(-.34) @ RY(-.1); lathe([(.19, .0), (.34, -.005), (.46, -.02), (.485, -.012), (.475, .006), (.34, .025), (.24, .04), (.2, .035)], 40, 'brim', straw, 18, 1, H, wave); lathe([(.242, .015), (.236, .09), (.205, .165), (.12, .2), (.002, .205)], 26, 'crown', straw, 12, 1, H); lathe([(.23, .025), (.25, .03), (.248, .08), (.22, .085)], 26, 'band', red, 6, 1, H)
    for a, l in ((-.5, .2), (.0, .26)): slab([(0, 0), (.035, -.01), (.05, -l), (.02, -l + .03), (-.015, -l)], .006, 'tail', red, H @ T((.1 + a * .06, .255, .03)) @ RX(.9) @ RY(a))
    pose(k, T((0, 0, .55)) @ RZ(-.12) @ RY(.1) @ RX(-.02) @ T((0, 0, -.55)))
    # arms resting on the lap, rod out over the water
    for s, el, hand in ((-1, (-.3, -.08, .25), (-.12, -.33, .24)), (1, (.3, -.1, .24), (.05, -.4, .25))):
        w = Vector(hand); e = Vector(el); d = (w - e).normalized(); tube([(s * .17, .0, .44), tuple(e), tuple(w - d * .07)], [.075, .07, .066], 14, 'sleeve', knit, 9); tube([tuple(w - d * .1), tuple(w - d * .055)], [.077, .078], 14, 'cuff', knit, 2); ball(hand, (.052, .055, .05), 'hand', skin, 3)
    tube([(-.3, -.22, .16), (-.12, -.34, .24), (.05, -.42, .3)], [.018, .022, .018], 9, 'grip', wood, 5); R = [(.05, -.42, .3), (.5, -.62, .52), (1.0, -.8, .72), (1.4, -.93, .8)]; tube(R, [.014, .011, .008, .005], 7, 'rod', wood, 12); tube([R[-1], (1.41, -.94, .1), (1.42, -.95, -.86)], [.0035, .0035], 4, 'line', furw, 5); ball((1.42, -.95, -.88), (.045, .045, .05), 'float', red, 2); ball((1.42, -.95, -.9), (.0465, .0465, .036), 'floatlow', furw, 2)
    # the cat, waiting for its cut
    C = T((-.47, -.02, 0)) @ RZ(.35); k = len(parts)
    lathe([(.02, 0), (.105, .0), (.125, .06), (.105, .17), (.075, .27), (.02, .31)], 16, 'cat', fur, 11, 1.1); ball((0, -.085, .15), (.06, .05, .1), 'chest', furw, 2); ball((0, -.045, .34), (.098, .088, .082), 'cathead', fur, 3); ball((0, -.115, .318), (.045, .03, .03), 'muzzle', furw, 2); ball((0, -.146, .33), (.011, .008, .008), 'catnose', blush, 1)
    for s in (-1, 1):
        slab([(-.038, 0), (.038, 0), (s * .012, .085)], .014, 'catear', fur, T((s * .058, -.035, .395)) @ RY(s * .3), False, .004); ball((s * .04, -.122, .355), (.018, .01, .02), 'cateye', eyeg, 2); ball((s * .04, -.131, .355), (.006, .005, .016), 'slit', ink, 1); ball((s * .05, -.11, .02), (.033, .05, .024), 'paw', furw, 2)
        for z in (.31, .322): tube([(s * .035, -.13, z), (s * .12, -.125, z + (z - .316) * 1.5)], [.0022, .001], 4, 'whisker', furw, 2)
    tube([(.06, .08, .03), (.17, .06, .03), (.2, -.06, .04), (.15, -.13, .07)], [.034, .034, .03, .018], 9, 'cattail', fur, 10); pose(k, C)
    pose(0, T((0, -1.36, .03)))
def b_land():
    r = random.Random(21); rock = paint('rock', '4a4260', '94808a', 'f0c8a0', (-1.15, .1), 2.6, .5, grad=.26, dab=.26, tint='7f8cae', edge=.35, dist=.45); grass = paint('grass', '2a6a58', '7ab444', 'eaea6a', (-.3, .3), 5, 1, grad=.2, dab=.3, tint='52a05c', dist=.3); bark = paint('bark', '3a2236', '8a5444', 'e0a468', (0, 2.0), 6, .16, dab=.34, tint='6a4a66')
    leaf = paint('leaf', '3f8f62', '8ccb4c', 'fff27a', (1.5, 2.95), 4.5, .8, grad=.34, dab=.36, tint='4fae7a', dist=.2, ao=.25, edge=0, up=.25); core = paint('core', '2a6a58', '3f8a56', '5fa85a', (1.3, 3), 5); blade = paint('blade', '2f7a50', '8cc244', 'f8f486', (0, .26), 7, .3, dab=.28, edge=0); wood = paint('plank', '4e2c36', 'a86a44', 'f4bc78', (-1, .1), 7, .3, dab=.28, tint='8a6070', edge=.45)
    pet = [paint('petal%d' % i, *c, (.0, .3), 14, edge=0) for i, c in enumerate((('d05a80', 'fa94a4', 'ffe0d8'), ('d89038', 'ffd860', 'fff6c0'), ('6a6ac8', 'a0a4f0', 'e4e4ff')))]; tin = paint('tin', '4a5a70', '8aa4ac', 'dceade', (0, .25), 9)
    for ring, n, R0, z, s in ((0, 12, 1.16, -.62, .52), (1, 10, 1.5, -1.0, .4)):
        for i in range(n): a = i / n * math.tau + r.uniform(-.12, .12) + ring * .3; q = r.uniform(.92, 1.08) * R0; boulder((math.cos(a) * q, math.sin(a) * q * .8 + .35, z + r.uniform(-.06, .06)), tuple(r.uniform(.85, 1.2) * s for _ in range(3)), 'rock', rock, r, 18, .05)
    boulder((1.0, .95, .12), (.4, .34, .36), 'rock', rock, r, 16, .04); boulder((.66, 1.15, .02), (.26, .24, .24), 'rock', rock, r, 14, .03)
    def turf(v): a = math.atan2(v.y, v.x); R = math.hypot(v.x, v.y); k = 1 + .1 * math.sin(a * 3 + 1) + .06 * math.sin(a * 7); q = max(0, (R - 1.05) / .3); return Vector((v.x * k, v.y * k * .82 + .35, v.z - q * .26 * (.5 + .5 * math.sin(a * 9 + 2 * math.sin(a * 4))) + .05 * noise.noise(Vector((v.x * 1.5, v.y * 1.5, 0))) * max(0, 1 - q)))
    lathe([(.95, -.34), (1.3, -.26), (1.4, -.16), (1.33, -.05), (1.12, -.005), (.6, .02), (.002, .03)], 60, 'turf', grass, 16, 1, None, turf)
    tube([(-.72, .75, -.1), (-.78, .78, .4), (-.58, .74, .95), (-.7, .66, 1.45), (-.5, .6, 1.95)], [.23, .15, .125, .11, .06], 12, 'trunk', bark, 14)
    for a in (.3, 1.9, 3.4, 5.0): c, q = math.cos(a), math.sin(a); tube([(-.72 + c * .1, .75 + q * .1, .18), (-.72 + c * .28, .75 + q * .28, .04), (-.72 + c * .46, .75 + q * .46, -.05)], [.1, .065, .02], 8, 'root', bark, 6)
    tube([(-.62, .72, 1.1), (-.98, .62, 1.4), (-1.25, .52, 1.62)], [.075, .052, .03], 8, 'bough', bark, 6); tube([(-.64, .7, 1.3), (-.25, .52, 1.55), (.12, .36, 1.68)], [.07, .05, .028], 8, 'bough', bark, 6)
    for c, s in (((-.45, .58, 2.3), (.66, .6, .46)), ((-1.2, .5, 1.9), (.5, .46, .34)), ((.18, .34, 1.88), (.54, .48, .34)), ((-.72, .66, 2.72), (.46, .42, .32)), ((-.5, .12, 1.98), (.46, .38, .3)), ((-.35, 1.0, 2.1), (.5, .42, .36))): ball(c, tuple(x * .8 for x in s), 'core', core, 2, lump=.2); leaves(c, s, 330, .17, 'leaf', leaf, r)
    def tuft(x, y, n, h):
        for _ in range(n): a = r.uniform(0, math.tau); l = r.uniform(.6, 1.2) * h; b = Vector((x + r.gauss(0, .04), y + r.gauss(0, .04), .0)); d = Vector((math.cos(a), math.sin(a), 0)) * l * r.uniform(.2, .55); tube([b, b + d * .35 + Vector((0, 0, l * .65)), b + d + Vector((0, 0, l))], [.02, .016, .002], 4, 'blade', blade, 4)
    for x, y in ((.62, -.35), (-.62, -.38), (1.05, .15), (-1.12, .3), (.35, 1.0), (.85, .5), (-.35, .2), (.72, -.1), (-.95, -.1), (-1.0, .9), (.1, .5), (-.75, .1)): tuft(x, y, 11, r.uniform(.15, .26))
    for i in range(16):
        x, y = r.choice([(.75, -.15), (-.85, .05), (.95, .4), (-.55, -.3), (.3, .75)]); x += r.gauss(0, .12); y += r.gauss(0, .1); h = r.uniform(.14, .27); m = pet[i % 3]; tube([(x, y, 0), (x + .015, y, h * .6), (x, y - .01, h)], [.008, .007], 4, 'stem', blade, 3)
        for j in range(5): a = j / 5 * math.tau; ball((x + math.cos(a) * .028, y - .01 + math.sin(a) * .028, h + .01), (.025, .025, .012), 'petal', m, 1)
        ball((x, y - .01, h + .02), .015, 'heart', pet[1 if i % 3 != 1 else 0], 1)
    for i in range(10): y = -.42 - i * .108; box((r.uniform(-.02, .02), y, .0), (1.32 + r.uniform(-.08, .08), .096, .045), 'plank', wood, .012, (r.uniform(-.03, .03), r.uniform(-.015, .015), r.uniform(-.03, .03)))
    for s in (-1, 1): box((s * .48, -.95, -.05), (.08, 1.15, .07), 'beam', wood, .012); [tube([(s * .6 + r.uniform(-.02, .02), y, -1.35), (s * .6, y, .16 + r.uniform(0, .12))], [.062, .055], 9, 'post', wood, 5, False) for y in (-.55, -1.36)]
    lathe([(.08, .02), (.095, .03), (.125, .22), (.133, .23), (.12, .232), (.085, .06), (.002, .05)], 16, 'pail', tin, 11, 1, T((.4, -1.18, .0)))

# ================= C. LANTERN NIGHT: carved planes, dry-brushed edges =================
CK = dict(edge=.55, dab=.12)
def c_me():
    navy = paint('oilskin', '4a1830', 'b23c3c', 'f08a5c', (.1, 1.0), 6, tint='8a2c50', **CK); must = paint('must', '8a5a40', 'dcae74', 'ffe4b0', (.95, 1.5), 7, tint='d0906a', **CK); beard = paint('beard', '8a86a0', 'd8d4dc', 'fffaf0', (.45, 1.05), 9, stretch=.2, edge=.5, dab=.2); skin = paint('skin', '9a4a3c', 'dc8a64', 'ffc49a', (.8, 1.15), 7, edge=.35, dab=.1, ao=.4); boot = paint('boot', '2a1c26', '5a3a36', 'a07050', (0, .25), 8, **CK); ink = flat('ink', '1a1420'); brass = paint('brass', '6a3c1c', 'c08a38', 'ffe08a', (.8, 1.4), 9, **CK); wood = paint('woodc', '3a2228', '7a4c36', 'c08a58', (0, 1.8), 9, stretch=.2, **CK); glow = flat('glow', 'fff0b0'); red = paint('redc', '6a1c2c', 'b83a3a', 'f07858', (.3, 1), 8, **CK); white = flat('white', 'fffdf0'); fishc = paint('fishc', '24506a', '4a94a4', 'c0e8d8', (.2, 1.3), 10, edge=.3, dab=.2); fin = paint('finc', '7a2c38', 'd0603e', 'ffb060', (.2, 1.3), 10, edge=.3)
    N = dict(smooth=False)
    lathe([(.02, .17), (.3, .16), (.4, .2), (.395, .34), (.36, .56), (.27, .8), (.18, .9), (.02, .92)], 11, 'coat', navy, 7, .88, **N); slab([(-.03, .2), (.03, .2), (.026, .62), (-.026, .62)], .02, 'placket', navy, T((0, -.345, 0)) @ RX(-.12), False, .008)
    for z, y in ((.55, -.335), (.41, -.36), (.27, -.375)): box((.0, y, z), (.05, .025, .05), 'toggle', brass, .008, (-.1, .78, 0))
    for s in (-1, 1): box((s * .2, -.312, .3), (.16, .04, .12), 'pocket', navy, .014, (-.1, 0, s * .5)); box((s * .2, -.33, .365), (.18, .04, .045), 'flap', navy, .012, (-.1, 0, s * .5))
    ball((0, -.02, .98), (.22, .21, .2), 'head', skin, 2, **N); ball((0, -.265, .985), (.062, .07, .055), 'nose', skin, 2, (.25, 0, 0), **N)
    for s in (-1, 1):
        ball((s * .082, -.205, 1.03), (.022, .014, .026), 'eye', ink, 2); ball((s * .082 + .007, -.219, 1.038), .006, 'glint', white, 1); box((s * .09, -.222, 1.082), (.115, .045, .036), 'brow', beard, .012, (0, s * -.22, s * .3)); ball((s * .21, .0, .98), (.035, .045, .06), 'ear', skin, 1, **N)
        slab([(0, .02), (s * .09, .035), (s * .19, -.02), (s * .235, -.075), (s * .13, -.055), (s * .03, -.035)][::s], .035, 'tache', beard, T((0, -.265, .945)) @ RZ(s * -.12), False, .012)
    # beard: overlapping carved locks
    for row, (n, w, z, l, y, d) in enumerate(((7, .2, .62, .34, -.335, .05), (6, .235, .7, .28, -.3, .05), (8, .235, .8, .2, -.235, .05))):
        for i in range(n): u = (i + .5) / n * 2 - 1; x = u * w; ll = l * (1 - .45 * abs(u) ** 1.6); slab([(-.05, .13), (.05, .13), (.055, .0), (.015, -ll * .72), (-.02, -ll * .6), (-.055, .0)], d * .7, 'lock', beard, T((x, y + abs(u) * .12, z + .06 * abs(u) + (.09 if row == 2 else 0))) @ RZ(u * .75) @ RX(-.16) @ RY(-u * .3), False, .014)
    def sag(v): a = math.atan2(v.y, v.x); q = max(0, (math.hypot(v.x, v.y) - .23) / .2); return Vector((v.x, v.y * (1.25 if v.y > 0 else 1), v.z - q * (.15 if v.y > 0 else .0) * abs(math.sin(a)) - q * .05 * abs(math.cos(a)) + q * .04 * (v.y < 0)))
    H = T((0, .0, 1.12)) @ RX(.03) @ RY(.05); lathe([(.19, 0), (.4, -.02), (.41, .005), (.25, .045)], 13, 'brim', must, 4, 1, H, sag, False); lathe([(.255, .02), (.25, .13), (.2, .235), (.1, .29), (.004, .3)], 11, 'crown', must, 5, 1, H, None, False); lathe([(.245, .03), (.268, .035), (.264, .08), (.24, .085)], 11, 'band', navy, 3, 1, H, None, False)
    for s in (-1, 1): x = s * .16; tube([(x, 0, .24), (x, 0, .1)], [.085, .08], 7, 'leg', ink, 1, False); lathe([(.02, 0), (.115, .0), (.115, .1), (.13, .2), (.1, .205)], 8, 'shaft', boot, 4, 1, T((x, .02, 0)), None, False); box((x + s * .012, -.075, .065), (.2, .28, .13), 'toe', boot, .035, (0, 0, s * .2)); box((x + s * .012, -.07, .01), (.215, .3, .03), 'sole', ink, .008, (0, 0, s * .2))
    # lantern held high
    tube([(.2, -.04, .74), (.5, -.12, .74), (.655, -.27, .97)], [.12, .1, .1], 8, 'arm', navy, 4, False); tube([(.625, -.24, .925), (.66, -.275, .98)], [.115, .117], 8, 'cuff', must, 1, False); ball((.69, -.31, 1.04), (.075, .075, .075), 'fist', skin, 2, **N)
    L = T((.7, -.38, .8)); tube([tuple(L @ Vector((math.cos(a) * .085, 0, .1 + math.sin(a) * .13))) for a in [i / 6 * math.pi for i in range(7)]], [.008, .008], 5, 'bail', brass, 6, False)
    lathe([(.02, .06), (.1, .06), (.05, .125), (.03, .13)], 6, 'cap', brass, 3, 1, L, None, False); lathe([(.02, -.16), (.095, -.16), (.095, -.13), (.02, -.125)], 6, 'base', brass, 3, 1, L, None, False); lathe([(.02, -.125), (.062, -.12), (.07, -.03), (.055, .06), (.02, .06)], 6, 'glass', glow, 4, 1, L, None, False)
    for i in range(6): a = i / 6 * math.tau; tube([tuple(L @ Vector((math.cos(a) * .085, math.sin(a) * .085, -.135))), tuple(L @ Vector((math.cos(a) * .085, math.sin(a) * .085, .07)))], [.007, .007], 4, 'cage', brass, 1, False)
    # rod over the other shoulder with the night's catch hanging from it
    tube([(-.26, -.02, .74), (-.44, -.12, .56), (-.33, -.34, .56)], [.12, .1, .095], 8, 'arm', navy, 5, False); tube([(-.36, -.31, .56), (-.315, -.36, .565)], [.112, .114], 8, 'cuff', must, 1, False); ball((-.28, -.395, .585), (.072, .072, .072), 'fist', skin, 2, **N)
    A, B = Vector((-.2, -.62, .36)), Vector((-.86, .3, 2.05)); tube([tuple(A), tuple(A.lerp(B, .5)), tuple(B)], [.024, .018, .009], 6, 'rod', wood, 6, False); lathe([(.02, -.035), (.06, -.03), (.06, .03), (.02, .035)], 7, 'reel', brass, 3, 1, T(A.lerp(B, .05) + Vector((-.03, 0, -.05))) @ RY(1.57), None, False)
    for t, s in ((.74, 1.15), (.9, .85)): p = A.lerp(B, t); tube([tuple(p), tuple(p - Vector((0, 0, .1)))], [.006, .006], 4, 'string', white, 1); fish(T(p - Vector((0, 0, .1 + .3 * s))) @ RZ(.4 + s), fishc, fin, white, ink, s)
    pose(0, T((-.22, -.5, .1)) @ RZ(-.1))
def c_land():
    r = random.Random(9); rock = paint('rock', '262844', '565a80', 'b0a4c0', (-1.2, .6), 2, grad=.24, tint='3f5a80', ao=.6, dist=.45, up=.22, **CK); snow = paint('moss', '1c4a50', '3a8068', 'a8d884', (-.2, .2), 4, 1, tint='2f6a78', up=.25, **CK); pine = paint('pine', '10303e', '1f5f5c', '7ab878', (.3, 3.2), 5, .6, tint='1f4a6a', ao=.7, dist=.35, edge=.5, dab=.2, grad=.2); bark = paint('bark', '2a1a28', '5a3a40', '9a6a58', (0, 1), 6, .2, **CK)
    wood = paint('plank', '2c1e30', '6a4644', 'c89470', (-.8, 1.4), 6, .25, tint='4a4060', **CK); roof = paint('roof', '2a2450', '4a5a92', 'a0a8e0', (1, 1.8), 6, tint='6a4a92', **CK); glow = flat('glow', 'ffd890'); iron = paint('iron', '1a1a2a', '3a3e54', '8088a0', (0, 1), 8, **CK); blade = paint('blade', '1f5a54', '4a9a6a', 'c0e890', (0, .25), 7, edge=0)
    for ring, n, R0, z, s in ((0, 11, 1.3, -.62, .58), (1, 9, 1.68, -1.05, .42)):
        for i in range(n): a = i / n * math.tau + r.uniform(-.12, .12) + ring * .3; q = r.uniform(.92, 1.08) * R0; boulder((math.cos(a) * q, math.sin(a) * q * .82 + .1, z + r.uniform(-.05, .05)), tuple(r.uniform(.85, 1.2) * s for _ in range(3)), 'rock', rock, r, 15, .045)
    def top(v): a = math.atan2(v.y, v.x); R = math.hypot(v.x, v.y); k = 1 + .1 * math.sin(a * 3 + 2) + .07 * math.sin(a * 8); q = max(0, (R - 1.1) / .3); return Vector((v.x * k, v.y * k * .84 + .1, v.z - q * .2 * (.5 + .5 * math.sin(a * 7)) + .07 * noise.noise(Vector((v.x * 1.7, v.y * 1.7, 0))) * max(0, 1 - q)))
    lathe([(1.0, -.36), (1.42, -.26), (1.5, -.12), (1.25, .0), (.7, .035), (.002, .05)], 22, 'top', snow, 6, 1, None, top, False)
    def tree(x, y, h, tiers, w, rot):
        tube([(x, y, -.1), (x, y, h * .55)], [.09 * h / 2, .05 * h / 2], 7, 'trunk', bark, 2, False)
        for i in range(tiers): # skirts of split shingles
            u = i / tiers; z = h * (.2 + .72 * u); R = w * (1 - u) ** .85 + .06; n = 11
            for layer in range(2):
                bm = bmesh.new(); tipv = bm.verts.new((0, 0, h * .3 * (1 - .3 * u))); ring = [bm.verts.new((math.cos(a) * q, math.sin(a) * q, zz)) for j in range(n * 2) for a in [j / n * math.pi + rot + i * .9 + layer * .3] for q, zz in [((R, -.13 * h / 2 + r.uniform(-.03, .03)) if j % 2 == 0 else (R * .62, .0))]]; low = bm.verts.new((0, 0, .06))
                for j in range(n * 2): bm.faces.new((ring[j], ring[(j + 1) % (n * 2)], tipv)); bm.faces.new((ring[(j + 1) % (n * 2)], ring[j], low))
                from_bm(bm, 'skirt', pine, False, T((x, y, z - layer * .07)) @ RX(r.uniform(-.04, .04)) @ RY(r.uniform(-.04, .04)) @ Matrix.Scale(1 - layer * .1, 4))
    tree(-1.05, .75, 3.0, 6, .74, .2); tree(-1.45, .0, 1.9, 5, .5, 1); tree(1.36, -.02, 1.7, 5, .44, 2)
    # hut with a lit window
    M = T((.5, .42, -.04)) @ RZ(-.3) @ Matrix.Scale(.92, 4); k = len(parts)
    for s in (-1, 1): [box((s * .46, -.36 + i * .145, .42), (.05, .138, .84), 'board', wood, .012, (0, 0, r.uniform(-.02, .02))) for i in range(6)]
    for i in range(7): x = -.42 + i * .14; h = 1.18 - abs(x) * .75; (box((x, -.44, h / 2), (.132, .05, h), 'board', wood, .012, (0, r.uniform(-.012, .012), 0)) if abs(x + .14) > .08 or i == 9 else box((x, -.44, h / 2), (.132, .05, h), 'board', wood, .012)); box((x, .44, h / 2), (.132, .05, h), 'board', wood, .012)
    box((-.2, -.47, .36), (.27, .04, .66), 'door', roof, .014); ball((-.1, -.5, .36), .02, 'knob', iron, 1); box((.2, -.475, .5), (.25, .03, .25), 'pane', glow, .004)
    for a in ((.2, .64, .33, .05), (.2, .36, .33, .05)): box((a[0], -.49, a[1]), (a[2], .05, a[3]), 'frame', wood, .008)
    for x in (.075, .2, .325): box((x, -.492, .5), (.03 if x == .2 else .045, .045, .28), 'frame', wood, .006)
    for s in (-1, 1):
        for i in range(5): t = (i + .5) / 5; box((s * (.62 * t), 0, 1.24 - .52 * t + .03), (.18, 1.12 + r.uniform(-.05, .05), .04), 'shingle', roof, .012, (r.uniform(-.02, .02), s * .74, 0))
    box((0, 0, 1.28), (.1, 1.14, .06), 'ridge', wood, .012); tube([(-.26, .15, .95), (-.26, .15, 1.5)], [.06, .06], 7, 'flue', iron, 1, False); lathe([(.02, 0), (.11, .0), (.02, .08)], 7, 'cowl', iron, 2, 1, T((-.26, .15, 1.52)), None, False); pose(k, M)
    # barrel, rope post, tufts
    lathe([(.02, 0), (.13, .0), (.165, .17), (.13, .34), (.02, .34)], 9, 'barrel', wood, 4, 1, T((-.52, -.05, .02)), None, False); [lathe([(.13, z - .02), (.172 if z > .1 and z < .25 else .155, z - .02), (.172 if z > .1 and z < .25 else .155, z + .02), (.13, z + .02)], 9, 'hoop', iron, 3, 1, T((-.52, -.05, .02)), None, False) for z in (.08, .27)]
    for x, y in ((-.75, -.55), (.85, -.3), (-.2, -.8), (.75, -.65), (-1.0, -.35), (.95, .1)):
        for _ in range(6): a = r.uniform(0, math.tau); l = r.uniform(.1, .24); b = Vector((x, y, -.02)); d = Vector((math.cos(a), math.sin(a), 0)) * l * .5; tube([b, b + d * .4 + Vector((0, 0, l * .6)), b + d + Vector((0, 0, l))], [.026, .02, .002], 3, 'blade', blade, 2, False)
main(a_me=a_me, a_land=a_land, b_me=b_me, b_land=b_land, c_me=c_me, c_land=c_land)

# Misty Cove set: the game's cast, fish and four regions. sh art/bake.sh picks the pieces: F=cove.py V="cast fish quay maple frost tropic"
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
T, RZ, RX, RY, SC = Matrix.Translation, lambda a: Matrix.Rotation(a, 4, 'Z'), lambda a: Matrix.Rotation(a, 4, 'X'), lambda a: Matrix.Rotation(a, 4, 'Y'), lambda k: Matrix.Scale(k, 4)
flat = lambda n, c: paint(n, c, c, c, dab=0, ao=0, edge=0, grad=0, up=0)
def mixh(a, b, k): return ''.join('%02x' % round(int(a[i:i + 2], 16) * (1 - k) + int(b[i:i + 2], 16) * k) for i in (0, 2, 4))
def matte(n, c, z=(0, 1.3), k=5, grad=.18, **o): # one colour, cool-dark below and warm-pale above
    return paint(n, mixh(c, '3a1c50', .3), c, mixh(c, 'fff2c0', .4), z, k, **{**dict(grad=grad, dab=.07, edge=.1, ao=.35), **o})

# ================= CAST: each built at the origin facing -Y, then stepped 3 apart along Y =================
def body(coat, trim, w=1.):
    lathe([(.02, .17), (.26 * w, .165), (.345 * w, .19), (.345 * w, .27), (.325 * w, .45), (.29 * w, .62), (.25, .76), (.17, .84), (.02, .87)], 26, 'coat', coat, 22, .94); lathe([(.335 * w, .185), (.36 * w, .195), (.36 * w, .24), (.34 * w, .25)], 26, 'hem', trim, 5, .94)
def hooded(coat, trim, tip=0.):
    def flop(v): k = max(0, v.z - 1.1) * tip; return Vector((v.x + k * .25, v.y + k * k * 2.4, v.z + k * .22))
    lathe([(.02, .17), (.26, .165), (.345, .19), (.345, .27), (.32, .45), (.292, .62), (.285, .72), (.31, .86), (.318, .99), (.275, 1.13), (.17, 1.25), (.075, 1.29 + tip * .05), (.004, 1.3 + tip * .1)], 26, 'coat', coat, 26, .94, None, flop); lathe([(.335, .185), (.36, .195), (.36, .24), (.34, .25)], 26, 'hem', trim, 5, .94)
def face(m, skin, hair, c=(0, 0, 1.), R=(.262, .25, .25), brow=(.0, .0), mood='open', ears=True):
    cx, cy, cz = c; f = lambda x, z, o=0: (x, cy - R[1] * math.sqrt(max(.02, 1 - (x / R[0]) ** 2 - (z / R[2]) ** 2)) - o, cz + z); ball(c, R, 'head', skin, 4)
    for s in (-1, 1):
        ball(f(s * .094, .025), (.03, .013, .05), 'eye', m['ink'], 3, (0, 0, s * .4)); ball(f(s * .094 + .011, .046, .01), (.01, .006, .013), 'glint', m['white'], 2); ball(f(s * .155, -.05), (.034, .01, .021), 'cheek', m['pink'], 2, (0, 0, s * .7))
        tube([f(s * .05, .1 + brow[0], .004), f(s * .094, .108 + sum(brow) / 2, .006), f(s * .135, .092 + brow[1], .004)], [.008, .013, .007], 7, 'brow', hair, 6)
        if ears: ball((cx + s * R[0], cy + .01, cz - .01), (.034, .045, .055), 'ear', skin, 2)
    ball(f(0, -.014, -.004), (.028, .032, .024), 'nose', skin, 3)
    if mood == 'open': ball(f(0, -.095), (.056, .013, .038), 'mouth', m['mouth'], 3); ball(f(0, -.114, .006), (.032, .008, .015), 'tongue', m['pink'], 2); ball(f(0, -.07, .006), (.037, .007, .008), 'teeth', m['white'], 2)
    if mood == 'smile': tube([f(-.062, -.078, .001), f(-.03, -.1, .003), f(.03, -.1, .003), f(.062, -.078, .001)], [.005, .009, .009, .005], 7, 'smile', m['mouth'], 9)
    return f
def arm(s, el, hand, coat, trim, glove, r=.086, skin=None):
    w, e = Vector(hand), Vector(el); d = (w - e).normalized(); a = (s * .225, 0, .69)
    if skin: tube([a, tuple(e), tuple(w)], [.062, .058, .05], 12, 'bare', skin, 9); q = Vector(a).lerp(e, .85); tube([a, tuple(q)], [r, r * 1.12], 12, 'sleeve', coat, 4)
    else: tube([a, tuple(e), tuple(w - d * .08)], [r * 1.08, r, r * 1.02], 12, 'arm', coat, 9); tube([tuple(w - d * .105), tuple(w - d * .06)], [r * 1.15, r * 1.17], 12, 'cuff', trim, 2)
    ball(hand, .07, 'mitt', glove, 3); ball(w + Vector((-s * .045, -.03, .035)), (.028, .028, .04), 'thumb', glove, 2)
def boots(m, col, sole, sh=.2):
    for s in (-1, 1):
        x = s * .155; tube([(x, .02, .3), (x, .02, .14)], [.085, .08], 10, 'leg', m['ink'], 2); lathe([(.02, 0), (.1, .004), (.102, .07), (.1, sh * .75), (.118, sh), (.1, sh + .012), (.07, sh)], 14, 'shaft', col, 10, 1, T((x, .02, 0))); ball((x + s * .01, -.055, .068), (.112, .17, .08), 'toe', col, 3, (0, 0, s * .2)); lathe([(.09, 0), (.116, .002), (.118, .026), (.09, .03)], 14, 'sole', sole, 4, 1.6, T((x + s * .008, -.045, -.012)) @ RZ(s * .2))
def lamp(M, metal, glass, post=None):
    lathe([(.02, -.13), (.1, -.13), (.1, -.1), (.07, -.09)], 12, 'base', metal, 5, 1, M); lathe([(.06, -.1), (.085, -.04), (.08, .04), (.05, .09)], 12, 'glass', glass, 7, 1, M); lathe([(.05, .08), (.1, .085), (.06, .13), (.02, .15), (.004, .16)], 12, 'cap', metal, 7, 1, M)
    tube([tuple(M @ Vector((math.cos(a) * .075, 0, .13 + math.sin(a) * .1))) for a in [i / 6 * math.pi for i in range(7)]], [.009, .009], 5, 'bail', metal, 8)
def n_cast():
    m = dict(ink=flat('ink', '241c30'), white=flat('white', 'ffffff'), pink=flat('pink', 'ff8a7a'), mouth=flat('mouth', '7a2436')); cream = matte('cream', 'fff2d8', grad=.1); gold = matte('gold', 'f2b838', edge=.3); wood = paint('wood', '6a3a2c', 'a8683e', 'd0935a', (0, 1.6), 10, stretch=.2, dab=.12); iron = matte('iron', '4a5068', edge=.3); red = matte('red', 'ea4a3c', (0, .6)); straw = matte('straw', 'f2c86a', (1, 1.5), 9, dab=.12)
    sk = lambda n, c: matte(n, c, (.7, 1.2), grad=.12); step = lambda i, k, turn=0.: pose(k, T((0, i * 3, 0)) @ RZ(turn))
    # 0 You: raincoat, rod on the shoulder, creel
    k = len(parts); yel = matte('yellow', 'ffc42e'); s1 = sk('s1', 'ffc79c'); h1 = matte('h1', '8a4632', (.9, 1.2)); C = (0, -.135, .93); R = (.228, .225, .215); hooded(yel, cream, 1.); f = face(m, s1, h1, C, R, ears=False)
    tube([(math.cos(a) * .232, -.262 + .075 * math.cos(a) ** 2 + .03 * math.sin(a), .935 + math.sin(a) * .222) for a in [i / 16 * math.tau for i in range(17)]], [.045, .045], 10, 'rim', yel, 40); [ball(f(x, .155, -.01), (.05, .035, .034), 'fringe', h1, 2, (0, r, 0)) for x, r in ((-.07, .5), (0, .1), (.065, -.35))]; [ball((0, y + .035, z), (.026, .014, .026), 'button', red, 2) for y, z in ((-.318, .62), (-.325, .5), (-.337, .38))]
    arm(-1, (-.43, -.03, .5), (-.42, -.2, .36), yel, cream, s1); arm(1, (.42, -.12, .5), (.33, -.34, .6), yel, cream, s1); boots(m, red, cream); tube([(.36, -.5, .42), (.33, -.34, .6), (.3, -.19, .77)], [.028, .032, .026], 9, 'grip', red, 5); tube([(.3, -.19, .77), (.2, .3, 1.35), (.12, .72, 1.75), (.08, .98, 1.86)], [.02, .015, .01, .006], 7, 'rod', wood, 12); lathe([(.02, -.035), (.058, -.03), (.058, .03), (.02, .035)], 12, 'reel', iron, 6, 1, T((.35, -.37, .5)) @ RY(1.57))
    lathe([(.02, 0), (.12, .01), (.15, .12), (.13, .22), (.02, .23)], 14, 'creel', straw, 10, .7, T((-.43, .02, .16))); tube([(-.46, .04, .36), (-.2, -.24, .72), (.12, -.29, .82), (.28, -.05, .85)], [.018, .018], 6, 'strap', wood, 12); step(0, k)
    # 1 Marlow: shopkeeper, captain's cap, flipping a coin
    k = len(parts); coat = matte('peacoat', '3f78a0'); s2 = sk('s2', 'd89a70'); wh = matte('beard', 'f4eee4', (.65, 1.1), 7, dab=.1); navy = matte('navy', '2c3a68', (0, 1.5)); body(coat, navy, 1.1); face(m, s2, wh, brow=(-.004, .01), mood='')
    ball((0, .04, .985), (.276, .245, .235), 'hair', wh, 3); ball((0, -.085, .845), (.245, .2, .185), 'beard', wh, 4, lump=.16, freq=3); [ball((s * .075, -.262, .925), (.095, .05, .042), 'tache', wh, 3, (0, s * .4, s * -.25)) for s in (-1, 1)]; ball((0, -.27, .885), (.035, .02, .016), 'mouth', m['mouth'], 2)
    H = T((0, .01, 1.13)) @ RX(-.06) @ RY(.07); lathe([(.2, 0), (.268, .02), (.27, .07), (.32, .13), (.325, .17), (.2, .215), (.002, .22)], 26, 'cap', cream, 16, 1, H); lathe([(.255, -.005), (.28, 0), (.282, .065), (.26, .07)], 26, 'band', navy, 6, 1, H); ball(H @ Vector((0, -.26, .0)), (.19, .13, .022), 'peak', navy, 3, (.22, 0, 0)); ball(H @ Vector((0, -.285, .05)), (.035, .014, .035), 'badge', gold, 2)
    [ball((s * .1, -.29 - (.7 - z) * .15, z), (.026, .016, .026), 'button', gold, 2) for s in (-1, 1) for z in (.6, .47, .34)]; arm(-1, (-.52, .0, .52), (-.34, -.2, .42), coat, navy, s2); arm(1, (.48, -.14, .56), (.46, -.4, .74), coat, navy, s2); [lathe([(.02, -.014), (.07, -.014), (.07, .014), (.02, .014)], 16, 'coin', gold, 6, 1, T(p) @ RX(a) @ RY(b)) for p, a, b in (((.46, -.42, 1.0), 1.1, .3), ((.47, -.42, .82), .1, .1))]; boots(m, matte('bootm', '5a3a36', (0, .3)), navy); step(1, k)
    # 2 Ines: hungry, pan and fork ready
    k = len(parts); coat = matte('coral', 'f0644e'); s3 = sk('s3', 'f8ccaa'); br = matte('brown', '6e3c2c', (.8, 1.2)); body(coat, cream); f = face(m, s3, br, brow=(.02, .0), ears=False)
    ball((0, .045, .995), (.284, .255, .25), 'hair', br, 3); [ball((s * .24, .0, .885), (.075, .14, .17), 'bob', br, 3, (0, s * -.12, 0)) for s in (-1, 1)]; [ball(f(x, .15, -.012), (.062, .04, .042), 'fringe', br, 2, (0, r, 0)) for x, r in ((-.13, .7), (-.045, .3), (.045, -.2), (.13, -.7))]
    H = T((0, .02, 1.13)) @ RX(-.1); lathe([(.255, 0), (.298, .015), (.3, .075), (.265, .1)], 26, 'cuff', cream, 8, 1, H); lathe([(.28, .07), (.275, .15), (.2, .26), (.002, .3)], 26, 'beanie', navy, 12, 1, H); ball(H @ Vector((0, 0, .34)), .078, 'pom', cream, 3, lump=.3, freq=5); lathe([(.15, .74), (.235, .755), (.24, .81), (.15, .84)], 22, 'scarf', navy, 9, .95); slab([(-.05, 0), (.05, 0), (.06, -.24), (-.045, -.25)], .022, 'tail', navy, T((.1, -.275, .78)) @ RX(-.22) @ RY(-.12), True, .012)
    arm(-1, (-.46, -.08, .6), (-.47, -.24, .88), coat, cream, s3); tube([(-.47, -.25, .74), (-.47, -.25, 1.16)], [.014, .014], 7, 'fork', gold, 3); tube([(-.525, -.25, 1.3), (-.52, -.25, 1.18), (-.47, -.25, 1.15), (-.42, -.25, 1.18), (-.415, -.25, 1.3)], [.01, .014, .014, .01], 6, 'tine', gold, 14); tube([(-.47, -.25, 1.15), (-.47, -.25, 1.31)], [.014, .01], 6, 'tine', gold, 3)
    arm(1, (.44, -.12, .52), (.42, -.38, .6), coat, cream, s3); tube([(.38, -.3, .59), (.62, -.62, .66)], [.02, .022], 7, 'handle', wood, 3); lathe([(.002, .0), (.15, .0), (.185, .055), (.175, .058), (.14, .018), (.002, .016)], 20, 'pan', iron, 12, 1, T((.73, -.77, .66)) @ RX(.15)); boots(m, navy, cream); step(2, k)
    # 3 Bram: carp watcher, asking for quiet
    k = len(parts); coat = matte('olive', '7a9a42'); s4 = sk('s4', 'a06a48'); dk = matte('dark', '3a2620', (.7, 1.2)); rust = matte('rust', 'd85a34', (1, 1.6), 9, dab=.12); body(coat, matte('olive2', '4e6a34'), 1.12); f = face(m, s4, dk, brow=(.03, -.01), mood='')
    ball((0, .04, .985), (.275, .245, .235), 'hair', dk, 3); ball((0, -.07, .855), (.25, .2, .16), 'beard', dk, 4, lump=.14, freq=4); [ball((s * .06, -.258, .93), (.07, .04, .03), 'tache', dk, 2, (0, s * .3, s * -.25)) for s in (-1, 1)]; ball((0, -.27, .895), (.024, .014, .024), 'oh', m['mouth'], 2)
    def slouch(v): q = max(0, v.z - .12); return Vector((v.x + q * q * 1.5, v.y + q * q * .8, v.z - q * q * .5))
    H = T((0, .02, 1.12)) @ RX(-.08); lathe([(.255, 0), (.3, .015), (.302, .085), (.265, .11)], 26, 'cuff', rust, 8, 1, H); lathe([(.28, .08), (.27, .18), (.19, .32), (.1, .45), (.03, .54), (.002, .55)], 26, 'hat', rust, 16, 1, H, slouch)
    arm(1, (.45, -.26, .62), (.1, -.42, .8), coat, cream, s4); tube([(.085, -.42, .83), (.03, -.375, .97)], [.028, .022], 9, 'finger', s4, 3); arm(-1, (-.5, -.02, .5), (-.45, -.2, .34), coat, cream, s4)
    for s in (-1, 1): lathe([(.02, -.09), (.062, -.09), (.066, -.02), (.045, .03), (.05, .09), (.02, .09)], 12, 'glass', iron, 9, 1, T((s * .068, -.375, .5)) @ RX(.1)); tube([(s * .07, -.35, .58), (s * .15, -.27, .72), (s * .19, -.05, .83)], [.013, .013], 6, 'strap', wood, 8)
    ball((0, -.375, .5), (.04, .03, .035), 'bridge', iron, 2); boots(m, matte('bootb', '6a4a36', (0, .3)), cream); step(3, k)
    # 4 Yuki: parka, fur hood, one glove short
    k = len(parts); coat = matte('violet', '8a68d0'); s5 = sk('s5', 'fbd3b8'); bk = matte('black', '2c2840', (.9, 1.2)); fur = matte('fur', 'fffaf4', (0, 1.3), 7, grad=.05, dab=.12); hooded(coat, fur); f = face(m, s5, bk, C, R, brow=(.015, 0), ears=False)
    for i in range(22): a = i / 22 * math.tau; ball((math.cos(a) * .238, -.285 + .085 * math.cos(a) ** 2, .935 + math.sin(a) * .232), .062, 'ruff', fur, 2, lump=.35, freq=4, seed=i)
    for i in range(20): a = i / 20 * math.tau; ball((math.cos(a) * .35, math.sin(a) * .33, .21), .055, 'trim', fur, 2, lump=.35, freq=4, seed=i)
    [ball(f(x, .13, -.008), (.036, .03, .062), 'fringe', bk, 2) for x in (-.105, -.052, .0, .052, .105)]; tube([(0, -.3, .68), (0, -.345, .28)], [.012, .012], 6, 'zip', gold, 4); [slab([(-.07, 0), (.07, 0), (.06, -.13), (-.06, -.13)], .02, 'pocket', coat, T((s * .17, -.29, .46)) @ RZ(s * .5) @ RX(-.1), True, .014) for s in (-1, 1)]
    arm(1, (.46, -.06, .74), (.52, -.16, 1.04), coat, fur, s5); [tube([(.52 + x * .6, -.17, 1.07), (.52 + x, -.18, 1.16)], [.022, .019], 7, 'finger', s5, 2) for x in (-.045, 0, .045)]; arm(-1, (-.46, -.08, .56), (-.44, -.3, .66), coat, fur, red); boots(m, fur, matte('solev', '6a4aa8', (0, .1)), .22); step(4, k)
    # 5 Tavi: sun hat, short sleeves, lamp that went out
    k = len(parts); shirt = matte('teal', '2fb8a0'); s6 = sk('s6', '8a5638'); sk6 = matte('leg6', '8a5638', (0, .4)); cur = matte('curl', '3a2420', (.8, 1.2)); org = matte('orange', 'ff9a48', (0, 1.4))
    lathe([(.02, .33), (.27, .325), (.325, .35), (.32, .46), (.285, .62), (.25, .76), (.17, .84), (.02, .87)], 26, 'shirt', shirt, 18, .94); lathe([(.02, .22), (.2, .2), (.29, .24), (.3, .34), (.1, .4)], 24, 'shorts', org, 10, .92); [slab([(0, .02), (.034, .0), (0, -.02), (-.034, .0)], .008, 'print', cream, T((x, -.3 + abs(x) * .35, z)) @ RZ(x * 1.6) @ RX(-.1)) for x, z in ((-.16, .44), (.0, .5), (.15, .42), (-.09, .6), (.1, .62))]
    for s in (-1, 1): x = s * .13; tube([(x, 0, .3), (x, 0, .17)], [.115, .12], 12, 'leg', org, 3); tube([(x, 0, .2), (x, .01, .05)], [.062, .05], 10, 'shin', sk6, 3); ball((x + s * .01, -.05, .045), (.075, .13, .045), 'foot', sk6, 3, (0, 0, s * .2)); lathe([(.02, 0), (.085, 0), (.085, .022), (.02, .024)], 14, 'sandal', wood, 5, 1.65, T((x + s * .01, -.048, -.012)) @ RZ(s * .2)); tube([(x - .07, -.07, .05), (x + s * .01, -.08, .098), (x + .085, -.07, .05)], [.014, .016, .014], 6, 'thong', org, 8)
    f = face(m, s6, cur, brow=(.02, .005)); r = random.Random(3)
    for i in range(26): a = r.uniform(-.25, math.pi + .25); z = r.uniform(.88, 1.12); ball((math.cos(a) * .25, math.sin(a) * .23 + .01, z), r.uniform(.055, .08), 'curl', cur, 2)
    H = T((0, .03, 1.12)) @ RX(-.2) @ RY(.08); lathe([(.2, .01), (.3, .0), (.43, -.03), (.445, -.015), (.42, .005), (.3, .03), (.2, .04)], 30, 'brim', straw, 16, 1, H); lathe([(.25, .01), (.245, .09), (.2, .17), (.1, .2), (.002, .2)], 24, 'crown', straw, 12, 1, H); lathe([(.24, .02), (.262, .025), (.258, .075), (.23, .08)], 24, 'band', org, 6, 1, H)
    arm(-1, (-.44, .0, .5), (-.33, -.22, .42), shirt, shirt, s6, .1, s6); arm(1, (.44, -.12, .58), (.5, -.36, .76), shirt, shirt, s6, .1, s6); lamp(T((.5, -.38, .55)), iron, matte('dull', '8a98a0', edge=.3)); step(5, k)

# ================= FISH: heads to -X, stepped 3 apart along Y =================
FX = Matrix(((0, 0, 1, 0), (0, -1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
PROF = [(.004, 0), (.42, .05), (.8, .17), (1., .36), (.9, .56), (.55, .78), (.24, .94), (.18, 1.)]
class Fish:
    def __init__(o, L, H, W, body, prof=PROF, seg=24): o.W = W; o.L = L; o.H = H; P = [(r * H, (t - .45) * L) for r, t in prof]; o.c = curve([(r, 0, z) for r, z in P], 60); lathe(P, seg, 'body', body, 26, W, FX)
    def r(o, x): return min(o.c, key=lambda p: abs(p.z - x)).x
    def at(o, x, z, a, out=0.): h = o.r(x); return Vector((x, a * (o.W * math.sqrt(max(.0004, h * h - z * z)) + out), z))
    def eye(o, x, z, r, m, lid=None, look=-.25):
        for a in (-1, 1):
            c = o.at(x, z, a, -r * .25); ball(c, (r, r * .62, r), 'fw', m['white'], 3); ball(c + Vector((look * r, a * r * .46, 0)), (r * .55, r * .25, r * .62), 'fe', m['ink'], 2); ball(c + Vector((look * r - r * .15, a * r * .68, r * .22)), r * .14, 'fg', m['white'], 1)
            if lid: ball(c + Vector((0, 0, r * .42)), (r * 1.12, r * .8, r * .68), 'lid', lid, 3, (0, .2, 0))
    def spots(o, L, mat, th=.016):
        for x, z, r in L:
            for a in (-1, 1): h = o.r(x); ball(o.at(x, z, a, -th * .35), (r, th, r), 'spot', mat, 2, (a * math.atan2(z, max(.05, h)) * -.9 * o.W ** -.2, 0, 0))
    def band(o, x0, x1, mat, out=.009): xs = [x0 + (x1 - x0) * i / 4 for i in range(5)]; lathe([(o.r(x0) - .02, x0)] + [(o.r(x) + out, x) for x in xs] + [(o.r(x1) - .02, x1)], 24, 'band', mat, 9, o.W, FX)
    def fin(o, pts, mat, th=.013): slab(pts, th, 'fin', mat, None, False, th * .45)
    def pec(o, x, z, s, mat, lean=.6):
        for a in (-1, 1): slab([(0, .02 * s), (.12 * s, .075 * s), (.24 * s, .05 * s), (.27 * s, -.03 * s), (.17 * s, -.075 * s), (.02 * s, -.04 * s)], .01, 'pec', mat, T(o.at(x, z, a, -.01)) @ RZ(a * lean) @ RY(.35), False, .004)
    def mouth(o, x, z, w, mat):
        for a in (-1, 1): tube([o.at(x, z, a, .002), o.at(x + w * .5, z - w * .18, a, .004), o.at(x + w, z - w * .05, a, .001)], [.006, .01, .005], 6, 'mouth', mat, 7)
    def tail(o, s, mat, fork=.5, th=.015): x = o.L * .53; o.fin([(x, -.05 * s), (x + .16 * s, -.24 * s), (x + .38 * s, -.38 * s), (x + (.38 - .32 * fork) * s, -.1 * s), (x + (.36 - .34 * fork) * s, .0), (x + (.38 - .32 * fork) * s, .1 * s), (x + .38 * s, .38 * s), (x + .16 * s, .24 * s), (x, .05 * s)], mat, th)
def n_fish():
    m = dict(ink=flat('ink', '241c30'), white=flat('white', 'ffffff')); mo = flat('mo', '6a2438'); red = matte('red', 'ea4a3c', (-.5, .5)); gold = matte('gold', 'f2b838', (-.5, .5), edge=.3); glow = flat('glow', 'fff0a0')
    skin = lambda n, belly, col, **o: paint(n, belly, col, mixh(col, '2a2050', .22), (-1, 1), 7, **{**dict(grad=0, up=.52, dab=.1, edge=.06, ao=.12), **o}); fm = lambda n, c: paint(n, mixh(c, '3a1c50', .25), c, mixh(c, 'fff2c0', .45), (-.5, .5), 9, stretch=2.5, grad=.0, dab=.22, edge=.25, ao=.2, up=.1); k = [0, 0]
    def nxt(): pose(k[1], T((0, k[0] * 3, 0))); k[0] += 1; k[1] = len(parts)
    # 0 Pocket Sardine
    b, n = skin('b0', 'f4f6f4', '74a8d0'), fm('n0', '4b86b4'); o = Fish(1.0, .16, .62, b); o.eye(-.33, .025, .05, m); o.mouth(-.43, -.02, .06, mo); o.tail(.5, n, .8); o.fin([(-.06, .13), (.03, .25), (.13, .22), (.12, .12)], n); o.fin([(.12, -.12), (.2, -.2), (.25, -.1)], n); o.pec(-.18, -.05, .55, n); o.spots([(-.16 + i * .1, .035, .016) for i in range(6)], n); nxt()
    # 1 Rusty Dabber
    b, n = skin('b1', 'fbe4c0', 'e8793f'), fm('n1', 'b04a32'); o = Fish(1.0, .3, .6, b); o.eye(-.29, .08, .085, m); o.mouth(-.42, -.05, .1, mo); o.tail(.55, n, .3); o.fin([(-.2, .27), (-.17, .4), (-.08, .36), (-.02, .43), (.06, .36), (.14, .4), (.2, .3), (.26, .2)], n); o.fin([(.02, -.27), (.08, -.4), (.22, -.32), (.24, -.19)], n); o.pec(-.1, -.08, .8, n); r = random.Random(4); o.spots([(-.06, .16, .05), (.08, .08, .06), (.21, .1, .035), (.02, -.05, .035), (.16, -.06, .045), (.29, .0, .03), (-.12, .03, .03)], n); nxt()
    # 2 Night Clerk, dressed for work
    b, n = skin('b2', 'cfcbe8', '4e5596'), fm('n2', '343874'); o = Fish(1.15, .22, .6, b); o.eye(-.37, .05, .075, m, b); o.mouth(-.49, -.045, .08, mo); o.tail(.55, n, .55); o.fin([(-.16, .2), (-.08, .33), (.22, .27), (.24, .14)], n); o.fin([(.08, -.18), (.16, -.3), (.28, -.12)], n); [o.band(x, x + .035, n, .007) for x in (.0, .1, .2, .3)]; o.band(-.2, -.15, m['white'], .014); o.pec(-.06, -.06, .7, n)
    slab([(-.02, 0), (.045, 0), (.03, -.05), (.06, -.17), (.012, -.22), (-.036, -.17), (-.004, -.05)], .018, 'tie', red, T((-.178, 0, -.2)), False, .006); nxt()
    # 3 Leaf Minnow
    b, n = skin('b3', 'fbe9b0', 'dc9a3c'), fm('n3', 'c8622a'); o = Fish(.95, .2, .42, b, [(.004, 0), (.4, .1), (.85, .28), (1., .45), (.8, .64), (.42, .84), (.1, .98), (.06, 1.)]); o.eye(-.27, .03, .052, m); o.mouth(-.37, -.02, .05, mo)
    for a in (-1, 1): tube([o.at(x, .0, a, .002) for x in (-.15, .05, .25, .42)], [.007, .009, .007, .005], 5, 'vein', n, 12); [tube([o.at(x, 0, a, .002), o.at(x + .07, s * o.r(x + .07) * .72, a, .002)], [.007, .004], 5, 'vein', n, 4) for x in (-.12, .0, .12, .24) for s in (-1, 1)]
    o.fin([(.46, 0), (.54, .1), (.6, .08), (.62, .19), (.72, .14), (.86, .02), (.72, -.1), (.62, -.15), (.6, -.06), (.54, -.07)], n); o.fin([(-.1, .18), (.02, .28), (.06, .24), (.14, .29), (.2, .15)], n); o.pec(-.12, -.05, .5, n); nxt()
    # 4 Maple Carp
    b, n = skin('b4', 'fdeccc', 'ee5a34'), fm('n4', 'c83a26'); cr = skin('b4c', 'fff6e4', 'ffe9cc'); o = Fish(1.25, .33, .66, b); o.eye(-.4, .07, .075, m); o.mouth(-.54, -.07, .09, mo); o.spots([(-.12, .16, .12), (.12, .08, .09), (.3, .1, .06), (.0, -.08, .06)], cr, .02); o.fin([(-.22, .3), (-.16, .5), (-.06, .43), (.04, .48), (.14, .37), (.27, .36), (.32, .2)], n); o.fin([(.1, -.27), (.18, -.44), (.27, -.32), (.36, -.3), (.32, -.15)], n); o.pec(-.18, -.12, 1., n)
    x = .66; o.fin([(x, .04), (x + .1, .14), (x + .08, .3), (x + .18, .25), (x + .24, .4), (x + .3, .22), (x + .42, .26), (x + .36, .1), (x + .5, 0), (x + .36, -.1), (x + .42, -.26), (x + .3, -.22), (x + .24, -.4), (x + .18, -.25), (x + .08, -.3), (x + .1, -.14), (x, -.04)], n, .018); [tube([(-.53, a * .06, -.09), (-.58, a * .1, -.17), (-.55, a * .12, -.24)], [.012, .005], 6, 'barbel', n, 6) for a in (-1, 1)]; nxt()
    # 5 Reading Eel, spectacles on
    b, n = skin('b5', 'e6e6a8', '7a9048'), fm('n5', '56702e'); P = [(-.82, 0, .12), (-.55, 0, .12), (-.25, 0, -.04), (.05, 0, -.12), (.35, 0, .03), (.62, 0, .13), (.92, 0, .04)]; tube(P, [.105, .13, .125, .115, .1, .07, .02], 16, 'eel', b, 40); ball((-.83, 0, .115), (.135, .12, .112), 'snout', b, 4); Q = curve(P, 30); slab([tuple((p.x, p.z + .08)) for p in Q[8:]] + [(p.x + .01, p.z + .2 - .1 * i / 23) for i, p in enumerate(Q[8:])][::-1], .012, 'fin', n)
    for a in (-1, 1):
        ball((-.84, a * .09, .165), (.05, .035, .05), 'fw', m['white'], 3); ball((-.852, a * .118, .16), (.026, .012, .03), 'fe', m['ink'], 2); tube([(-.845 + math.cos(t) * .075, a * .135, .163 + math.sin(t) * .075) for t in [i / 12 * math.tau for i in range(13)]], [.011, .011], 6, 'rims', red, 26); tube([(-.77, a * .135, .17), (-.6, a * .13, .2)], [.01, .008], 5, 'temple', red, 3); tube([(-.94, a * .06, .09), (-.86, a * .115, .07), (-.79, a * .118, .085)], [.006, .009, .005], 6, 'mouth', mo, 7); slab([(0, .02), (.1, .07), (.16, .0), (.08, -.05)], .01, 'pec', n, T((-.58, a * .115, .08)) @ RZ(a * .5), False, .004)
    tube([(-.915, -.12, .175), (-.965, 0, .185), (-.915, .12, .175)], [.01, .01], 5, 'bridge', red, 8); [ball((p.x, a * .1, p.z + .03), (.035, .02, .028), 'spot', n, 2) for p in Q[9:25:3] for a in (-1, 1)]; nxt()
    # 6 Snow Smelt
    b, n = skin('b6', 'ffffff', 'c4e2f0'), fm('n6', '8cc4e0'); o = Fish(1.0, .15, .6, b); o.eye(-.34, .025, .052, m); o.mouth(-.43, -.025, .05, mo); o.tail(.48, n, .7); o.fin([(-.05, .13), (-.02, .24), (.03, .19), (.07, .25), (.11, .18), (.15, .2), (.15, .1)], n); o.fin([(.1, -.12), (.18, -.2), (.23, -.1)], n); o.pec(-.2, -.05, .5, n); [slab([(0, .032), (.01, .01), (.032, 0), (.01, -.01), (0, -.032), (-.01, -.01), (-.032, 0), (-.01, .01)], .006, 'flake', m['white'], T(o.at(x, z, a, .002))) for x, z in ((-.1, .04), (.04, -.01), (.17, .03)) for a in (-1, 1)]; nxt()
    # 7 Icicle Pike
    b, n = skin('b7', 'ecfaff', '5fb0dc'), fm('n7', '3478b0'); ice = matte('ice', 'c8f0ff', (-.5, .5), edge=.4); o = Fish(1.75, .2, .7, b, [(.004, 0), (.26, .02), (.4, .12), (.62, .22), (.95, .36), (1., .55), (.8, .74), (.42, .92), (.3, 1.)]); o.eye(-.46, .07, .06, m, b); o.mouth(-.76, -.02, .28, mo); o.tail(.6, n, .5); [o.fin([(x, o.r(x) - .03), (x + .045, o.r(x) + h), (x + .1, o.r(x + .1) - .03)], ice, .022) for x, h in ((-.28, .1), (-.17, .15), (-.06, .2), (.05, .22), (.16, .2), (.27, .16), (.38, .12), (.49, .08))]; o.fin([(.38, -.15), (.46, -.29), (.6, -.1)], n); o.pec(-.26, -.07, .7, n); [o.band(x, x + .04, n, .007) for x in (-.12, .02, .16, .3, .44)]
    for a in (-1, 1): [lathe([(.012, 0), (.004, -.04), (.001, -.045)], 5, 'tooth', m['white'], 3, 1, T(o.at(x, -.02, a, .004))) for x in (-.72, -.66, -.6, -.54)]
    nxt()
    # 8 Aurora Char
    b, n = skin('b8', 'ffb4d0', '3cc0a0'), fm('n8', '8a68d8'); lv = flat('lv', 'b8f0b0'); o = Fish(1.25, .25, .62, b); o.eye(-.4, .05, .066, m); o.mouth(-.53, -.05, .08, mo); o.fin([(.64, .05), (.8, .22), (1.05, .42), (1.0, .2), (1.16, .12), (.98, .02), (1.12, -.1), (.96, -.16), (1.0, -.36), (.78, -.2), (.64, -.05)], n); o.fin([(-.24, .2), (-.14, .4), (-.02, .36), (.08, .48), (.18, .36), (.34, .4), (.36, .15)], n); o.fin([(.08, -.21), (.16, -.38), (.26, -.28), (.38, -.34), (.34, -.12)], n); o.pec(-.18, -.08, 1., n)
    for a in (-1, 1): [tube([o.at(x, z0 + .03 * math.sin(x * 11 + z0 * 20), a, .001) for x in (-.24, -.1, .04, .18, .32, .44)], [.006, .017, .012, .017, .006], 6, 'ribbon', lv, 18) for z0 in (.09, .005)]
    nxt()
    # 9 Button Puffer
    b, n = skin('b9', 'fff6da', 'ffcf44'), fm('n9', 'f09038'); ball((0, 0, 0), (.4, .36, .37), 'puff', b, 4); bt = matte('bt', 'e8743c', (-.5, .5), edge=.3)
    for a in (-1, 1):
        ball((-.24, a * .235, .1), (.09, .07, .09), 'fw', m['white'], 3); ball((-.262, a * .288, .1), (.045, .025, .05), 'fe', m['ink'], 2); ball((-.28, a * .312, .125), .013, 'fg', m['white'], 1); ball((-.3, a * .2, -.04), (.04, .02, .025), 'blush', flat('bl', 'ff9a80') if a < 0 else bpy.data.materials['bl'], 2, (0, 0, a * -.9))
        for u, v, s in ((.02, .1, .075), (.2, -.02, .06), (.05, -.15, .055)):
            d = Vector((u / .4, a * math.sqrt(max(0, 1 - (u / .4) ** 2 - (v / .37) ** 2)), v / .37)); p = Vector((d.x * .4, d.y * .36, d.z * .37)); N = Vector((d.x / .4, d.y / .36, d.z / .37)).normalized(); B = T(p) @ N.to_track_quat('Z', 'Y').to_matrix().to_4x4(); lathe([(.002, .012), (s * .7, .012), (s * .8, .024), (s, .02), (s, -.02)], 16, 'button', bt, 9, 1, B); [ball(B @ Vector((i * s * .25, j * s * .25, .013)), s * .11, 'hole', m['ink'], 1) for i in (-1, 1) for j in (-1, 1)]
        slab([(0, .06), (.12, .1), (.17, .0), (.12, -.1), (0, -.05)], .012, 'pec', n, T((.1, a * .33, .0)) @ RZ(a * .9), False, .005)
    ball((-.405, 0, -.03), (.03, .05, .028), 'lips', n, 2); ball((-.43, 0, -.03), (.012, .025, .01), 'mo', mo, 1); r = random.Random(2)
    for i in range(30):
        z = 1 - 2 * (i + .5) / 30; a = i * 2.39996; d = Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)); p = Vector((d.x * .4, d.y * .36, d.z * .37))
        if d.x > -.45: lathe([(.022, -.01), (.012, .035), (.001, .06)], 6, 'spine', n, 3, 1, T(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4())
    slab([(.36, .05), (.5, .15), (.58, .1), (.55, 0), (.58, -.1), (.5, -.15), (.36, -.05)], .014, 'fin', n, None, False, .006); slab([(-.02, .34), (.06, .48), (.18, .46), (.2, .3)], .014, 'fin', n, None, False, .006); nxt()
    # 10 Parasol Angel
    b, n = skin('b10', 'ffe4d4', 'fa6a78'), fm('n10', '4a86d0'); o = Fish(.95, .4, .34, b, [(.004, 0), (.3, .08), (.72, .24), (1., .46), (.82, .7), (.3, .92), (.2, 1.)]); o.eye(-.24, .08, .065, m, b); o.mouth(-.38, -.02, .06, mo); [o.band(x, x + .06, m['white'], .006) for x in (-.13, .05, .22)]; o.tail(.5, n, .35)
    o.fin([(-.16, .33), (-.06, .56), (.02, .5), (.1, .7), (.2, .58), (.32, .82), (.38, .6), (.52, .72), (.44, .4), (.3, .18)], n); o.fin([(-.1, -.35), (.0, -.56), (.08, -.48), (.18, -.68), (.24, -.52), (.42, -.66), (.38, -.36), (.28, -.18)], n); [ball(p, .024, 'tip', gold, 2) for p in ((.32, 0, .83), (.52, 0, .73), (.1, 0, .71), (.18, 0, -.69), (.42, 0, -.67))]; o.pec(-.08, -.08, .7, n); nxt()
    # 11 Lantern Grouper
    b, n = skin('b11', 'ffb84d', '4a4284'), fm('n11', 'ff9440'); o = Fish(1.35, .42, .66, b, [(.004, 0), (.55, .05), (.86, .17), (1., .36), (.86, .58), (.5, .8), (.24, .95), (.2, 1.)]); o.eye(-.36, .14, .1, m, b); o.mouth(-.56, -.08, .2, mo); o.tail(.62, n, .15); o.fin([(-.16, .39), (-.1, .54), (.0, .47), (.08, .55), (.17, .45), (.26, .46), (.33, .28)], n); o.fin([(.1, -.33), (.2, -.48), (.34, -.34), (.34, -.2)], n); o.pec(-.14, -.12, 1.1, n); o.spots([(-.08, .2, .04), (.04, .1, .055), (.18, .15, .04), (.27, .02, .035), (.1, -.06, .03)], glow)
    tube([(-.3, 0, .38), (-.36, 0, .62), (-.58, 0, .7), (-.74, 0, .56)], [.024, .018, .014, .012], 8, 'stalk', n, 14); lamp(T((-.75, 0, .37)) @ SC(1.05), gold, glow); [lathe([(.022, 0), (.008, .05), (.001, .06)], 6, 'tooth', m['white'], 3, 1, T(o.at(x, -.11, a, .004))) for x in (-.5, -.42) for a in (-1, 1)]; nxt()
    # 12 Old Moonjaw
    b, n = skin('b12', 'ffffff', 'ece6d4', up=.4), fm('n12', '9a94cc'); cr = paint('crater', 'b8b0c0', 'cfc8cc', 'e0dad4', (-1, 1), 8, grad=0, dab=.1); o = Fish(2.5, .62, .66, b, [(.004, 0), (.5, .03), (.82, .13), (1., .34), (.92, .54), (.58, .76), (.26, .94), (.2, 1.)]); o.eye(-.68, .2, .13, m, b)
    ball((-.86, 0, -.2), (.34, .34, .2), 'jaw', b, 4, (0, .22, 0)); [tube([(-1.17, a * .06, -.1), (-1.02, a * .27, -.08), (-.76, a * .37, -.1)], [.02, .026, .012], 8, 'gum', mo, 12) for a in (-1, 1)]; [lathe([(.04, -.03), (.022, .07), (.002, .12 if i % 2 else .15)], 7, 'tooth', m['white'], 4, 1, T((x, a * y, -.09))) for a in (-1, 1) for i, (x, y) in enumerate(((-1.13, .09), (-1.05, .22), (-.93, .3), (-.81, .345)))]
    o.spots([(-.25, .28, .13), (.05, .1, .1), (.3, .24, .08), (-.06, .4, .06), (.28, -.05, .12), (.55, .1, .07), (-.32, .02, .06), (.02, -.2, .07), (.7, -.04, .05)], cr, .022); o.tail(1.25, n, .45, .03); o.fin([(-.4, .55), (-.34, .84), (-.2, .74), (-.06, .92), (.1, .76), (.3, .84), (.4, .6), (.62, .55), (.62, .3)], n, .026); o.fin([(.24, -.5), (.36, -.8), (.52, -.6), (.7, -.62), (.68, -.25)], n, .026); o.pec(-.3, -.22, 1.9, n)
    for a in (-1, 1): tube([(-.95, a * .3, -.28), (-1.08, a * .42, -.5), (-.98, a * .46, -.72)], [.022, .008], 7, 'whisker', n, 9); [tube([o.at(-.86 + i * .1, .32 + i * .035, a, .012), o.at(-.76 + i * .1, .36 + i * .03, a, .014)], [.03, .024], 6, 'brow', n, 3) for i in range(2)]
    tube([(-1.0, -.33, -.16), (-1.02, -.4, -.3), (-.95, -.42, -.36), (-.89, -.4, -.3)], [.014, .014, .006], 7, 'hook', gold, 12); tube([(-1.0, -.33, -.16), (-1.05, -.44, .02), (-1.0, -.5, -.05)], [.006, .003], 4, 'oldline', red, 8); nxt()

# ================= PLACES =================
def ground(mat, sy=.82, seed=.6):
    def w(v): a = math.atan2(v.y, v.x); k = 1 + .08 * math.sin(a * 2 + seed) + .05 * math.sin(a * 5 + seed * 3); return Vector((v.x * k, v.y * k * sy, v.z))
    lathe([(.1, -1.3), (2.75, -1.2), (2.62, -.95), (2.32, -.55), (2.0, -.2), (1.7, -.04), (1.0, .015), (.002, .02)], 56, 'land', mat, 20, 1, None, w)
def turf(mat, R=1.8, sy=.82, seed=1., z=.0, th=.09, off=(0, 0)):
    def w(v): a = math.atan2(v.y, v.x); q = math.hypot(v.x, v.y) / R; k = 1 + (.09 * math.sin(a * 3 + seed) + .05 * math.sin(a * 8 + seed * 2)) * q; return Vector((v.x * k + off[0], v.y * k * sy + off[1], v.z + z - max(0, q - .8) * .4))
    lathe([(R * .93, -.12), (R, -.05), (R * .97, th * .6), (R * .8, th), (.002, th)], 64, 'turf', mat, 14, 1, None, w)
def tuft(x, y, z, h, mat, r, n=7):
    for _ in range(n): a = r.uniform(0, math.tau); l = h * r.uniform(.6, 1.2); d = Vector((math.cos(a), math.sin(a), 0)) * l * .5; b = Vector((x, y, z - .04)); tube([b, b + d * .35 + Vector((0, 0, l * .7)), b + d + Vector((0, 0, l))], [.026, .02, .002], 5, 'blade', mat, 4)
def rockmat(a='6f6a88', b='a89aa0', c='e8d4c0'): return paint('rock', a, b, c, (-1.2, 1.2), 1.4, grad=.26, splat=.2, splat_scale=2.6, ao=.6, dist=.5, up=.24, dab=.08, edge=.12)
def rocks(L, mat, r): [pebble(c, s, 'rock', mat, r, 13, 3, r.uniform(0, 6)) for c, s in L]
def palm(TR, r, bark, leaf, nut, n=9, L=1.1):
    tube(TR, [.17, .12, .1, .09, .08], 14, 'trunk', bark, 16)
    for c in curve(TR, 13)[1:-1]: lathe([(.09, -.03), (.13, .0), (.13, .02), (.085, .05)], 12, 'ring', bark, 4, 1, T(c) @ RY(.2 if TR[-1][0] > TR[0][0] else -.2))
    top = Vector(TR[-1])
    for i in range(n):
        a = i / n * math.tau + .2; l = L * r.uniform(.88, 1.1); d = Vector((math.cos(a), math.sin(a), 0)); e = d.cross(Vector((0, 0, 1))); V, Fs = [], []; lift = r.uniform(.2, .36)
        for j in range(10):
            u = j / 9; p = top + d * l * u * (1 - .12 * u) + Vector((0, 0, lift * math.sin(u * 2.3) * 1.25 - u * u * .82)) * L; w = .2 * L * math.sin(math.pi * min(1, u * .86 + .12)) ** .8 * (1.12 if j % 2 else .72); V += [p + e * w - Vector((0, 0, w * .55)), p, p - e * w - Vector((0, 0, w * .55))]
            if j: k = 3 * (j - 1); Fs += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
        me = bpy.data.meshes.new('frond'); me.from_pydata(V, [], Fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.018); from_bm(bm, 'frond', leaf, False)
    [ball(top + Vector((math.cos(a) * .12, math.sin(a) * .12, -.1)), .095, 'nut', nut, 2) for a in (.3, 2.3, 4.4)]
def boat(M, hull, trim, wood):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    for v in bm.verts: v.co = Vector((v.co.x * .98, v.co.y * .42 * (1 - .25 * abs(v.co.x) ** 3), v.co.z * .42))
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=True)
    sheer = lambda x: .16 * abs(x) ** 2.2
    for v in bm.verts: v.co.z += sheer(v.co.x) * (1 + v.co.z / .42)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.045); from_bm(bm, 'hull', hull, True, M)
    tube([tuple(M @ Vector((math.cos(a) * .985, math.sin(a) * .42 * (1 - .25 * abs(math.cos(a)) ** 3), sheer(math.cos(a)) + .01))) for a in [i / 28 * math.tau for i in range(29)]], [.04, .04], 8, 'gunwale', trim, 56); k = len(parts); [box((x, 0, -.06), (.2, w, .045), 'bench', wood, .015) for x, w in ((-.4, .72), (.3, .74))]
    for s in (-1, 1): tube([(-.1, s * .2, .02), (.95, s * .5, .2)], [.022, .02], 7, 'oar', wood, 3); ball((1.08, s * .54, .22), (.17, .07, .02), 'blade', trim, 3, (0, -.16, s * .28))
    pose(k, M)
def gull(M, white, grey, orange, ink):
    k = len(parts); ball((0, .02, .2), (.095, .16, .1), 'gull', white, 3, (-.25, 0, 0)); ball((0, -.1, .34), (.068, .07, .066), 'gh', white, 3); tube([(0, -.06, .24), (0, -.1, .33)], [.075, .06], 10, 'gn', white, 3); lathe([(.022, 0), (.018, .05), (.004, .085)], 8, 'beak', orange, 5, .8, T((0, -.155, .33)) @ RX(1.75))
    for s in (-1, 1): ball((s * .085, .06, .22), (.03, .17, .075), 'wing', grey, 3, (-.3, 0, s * -.08)); ball((s * .05, -.145, .355), (.011, .009, .015), 'ge', ink, 1); tube([(s * .035, .02, .12), (s * .035, .0, 0)], [.011, .01], 5, 'leg', orange, 2); ball((s * .035, -.025, .006), (.026, .04, .008), 'web', orange, 1)
    pose(k, M)
def cottage(M, wall, roof, wood, trim, door, glow, pane=None, W=.72, D=.6, H=1.0, G=1.62, rows=5, snow=None):
    k = len(parts); slab([(-W, 0), (W, 0), (W * .95, H), (0, G), (-W * .95, H)], D, 'house', wall, None, False, .045); sl = math.atan2(G - H, W * .95); L = math.hypot(G - H, W * .95) + .26; r = random.Random(8)
    for s in (-1, 1):
        for i in range(rows): # fat overlapping courses of shingle
            t = (i + .5) / rows * L; n = 6
            for j in range(n): y = (j - (n - 1) / 2) * (2 * D + .3) / n; box((s * math.cos(sl) * t, y, G + .09 - math.sin(sl) * t + r.uniform(-.008, .008)), (L / rows * 1.32, (2 * D + .3) / n * .97, .075), 'shingle', roof, .022, (0, s * (sl - .1), r.uniform(-.03, .03)))
        if snow: B = T((s * math.cos(sl) * L * .5, 0, G + .15 - math.sin(sl) * L * .5)) @ RY(s * sl); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); [setattr(v, 'co', Vector((max(-1, min(1, v.co.x * 1.35)) * L * .52, max(-1, min(1, v.co.y * 1.35)) * (D + .16), v.co.z * .11 * (1 + .3 * noise.noise(v.co * 2))))) for v in bm.verts]; from_bm(bm, 'snowroof', snow, True, B)
    tube([(0, -D - .2, G + .12), (0, D + .2, G + .12)], [.06, .06], 10, 'ridge', snow or trim, 4)
    a = lambda w, h: [(-w, 0), (w, 0), (w, h - w)] + [(math.cos(t) * w, h - w + math.sin(t) * w) for t in [i / 8 * math.pi for i in range(1, 8)]] + [(-w, h - w)]
    slab(a(.24, .82), .04, 'frame', trim, T((-.26, -D - .01, 0)), False, .012); slab(a(.185, .76), .055, 'door', door, T((-.26, -D - .015, 0)), False, .012); ball((-.14, -D - .08, .36), .026, 'knob', trim, 2)
    lathe([(.1, -.04), (.2, -.04), (.21, .0), (.2, .04), (.145, .045), (.14, .0)], 22, 'porthole', trim, 9, 1, T((.3, -D - .02, .6)) @ RX(1.5708)); ball((.3, -D - .01, .6), (.16, .03, .16), 'pane', glow, 3); [box((.3, -D - .045, .6), s, 'bar', trim, .006) for s in ((.3, .025, .025), (.025, .025, .3))]
    lathe([(.02, 0), (.13, 0), (.12, .5), (.155, .52), (.155, .6), (.11, .62), (.08, .55)], 12, 'chimney', trim, 10, 1, T((W * .5, D * .4, H + .22))); pose(k, M)
def crate(M, wood):
    k = len(parts); box((0, 0, .19), (.36, .36, .36), 'crate', wood, .02); [box((x, y, z), s, 'slat', wood, .012) for y in (-.18, .18) for x, z, s in ((0, .05, (.4, .04, .08)), (0, .33, (.4, .04, .08)), (-.16, .19, (.08, .04, .34)), (.16, .19, (.08, .04, .34)))]; pose(k, M)
def common():
    return dict(ink=flat('ink', '241c30'), white=matte('white', 'fffaf0', grad=.06), cream=matte('cream', 'fff0d0', grad=.1), wood=paint('wood', '6a3a34', 'b0703f', 'eab070', (-1, 1.2), 6, stretch=.25, dab=.16, edge=.4, tint='9a6048'), red=matte('red', 'ee5142'), glow=flat('glow', 'fff0b0'), iron=matte('iron', '4a5474', edge=.3), gold=matte('gold', 'f2b838', edge=.3), orange=matte('orange', 'ff9440'))
def n_quay():
    r = random.Random(7); c = common(); ground(paint('sand', 'a8744e', 'f2c886', 'ffe6b4', (-1.1, -.15), 2, grad=.25, splat=.07, splat_scale=7, ao=.5, dist=.4, dab=.08, edge=.12)); g = paint('grass', '3f9a62', '86cc58', 'd8ee7a', (-.2, .2), 2.4, 1, grad=.12, splat=.1, splat_scale=5, dab=.12, edge=.3, dist=.3); turf(g, 1.75, .8, 2, .0, .09, (-.1, .25))
    rocks((((-2.2, .5, -.6), (.6, .55, .5)), ((-1.9, 1.15, -.35), (.65, .5, .6)), ((1.95, 1.0, -.5), (.6, .5, .55)), ((2.3, .3, -.85), (.4, .36, .3)), ((-2.35, -.55, -.95), (.42, .36, .3)), ((-1.2, 1.6, -.4), (.5, .4, .55)), ((.5, 1.75, -.55), (.6, .4, .5))), rockmat(), r)
    wall = paint('wall', 'c0b0b8', 'fff0dc', 'fffaf0', (0, 1.6), 3, grad=.18, splat=.12, splat_scale=4, dab=.08, edge=.2, dist=.3); roof = paint('roof', 'a83850', 'f0604a', 'ffa070', (.9, 1.9), 5, grad=.2, dab=.16, edge=.45, ao=.5); teal = matte('teal', '2f98a8'); M = T((-.75, .55, .08)) @ RZ(-.15); cottage(M, wall, roof, c['wood'], teal, matte('door', '2f7a98'), c['glow'])
    k = len(parts); [box((.3 + (i - 2.5) * .125, -.79, .9), (.12, .4, .035), 'awning', c['red'] if i % 2 else c['white'], .012, (.5, 0, 0)) for i in range(6)]; box((.3, -.8, .3), (.8, .3, .07), 'counter', c['wood'], .02); [tube([(x, -.88, 0), (x, -.88, .28)], [.03, .03], 7, 'leg', c['wood'], 2) for x in (-.03, .63)]; o = [(-.2, 0), (-.1, .085), (.04, .08), (.13, .02), (.22, .1), (.2, 0), (.22, -.1), (.13, -.02), (.04, -.08), (-.1, -.085)]; slab(o, .025, 'sign', c['gold'], T((0, -.7, 1.32)), False, .01); pose(k, M)
    # pier out to the boat
    for i in range(13): y = -1.15 - i * .125; box((.95 + r.uniform(-.02, .02), y, .06), (.92 + r.uniform(-.06, .06), .112, .055), 'plank', c['wood'], .014, (r.uniform(-.02, .02), r.uniform(-.015, .015), r.uniform(-.03, .03)))
    [box((.95 + s * .32, -1.9, .0), (.09, 1.6, .08), 'beam', c['wood'], .014) for s in (-1, 1)]; [(tube([(.95 + s * .47, y, -1.4), (.95 + s * .47, y, h)], [.075, .068], 10, 'post', c['wood'], 6), ball((.95 + s * .47, y, h), (.074, .074, .03), 'cap', c['cream'], 2)) for s in (-1, 1) for y, h in ((-1.35, .3), (-2.6, .42))]
    boat(T((2.12, -2.0, -.13)) @ RZ(1.25), c['red'], c['cream'], c['wood']); tube([(1.42, -2.6, .3), (1.65, -2.78, .1), (1.84, -2.8, .1)], [.014, .014], 5, 'rope', c['cream'], 8); gull(T((-.82, .06, 1.86)) @ RZ(.25) @ SC(1.2), c['white'], matte('grey', '9aaac0'), c['orange'], c['ink'])
    P = (1.38, -.55); lathe([(.08, 0), (.09, .06), (.04, .12), (.032, 1.3), (.05, 1.36)], 10, 'post', teal, 12, 1, T((*P, .05))); lamp(T((*P, 1.58)) @ SC(1.25), teal, c['glow']); crate(T((.35, -.75, .06)) @ RZ(.3), c['wood']); fb, ff = matte('fb', '74a8d0', edge=.2), matte('ff', '4b86b4'); [fish(T((.35 + x, -.75 + y, .5)) @ RZ(a) @ RY(.25 * (1 if x > 0 else -1)), fb, ff, c['white'], c['ink'], .72) for x, y, a in ((-.07, .03, .4), (.07, -.04, 2.6), (.0, .1, 1.4))]
    [tuft(x, y, z, h, g, r) for x, y, z, h in ((-1.75, -.1, .02, .3), (.2, .75, .08, .26), (1.2, .5, .06, .3), (-1.5, -.6, -.02, .22), (.95, -.1, .08, .2))]
def blobtree(x, y, h, leafm, bark, r, L, lean=.1):
    tube([(x, y, -.1), (x + lean * .4, y, h * .3), (x - lean * .3, y, h * .6), (x + lean, y, h)], [.24, .15, .12, .09], 14, 'trunk', bark, 14); [tube([(x, y, .16), (x + math.cos(a) * .24, y + math.sin(a) * .24, .06), (x + math.cos(a) * .44, y + math.sin(a) * .44, -.04)], [.11, .07, .02], 8, 'root', bark, 6) for a in (.5, 2.4, 4.3)]
    for i, (c, s) in enumerate(L):
        c = Vector(c) + Vector((x, y, h)); ball(c, s, 'crown', leafm[i % len(leafm)], 4, lump=.22, freq=1.7, seed=i * 3)
        for _ in range(95): # a few proud leaves break the outline
            d = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(); p = c + Vector((d.x * s[0], d.y * s[1], d.z * s[2])) * 1.07; q = r.uniform(.1, .15); slab([(-.75 * q, q), (0, 1.3 * q), (.75 * q, q), (.62 * q, 0), (0, -.95 * q), (-.62 * q, 0)], .014, 'leaf', leafm[i % len(leafm)], T(p) @ d.to_track_quat('Y', 'Z').to_matrix().to_4x4() @ RY(r.uniform(-.7, .7)) @ RX(r.uniform(.1, .5)), False, .006)
def n_maple():
    r = random.Random(11); c = common(); ground(paint('earth', '7a5468', 'c49c84', 'f0d4b0', (-1.1, 0), 2, grad=.25, splat=.1, splat_scale=6, ao=.5, dist=.4, dab=.08), .82, 2.); g = paint('grass', 'b06a34', 'eab84c', 'fff09a', (-.2, .2), 2.4, 1, grad=.12, splat=.12, splat_scale=5, dab=.12, edge=.3, dist=.3); turf(g, 2.05, .8, 4, 0, .1, (0, .1))
    rocks((((2.1, .8, -.45), (.6, .5, .6)), ((-2.2, .7, -.5), (.6, .5, .55)), ((-2.3, -.4, -.85), (.45, .4, .36)), ((1.2, 1.5, -.35), (.6, .45, .6)), ((2.35, -.2, -.95), (.4, .36, .3)), ((-1.0, 1.6, -.45), (.55, .4, .5))), rockmat('6a5a78', 'a8909a', 'f0d0b0'), r)
    bark = paint('bark', '5a3038', '96604a', 'd8a070', (0, 2), 4, .2, dab=.16, ao=.5); L = [paint('leaf%d' % i, *q, (1.2, 3.4), 3, 1, grad=.3, splat=.16, splat_scale=4.5, dab=.12, edge=.1, ao=.5, dist=.4) for i, q in enumerate((('a02c3c', 'f05a34', 'ffb24a'), ('a83434', 'f87c34', 'ffd060')))]; blobtree(-.95, .6, 1.7, L, bark, r, (((0, 0, .5), (.82, .7, .56)), ((-.68, .05, .1), (.55, .5, .4)), ((.68, -.1, .16), (.58, .52, .42)), ((.05, -.42, .12), (.52, .42, .38)), ((.12, .1, 1.0), (.5, .46, .38))))
    y2 = [paint('gold%d' % i, *q, (.8, 2.4), 3, 1, grad=.3, splat=.16, splat_scale=4.5, dab=.12, edge=.1, ao=.5, dist=.4) for i, q in enumerate((('c07a28', 'fcc040', 'fff08a'),))]; blobtree(1.65, .85, 1.1, y2, bark, r, (((0, 0, .32), (.5, .45, .42)), ((-.3, -.05, .02), (.34, .32, .26)), ((.32, .0, .05), (.32, .3, .26))), -.08)
    can = paint('canvas', '2a6a78', '4ab0a8', 'c0f0d0', (0, 1.1), 3, grad=.25, dab=.1, edge=.4, dist=.3); M = T((.72, .32, .09)) @ RZ(-.35); k = len(parts); slab([(-.68, 0), (.68, 0), (.06, 1.02), (-.06, 1.02)], .62, 'tent', can, None, False, .03); slab([(-.44, .0), (.44, .0), (.0, .8)], .02, 'inside', flat('dark', '3a2440'), T((0, -.62, 0))); [slab([(s * .46, 0), (s * .16, .02), (0, .84), (s * .03, .86)][::-s], .03, 'flap', c['cream'], T((0, -.645, 0)) @ RZ(s * .16), False, .01) for s in (-1, 1)]; [tube([(s * .72, y, 0), (-s * .1, y, 1.16)], [.03, .024], 7, 'pole', c['wood'], 3) for s in (-1, 1) for y in (-.64, .64)]; ball((0, -.5, .06), (.3, .3, .07), 'bedroll', c['red'], 3); pose(k, M)
    F = Vector((-.15, -.85, .1)); [pebble(F + Vector((math.cos(i / 9 * math.tau) * .27, math.sin(i / 9 * math.tau) * .27, .02)), (.09, .08, .07), 'stone', bpy.data.materials['rock'], r, 10, 2) for i in range(9)]; [tube([F + Vector((math.cos(a) * .2, math.sin(a) * .2, .02)), F + Vector((-math.cos(a) * .04, -math.sin(a) * .04, .26))], [.04, .032], 8, 'log', c['wood'], 2) for a in (.2, 1.5, 2.8, 4.1, 5.3)]
    fl = [flat('fl%d' % i, q) for i, q in enumerate(('ff7a30', 'ffb838', 'fff2a0'))]; [lathe([(.002, 0), (R, .08), (R * .8, h * .5), (.03, h * .85), (.001, h)], 10, 'flame', fl[i], 9, 1, T(F + Vector((x, y, .08))) @ RY(t)) for i, R, h, x, y, t in ((0, .13, .5, 0, .02, .1), (0, .08, .34, -.09, 0, -.25), (0, .08, .32, .09, .02, .3), (1, .09, .36, .01, -.05, 0), (2, .055, .2, 0, -.09, 0))]
    tube([(-.98, -1.0, .2), (-.6, -1.35, .2)], [.14, .135], 12, 'seat', bark, 3); [lathe([(.002, .0), (.125, 0), (.125, .012), (.002, .014)], 12, 'cut', c['cream'], 4, 1, T(p) @ RZ(.74) @ RY(a)) for p, a in (((-.985, -.995, .2), -1.57), ((-.595, -1.355, .2), 1.57))]
    lf = [flat('lf%d' % i, q) for i, q in enumerate(('f05a34', 'ffa03c', 'd83c38'))]; star = [((.075 if i % 2 == 0 else .036) * math.cos(i / 10 * math.tau), (.075 if i % 2 == 0 else .036) * math.sin(i / 10 * math.tau)) for i in range(10)]; [slab(star, .005, 'fallen', lf[i % 3], T((r.uniform(-1.6, 1.5), r.uniform(-1.25, .1), .115)) @ RZ(r.uniform(0, 6)) @ RX(math.pi / 2 + r.uniform(-.2, .2))) for i in range(34)]
    [tuft(x, y, .08, h, g, r) for x, y, h in ((1.5, -.5, .3), (-1.75, .0, .32), (.5, -1.2, .22), (1.75, .2, .26), (-1.5, -.7, .24))]
def n_frost():
    r = random.Random(5); c = common(); sn = dict(grad=.2, dab=.07, edge=.12, ao=.5, dist=.4); snow = paint('snow', '8aa8dc', 'eef4fc', 'ffffff', (-1.1, .1), 2, splat=.07, splat_scale=5, **sn); ground(snow, .82, 3.4); cap = paint('cap', 'a8c0ea', 'fafcff', 'ffffff', (-1, 1.6), 3, **{**sn, 'grad': .06}); turf(cap, 1.9, .8, 1, 0, .1, (0, .15)); ro = rockmat('4a5a88', '7a90b8', 'c8dcf0')
    R = (((-2.1, .8, -.35), (.65, .55, .7)), ((2.05, .9, -.4), (.6, .5, .62)), ((-2.35, -.3, -.8), (.45, .4, .4)), ((.4, 1.7, -.35), (.65, .45, .6)), ((2.35, -.1, -.9), (.42, .36, .34)), ((-1.0, 1.65, -.4), (.5, .4, .55)), ((1.5, -1.45, -.85), (.4, .34, .3))); rocks(R, ro, r); [ball((p[0], p[1], p[2] + s[2] * .66), (s[0] * .92, s[1] * .92, s[2] * .4), 'drift', cap, 3, lump=.2) for p, s in R]
    lg = paint('logs', '4a3048', '96604e', 'dca47c', (0, 1.4), 5, .3, dab=.16, edge=.4); M = T((-.55, .5, .08)) @ RZ(.2); cottage(M, lg, matte('roofb', '4a68a8'), c['wood'], c['cream'], c['red'], c['glow'], snow=cap)
    k = len(parts); [tube([(x0, y, z), (x1, y, z)], [.075, .075], 9, 'log', lg, 2) for y in (-.62,) for z in (.08, .92) for x0, x1 in ((-.8, .8),)]; [tube([(s * .72, -.66, .0), (s * .7, -.66, 1.0)], [.08, .075], 9, 'corner', lg, 3) for s in (-1, 1)]; [lathe([(.026, 0), (.014, -.1), (.001, -h)], 6, 'icicle', matte('ice', 'c8f0ff', edge=.4) if i == 0 else bpy.data.materials['ice'], 4, 1, T((s * (.35 + (i % 4) * .15), -.77, 1.34 - (i % 4) * .125 + .02))) for i, (s, h) in enumerate(((1, .2), (1, .3), (1, .22), (1, .28), (-1, .24), (-1, .2), (-1, .3), (-1, .2)))]; pose(k, M)
    pine = paint('pine', '2a8580', '4cbc94', 'c4f4b4', (.2, 2.6), 3.5, .7, grad=.2, dab=.14, splat=.1, splat_scale=5, ao=.22, dist=.35, edge=.3)
    tcap = paint('tcap', 'c4d8f4', 'fbfdff', 'ffffff', (-1, 1), 3, grad=0, dab=.05, ao=.15, edge=.1)
    def tree(x, y, h, w):
        tube([(x, y, -.1), (x, y, h * .4)], [.1 * h / 2, .07 * h / 2], 9, 'trunk', c['wood'], 2)
        for i in range(4):
            u = i / 4; R = w * (1 - u * .78); z = h * (.17 + .2 * i); H = h * .36; ph = i * 1.3; sc = lambda v, R=R, ph=ph: Vector((v.x * (1 + .1 * math.cos(math.atan2(v.y, v.x) * 8 + ph)), v.y * (1 + .1 * math.cos(math.atan2(v.y, v.x) * 8 + ph)), v.z - .07 * (math.hypot(v.x, v.y) / R) ** 2 * (1 + math.cos(math.atan2(v.y, v.x) * 8 + ph))))
            lathe([(.02, .02), (R * .8, .0), (R, .02), (R * .62, H * .42), (R * .25, H * .8), (.002, H)], 32, 'skirt', pine, 12, 1, T((x, y, z)), sc); lathe([(R * .66, H * .36), (R * .69, H * .41), (R * .5, H * .62), (R * .2, H * .92), (.002, H * 1.06)], 32, 'snowcap', tcap, 9, 1, T((x, y, z + .012)), sc)
    tree(1.15, .75, 2.5, .72); tree(-1.75, .35, 1.7, .52); tree(1.85, .1, 1.35, .42)
    S = Vector((.85, -.65, .05)); [ball(S + Vector((0, 0, z)), q, 'snowman', cap, 4) for z, q in ((.26, .3), (.66, .22), (.96, .165))]; lathe([(.03, 0), (.02, .1), (.002, .2)], 8, 'carrot', c['orange'], 5, 1, T(S + Vector((0, -.15, .96))) @ RX(1.65)); [ball(S + Vector((s * .06, -.15, 1.01)), .02, 'coal', c['ink'], 2) for s in (-1, 1)]; [ball(S + Vector((0, -.21 - k * .02, .72 - k * .12)), .02, 'coal', c['ink'], 2) for k in range(3)]; [ball(S + Vector((math.sin(a) * .075, -.148 + abs(a) * .012, .9 + (1 - math.cos(a)) * .05)), .011, 'grin', c['ink'], 1) for a in (-.8, -.4, 0, .4, .8)]
    lathe([(.12, -.03), (.19, -.02), (.19, .035), (.12, .045)], 18, 'scarf', c['red'], 7, 1, T(S + Vector((0, 0, .82)))); slab([(-.045, 0), (.045, 0), (.055, -.24), (-.04, -.25)], .02, 'tail', c['red'], T(S + Vector((.09, -.18, .82))) @ RX(-.25), True, .01); lathe([(.02, .24), (.12, .235), (.15, .0), (.17, -.005), (.16, .02), (.02, .1)], 14, 'bucket', c['iron'], 10, 1, T(S + Vector((0, .01, 1.08))) @ RY(.16))
    for s in (-1, 1): A = S + Vector((s * .19, 0, .7)); tube([A, A + Vector((s * .2, -.03, .1)), A + Vector((s * .36, -.05, .26))], [.02, .016, .01], 6, 'twig', c['wood'], 6); tube([A + Vector((s * .24, -.035, .13)), A + Vector((s * .36, -.05, .12))], [.012, .006], 5, 'twig', c['wood'], 2)
    # woodpile and a pair of skis
    [tube([(-1.62 + (i % 3) * .15 + (i // 3) * .075, -.55, .17 + (i // 3) * .125), (-1.62 + (i % 3) * .15 + (i // 3) * .075, -.2, .17 + (i // 3) * .125)], [.075, .075], 9, 'split', c['wood'], 1) for i in range(5)]
def n_tropic():
    r = random.Random(13); c = common(); ground(paint('sand', 'c08a62', 'fbdca0', 'fff4cc', (-1.1, -.15), 2, grad=.25, splat=.07, splat_scale=7, ao=.5, dist=.4, dab=.08), .82, 5.); g = paint('grass', '1f9a72', '5cd070', 'd0f47a', (0, .4), 5, dab=.1, edge=0); turf(paint('green', '2f9a6a', '78d068', 'dcf488', (-.2, .2), 2.4, 1, grad=.12, splat=.12, splat_scale=5, dab=.12, edge=.3), 1.15, .8, 6, .0, .08, (-.5, .7))
    rocks((((-2.2, .7, -.55), (.6, .5, .5)), ((1.95, 1.05, -.5), (.6, .5, .55)), ((-2.3, -.6, -.95), (.4, .36, .3)), ((.6, 1.7, -.5), (.55, .4, .5))), rockmat('6a6a90', 'a0a0ac', 'f0e0c8'), r)
    bark = paint('bark', '7a4a3a', 'b87a50', 'e0a870', (0, 2.6), 4, dab=.1, ao=.5); leaf = paint('leaf', '148a62', '3cc060', 'ccf060', (1.6, 3.2), 3, grad=.3, dab=.12, edge=.1, ao=.5, dist=.4); nut = matte('nut', '7a4632', (2, 3)); palm([(-1.45, .7, -.1), (-1.6, .7, .7), (-1.55, .66, 1.5), (-1.3, .6, 2.2), (-.95, .5, 2.75)], r, bark, leaf, nut, 9, 1.1); palm([(1.55, .7, -.1), (1.72, .7, .5), (1.78, .68, 1.0), (1.72, .62, 1.5), (1.5, .55, 1.85)], r, bark, leaf, nut, 8, .85)
    # stilt hut with a thatched hat
    M = T((.15, .45, .0)) @ RZ(-.12); k = len(parts); bam = paint('bamboo', '9a6a34', 'ecc05e', 'fff0a0', (.3, 1.5), 7, .25, dab=.16, edge=.4); [tube([(x, y, -.3), (x, y, .42)], [.065, .06], 9, 'stilt', c['wood'], 2) for x in (-.7, .7) for y in (-.75, .5)]; [box((-.78 + i * .142, -.13, .45), (.134, 1.5, .06), 'deck', c['wood'], .014, (0, 0, r.uniform(-.012, .012))) for i in range(12)]
    for i in range(11): x = -.62 + i * .124; (tube([(x, -.32, .48), (x, -.32, 1.28)], [.064, .062], 9, 'wall', bam, 3) if not 2 <= i <= 4 else None); tube([(x, .5, .48), (x, .5, 1.28)], [.064, .062], 9, 'wall', bam, 3)
    [tube([(s * .64, -.3 + j * .12, .48), (s * .64, -.3 + j * .12, 1.28)], [.064, .062], 9, 'wall', bam, 3) for s in (-1, 1) for j in range(7)]; box((-.25, -.2, .88), (.4, .03, .8), 'doorway', flat('dark', '4a2a48'), .004); [tube([(-.62 + i * .0, -.4, z), (.64, -.4, z)], [.022, .022], 6, 'tie', c['wood'], 2) for i, z in ((0, 1.22),)]; box((.33, -.41, .92), (.36, .05, .3), 'frame', c['wood'], .012); box((.33, -.425, .92), (.28, .05, .22), 'pane', c['glow'], .006)
    th = paint('thatch', 'a8662c', 'f0c25a', 'fff2a0', (1.1, 2.3), 9, .18, grad=.2, dab=.26, edge=.3, ao=.55)
    for i in range(4):
        R = 1.18 - i * .27; z = 1.2 + i * .25; ph = i * .7; jag = lambda v, R=R, ph=ph: Vector((v.x, v.y * .9 + .08, v.z - .06 * (math.hypot(v.x, v.y) / R) ** 4 * (1 + math.sin(math.atan2(v.y, v.x) * 17 + ph)))); lathe([(.05, .02), (R * .85, .0), (R, .0), (R * .72, .2), (R * .3, .44), (.03, .5)], 52, 'thatch', th, 10, 1, T((0, 0, z)), jag)
    ball((0, .08, 2.46), .07, 'knot', c['red'], 2); [tube([(-.95 + i * .28, -.86, .2 + (i % 2) * .0), (-.95 + i * .28, -.86, .0)], [.01, .01], 4, 'x', c['wood'], 1) for i in ()]; [box((-.25, -.98 - i * .14, .33 - i * .13), (.5, .15, .045), 'step', c['wood'], .012) for i in range(3)]; tube([(.72, -.8, .45), (.72, -.8, 1.12)], [.035, .03], 8, 'hang', c['wood'], 3); tube([(.72, -.8, 1.1), (.72, -1.0, 1.14)], [.02, .018], 6, 'hook', c['wood'], 3); lamp(T((.72, -1.0, .9)), c['iron'], c['glow']); pose(k, M)
    # surfboard, corals and a clam in the shallows
    B = T((1.28, -.12, .66)) @ RZ(-.3) @ RX(-.16); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); from_bm(bm, 'board', c['cream'], True, B @ Matrix.Diagonal((.2, .035, .72, 1))); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); from_bm(bm, 'stripe', c['orange'], True, B @ Matrix.Diagonal((.06, .041, .69, 1)))
    cm = [paint('coral%d' % i, *q, (-1.2, -.3), 7, grad=.3, dab=.14, edge=.3) for i, q in enumerate((('c03a78', 'ff7a9a', 'ffd0c8'), ('d85a30', 'ff9a50', 'ffe0a0'), ('6a4ac0', 'a884f0', 'e8d0ff')))]
    def coral(p, d, l, w, n, mat): q = p + d * l; tube([p, p + d * l * .5 + Vector((r.uniform(-.03, .03), r.uniform(-.03, .03), 0)), q], [w, w * .85, w * .78], 9, 'coral', mat, 5); ball(q, w * .82, 'bud', mat, 2); [coral(q, (d + Vector((r.uniform(-.8, .8), r.uniform(-.8, .8), .25))).normalized(), l * .72, w * .74, n - 1, mat) for _ in range(2 + (n > 1))] if n else None
    for i, (x, y, h) in enumerate(((-1.55, -1.72, .32), (1.75, -1.68, .36), (2.6, -.75, .28), (-2.75, .1, .3), (-.75, -2.25, .24))): [coral(Vector((x + dx, y + dy, -.78)), Vector((dx, dy, 1)).normalized(), h, .075, 2, cm[(i + j) % 3]) for j, (dx, dy) in enumerate(((0, 0), (.28, .1)))]
    for s in (0, 1): k = len(parts); [ball((math.cos(a) * .2, 0, math.sin(a) * .2), (.17, .055, .06), 'clam', c['cream'], 3, (0, -a, 0)) for a in [math.pi * (i + .5) / 6 for i in range(6)]]; pose(k, T((.62, -1.2, .03)) @ RZ(.4) @ RX(-1.45 if s else -.55))
    ball((.6, -1.26, .1), .06, 'pearl', c['white'], 3); pts = [((.11 if i % 2 == 0 else .046) * math.cos(i / 10 * math.tau), (.11 if i % 2 == 0 else .046) * math.sin(i / 10 * math.tau)) for i in range(10)]; slab(pts, .018, 'star', c['red'], T((-.35, -1.12, .03)) @ RX(math.pi / 2 - .3), False, .012); [tuft(x, y, z, h, g, r) for x, y, z, h in ((-1.15, .3, .06, .34), (-1.75, .1, -.02, .26), (1.2, .75, .02, .32), (-.95, 1.1, .06, .3), (1.9, .3, -.08, .24))]
main(cast=n_cast, fish=n_fish, quay=n_quay, maple=n_maple, frost=n_frost, tropic=n_tropic)

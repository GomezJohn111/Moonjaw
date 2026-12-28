# The creatures that bite back, and the coconut palm. Heads point to -x like the fish; the game turns them round when it loads them.
# In the game's own measurements: height = z here, forwards = -x here, sideways = -y here.
from moon import *
import moon

def blade(p, along_, chord, L, w0, th, mat, sweep=.5, lead=None, trail=None, n=16, name='blade'):
    """A thick smooth fin. p: middle of its root, along_: which way it grows, chord: towards its back edge. lead, trail: (how far out 0..1, width) of the front and back edge"""
    p, d, c = Vector(p), Vector(along_).normalized(), Vector(chord).normalized(); c = (c - d * c.dot(d)).normalized(); N_ = d.cross(c); lead = lead or [(0, w0), (.5, w0 * .7), (.85, w0 * .34), (1, .01)]; trail = trail or lead
    at = lambda T_, t: next((a[1] + (b[1] - a[1]) * ((t - a[0]) / (b[0] - a[0])) for a, b in zip(T_, T_[1:]) if t <= b[0]), T_[-1][1]); ts = sorted({0, .06, *[a for a, _ in lead], *[a for a, _ in trail], .97, 1}); rows = [(t, 0, at(trail, t), at(lead, t), th * (1 - .75 * t)) for t in ts]
    return Body(rows, mat, 14, n, lambda q: p + d * L * q.x + c * (q.z + sweep * L * q.x ** 1.6) + N_ * q.y)
def tooth(p, d, r_, h, m): return cone(p, d, r_, h, m, 6, 'tooth')
RAW = {}
def raw(f): RAW[f.__name__] = f; return f # one model for the game

# ---------- sharks ----------
BACK, SIDE_, BELLY, MAWC = '274a63', '3f7288', 'fbf1da', '7a1f33'
def hide(mouth): # mouth: which way its inside faces
    def marks(x, y, z, P):
        wav = z - .02 - sin_(x * 7 + 1.2) * .045 - x * .03; bar = lambda c, w: cut(w - abs_(x - c + (z - .2) * -.35 + sin_(z * 14 + c * 9) * .02), .02) * cut(z - .12, .1); M_ = [(cut(wav, .02), SIDE_), (cut(wav - .24, .05), BACK)]
        M_ += [(bar(c, w), '1b3348') for c, w in ((.02, .05), (.32, .06), (.62, .055), (.92, .05), (1.2, .04))]
        M_ += [(cut(.012 - abs_(x - c - abs_(z + .02) * .12), .006) * cut(.17 - abs_(z + .02), .02), '1b3348') for c in (-.44, -.35, -.26)]
        M_ += [(cut(cells(P, 7) * -1 + .13, .02) * cut(-.62 - x, .1) * cut(z - .1, .06), '7fb2bd')]
        return M_ + [(mouth(x, y, z), MAWC)]
    return skin([(0, BELLY)], marks, .3, .12, ao=.4)
MOUTH = -.64
@raw
def shark2():
    b = hide(lambda x, y, z: cut(MOUTH + .02 - x, .02) * cut(-.052 - z, .012) * cut(.36 - abs_(y) - (x + 1.42) * -.0, .02))
    o = Body([(-1.44, .02, .02, .02, .03), (-1.36, .02, .12, .1, .16, 2.2), (-1.12, .03, .33, .125, .35, 2.3), (-.86, .03, .47, .125, .46, 2.3), (-.67, .03, .54, .13, .5, 2.2), (-.6, .02, .56, .4, .51, 2.1), (-.3, .01, .58, .52, .5), (.1, .0, .55, .5, .45), (.65, .02, .38, .34, .3), (1.2, .05, .2, .19, .16), (1.62, .08, .1, .1, .075), (1.78, .09, .07, .07, .03)], b, 36, 74)
    eye(o, -.98, .3, .135, 'f0b030', skin([(0, BACK)], None, .35, .1), .36); w = shine('fff6e0', .25)
    for i in range(7): x = -1.33 + i * .1; [tooth(o.at(x, -.93 if i else -.9, a, -.015) + Vector((0, -a * .012, .02)), (.06, a * -.05, -1), .042, .13 - .004 * i, w) for a in S2]
    [ball(o.at(-1.36, .55, a, -.004), (.016, .012, .02), 'nostril', INK['ink'], 2) for a in S2]
    top = skin([(0, BACK)], lambda x, y, z, P: [(cut(z - .98, .02), 'f4dfae')], .35, .1); side = skin([(0, BACK)], lambda x, y, z, P: [(cut(abs_(y) - .98, .02), 'f4dfae')], .35, .1); tl = skin([(0, BACK)], lambda x, y, z, P: [(cut(abs_(z - .1) - .56, .02), 'f4dfae')], .35, .1)
    blade(o.top(.02, .08), (.0, 0, 1), (1, 0, 0), .82, .34, .07, top, .62, None, [(0, .3), (.3, .24), (.42, .22), (.47, .1), (.54, .11), (.6, .2), (.85, .1), (1, .01)], 40) # somebody has had a bite out of it
    blade(o.top(1.18, .04), (.1, 0, 1), (1, 0, 0), .26, .12, .035, top, .6); blade(o.bot(1.1, .04), (.1, 0, -1), (1, 0, 0), .24, .11, .035, top, .6)
    for a in S2: blade(o.at(-.06, -.45, a, -.08), (.12, a, -.3), (1, 0, 0), 1.0, .27, .055, side, .55); blade(o.at(.82, -.6, a, -.05), (.2, a, -.55), (1, 0, 0), .32, .12, .035, side, .6)
    blade((1.7, 0, .12), (.35, 0, 1), (1, 0, -.2), .92, .2, .045, tl, .35); blade((1.7, 0, .06), (.35, 0, -1), (1, 0, .2), .62, .19, .045, tl, .35)
@raw
def sharkjaw():
    b = hide(lambda x, y, z: cut(z + .118, .012) * cut(MOUTH + .08 - x, .02)); o = Body([(-1.3, -.13, .02, .02, .03), (-1.24, -.135, .035, .06, .16, 2.3), (-1.08, -.14, .045, .15, .28, 2.3), (-.86, -.14, .045, .27, .4, 2.3), (-.68, -.14, .045, .34, .45, 2.2), (-.54, -.15, .06, .32, .44, 2.1), (-.5, -.15, .02, .1, .2)], b, 32, 34); w = shine('fff6e0', .25)
    ball((-.86, 0, -.115), (.3, .17, .045), 'tongue', skin([(0, 'e0707c')], None, .3, .1), 3)
    for i in range(6): x = -1.2 + i * .1; [tooth(o.at(x, .75, a, -.02), (.04, a * -.06, 1), .036, .115, w) for a in S2]

# ---------- the sea serpent: a head on a long neck, about four metres ----------
SB, SS, SY, SF, SG = '17505f', '2f9a94', 'f8e6b0', 'f2684e', 'ffc25a'
PATH_ = [(-.28, 0, 2.86), (-.02, 0, 2.62), (.22, 0, 1.7), (.3, 0, .7), (.56, 0, -.4), (.92, 0, -1.42)]
def coat(loc, inside=None):
    def marks(x, y, z, P):
        M_ = [(cut(z + .2 , .05), SS), (cut(z - .06, .07), SB)]
        if loc: M_ += [(cut(.05 - abs_(frac(x * 1. + .1, .36) - .0), .02) * cut(-.22 - z, .03), 'e8b878'), (cut(dot(frac(x, .3), z, .15, .02, .07), .012), SG), (cut(dot(frac(x + .3, .3), z, .15, -.09, .035), .012), 'd8fff0')]
        else: M_ = [(cut(z - 2.74 - (x + 1.2) * .06, .05), SS), (cut(z - 2.98 + (x + 1.) * -.05, .07), SB), (cut(cells(P, 6) * -1 + .15, .02) * cut(z - 2.9), SG)]
        return M_ + ([(inside(x, y, z), '7a1f33')] if inside else [])
    return skin([(0, SY)], marks, .3, .15, ao=.45, loc=loc)
@raw
def serpent():
    nk = Body([(0, 0, .26, .26, .26), (.12, 0, .3, .3, .3), (.35, 0, .32, .32, .32), (.7, 0, .39, .39, .39), (1, 0, .465, .465, .465)], coat(True), 30, 70, along(PATH_, 0, 1.15)); nk.R[-1]; b = coat(False, lambda x, y, z: cut(-.6 - x, .02) * cut(2.69 - z, .012))
    # its measurements along the neck are stretched to real length so that the spots stay round
    for o in parts: 
        if o.name.startswith('body') and 'loc' in o.data.attributes:
            for q in o.data.attributes['loc'].data: c = q.color; q.color = ((c[0] - 4) * 4.4 + 4, c[1], c[2], 1)
    o = Body([(-1.62, 2.76, .03, .02, .05), (-1.54, 2.77, .1, .07, .17, 2.3), (-1.32, 2.78, .17, .1, .28, 2.4), (-1.05, 2.79, .22, .11, .32, 2.4), (-.84, 2.8, .34, .12, .39, 2.2), (-.62, 2.82, .41, .14, .44, 2.1), (-.5, 2.82, .42, .32, .45), (-.25, 2.82, .37, .36, .4), (-.02, 2.76, .2, .24, .24), (.08, 2.72, .06, .06, .06)], b, 32, 60); w = shine('fff6e0', .25)
    eye(o, -.76, .46, .135, 'f0b030', skin([(0, SB)], None, .35, .1), .36)
    for i in range(6): x = -1.5 + i * .15; [tooth(o.at(x, -.9, a, -.02), (.05, a * -.05, -1), .034, (.2, .11, .1, .13, .09, .08)[i], w) for a in S2]
    [ball(o.at(-1.5, .62, a, .0), (.04, .03, .026), 'nostril', INK['ink'], 2) for a in S2]; f = fin_(SF, SG, 8, .4); co = skin([(2.9, 'ffe6c8'), (3.35, 'ff9a7c')], None, .5, .3, 'rough')
    for a in S2:
        [limb([p, q, e], [.055, .04, .022], co, 9, 14, 'antler') for p, q, e in (((-.45, a * .2, 3.1), (-.3, a * .4, 3.42), (-.06, a * .42, 3.78)), ((-.3, a * .4, 3.42), (-.42, a * .56, 3.6), (-.42, a * .6, 3.8)), ((-.2, a * .42, 3.58), (-.02, a * .54, 3.6), (.12, a * .56, 3.7)))]; [ball(e, .034, 'tip', co, 2) for e in ((-.06, a * .42, 3.78), (-.42, a * .6, 3.8), (.12, a * .56, 3.7))]
        c = o.at(-.28, .15, a, -.03); fin([c + Vector((.0, 0, .2)), c + Vector((.05, 0, .06)), c + Vector((.05, 0, -.1)), c + Vector((.0, 0, -.22))], [c + Vector((.22, a * .34, .52)), c + Vector((.46, a * .5, .24)), c + Vector((.48, a * .5, -.14)), c + Vector((.2, a * .36, -.5))], f, 13, notch=.3, rows=5) # frills beside the jaw
        limb([o.at(-1.5, .1, a, -.01), Vector((-1.62, a * .42, 2.6)), Vector((-1.4, a * .62, 2.36)), Vector((-1.5, a * .74, 2.2))], [.024, .018, .012, .004], skin([(0, SF)], None, .3, .1), 7, 18, 'whisker')
    X = [.02 + .98 * i / 12 for i in range(13)]; fin([o.top(-.62, .03), o.top(-.4, .03), o.top(-.15, .03)] + [nk.top(x, .03) for x in X], [o.top(-.6) + Vector((.05, 0, .14)), o.top(-.34) + Vector((.2, 0, .32)), o.top(-.08) + Vector((.34, 0, .26))] + [nk.top(x) + (nk.top(x) - nk.at(x, 0, 1, -nk.row(x)[4])).normalized() * (.44 - .1 * x) + Vector((.02, 0, .12)) for x in X], f, 30, notch=.32, rows=5)
@raw
def serpentjaw():
    b = coat(False, lambda x, y, z: cut(z - 2.627, .012) * cut(-.56 - x, .02)); o = Body([(-1.52, 2.6, .02, .02, .05), (-1.46, 2.6, .035, .05, .15, 2.3), (-1.25, 2.6, .045, .1, .25, 2.4), (-.95, 2.6, .045, .14, .3, 2.4), (-.7, 2.6, .045, .18, .37, 2.2), (-.52, 2.58, .05, .18, .37, 2.1), (-.44, 2.58, .02, .06, .16)], b, 28, 34); w = shine('fff6e0', .25)
    ball((-1.02, 0, 2.63), (.42, .1, .035), 'tongue', skin([(0, 'e0707c')], None, .3, .1), 3)
    for i in range(6): x = -1.44 + i * .14; [tooth(o.at(x, .7, a, -.02), (.03, a * -.05, 1), .03, (.17, .09, .11, .08, .1, .07)[i], w) for a in S2]

# ---------- the thing at the bottom of the Long Drop ----------
DK, DM, DL, GLO, SUCK = '2c1a4a', '54307c', '8a5cc0', '7cf0e0', 'ffd9c4'
def murk(f=1.): return skin([(-9, DK)], lambda x, y, z, P: [(cut(noise(P, 2.2 * f, 3) - .02, .06), DM), (cut(cells(P, 5 * f, (1, 1, 1), .8) * -1 + .27, .02), DL), (cut(cells(P, 5 * f, (1, 1, 1), .8) * -1 + .13, .02), 'c8a0f0')], .32, .12)
@raw
def leviathan():
    m = murk(.8); g = shine(GLO, .2, 2.2); ye = shine('ffd95a', .2, 2.4); sk = skin([(0, SUCK)], None, .4, .2)
    lathe([(.002, -.95), (.5, -.92), (1.05, -.72), (1.38, -.36), (1.36, -.08), (1.16, .16), (.96, .3), (.7, .34), (.4, .36), (.002, .37)], 48, 'dome', m, 40)
    for i in range(8): # eight arms, cut short: the long ones grow out of them in the game
        a = i * TAU / 8 + .35; d = Vector((-math.cos(a), -math.sin(a), 0)); limb([d * .85 + Vector((0, 0, -.2)), d * 1.2 + Vector((0, 0, -.34)), d * 1.62 + Vector((0, 0, -.45)), d * 1.98 + Vector((0, 0, -.52))], [.42, .4, .34, .3], m, 16, 16, 'arm')
        e = a + TAU / 16; q = Vector((-math.cos(e), -math.sin(e), 0)); web([q * 1.2 + Vector((0, 0, -.2)), q * 1.2 + Vector((0, 0, -.6))], [q * 1.42 + Vector((0, 0, -.4)), q * 1.42 + Vector((0, 0, -.56))], m) 
        k = len(parts); [ball(d * (1.02 + j * .16) + Vector((0, 0, .15 - j * .11)), .05 - j * .008, 'lamp', g, 2) for j in range(3)]; tint(k, 5)
    k = len(parts); [ball((-.71, a * .5, .3), (.19, .2, .19), 'eye', ye, 4) for a in S2]; [ball((-.31, a * .86, .27), .09, 'eye', ye, 3) for a in S2]; [ball((-.96, a * .24, .24), .065, 'eye', ye, 3) for a in S2]; tint(k, 5)
    for a in S2: ob = ball((-.71, a * .5, .3), (.225, .235, .225), 'lid', m, 4); bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(-.69, a * .5, .32), plane_no=(-.75, a * -.5, .28), clear_outer=True); bm.to_mesh(ob.data); bm.free()
    for i in range(11): t = PI * .42 + i / 10 * PI * 1.16; p = Vector((-math.cos(t) * 1.02, math.sin(t) * 1.02, .26)); cone(p, (p.x * .5, p.y * .5, 1), .085, .34 + .1 * (i % 2), skin([(.2, DL), (.45, SUCK)], None, .4, .2), 7, 'crown')
    r.seed(4); [lathe([(.002, .06), (.05, .05), (.075, .0), (.09, -.04)], 9, 'barnacle', sk, 5, 1, T((math.cos(t) * q, math.sin(t) * q, z)) @ Vector((math.cos(t), math.sin(t), .5)).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(s, 4)) for t, q, z, s in ((.3, 1.36, -.1, 1.3), (.42, 1.3, .05, .8), (1.9, 1.33, -.05, 1.1), (2.1, 1.25, .1, .7), (4.1, 1.35, -.08, 1.2), (4.3, 1.27, .06, .8), (5.4, 1.33, -.1, 1.))]
@raw
def levimaw(): # its mouth, on its own so it can open wide and clench
    lip = skin([(0, 'd8566e')], lambda x, y, z, P: [(cut(noise(P, 5, 3), .1), 'f08a8c')], .25, .2); lathe([(.8, .2), (.78, .36), (.74, .5), (.64, .58), (.54, .54), (.48, .46), (.44, .38)], 40, 'lip', lip, 18); lathe([(.5, .45), (.3, .41), (.002, .4)], 30, 'throat', skin([(0, '2a0816')], None, .6, .1), 6); w = shine('fff6e0', .25)
    for i in range(14): t = i / 14 * TAU; d = Vector((math.cos(t), math.sin(t), 0)); cone(d * .57 + Vector((0, 0, .53)), d * -.75 + Vector((0, 0, .75)), .062, .3 if i % 2 else .21, w, 7, 'tooth')
    for i in range(10): t = (i + .5) / 10 * TAU; d = Vector((math.cos(t), math.sin(t), 0)); cone(d * .42 + Vector((0, 0, .41)), d * -.9 + Vector((0, 0, .5)), .045, .18, w, 6, 'tooth')
@raw
def tentacle(): # root at the origin, reaching up three metres
    m = murk(1.); P = [(.2, 0, -.8), (.1, 0, .2), (.25, 0, 1.1), (.15, 0, 2.), (-.3, 0, 2.62), (-.72, 0, 2.5), (-.8, 0, 2.12), (-.52, 0, 2.02), (-.46, 0, 2.2)]; R_ = [.35, .32, .27, .2, .135, .1, .075, .05, .02]; limb(P, R_, m, 18, 76, 'arm'); Q = curve(P, 60); s = skin([(0, SUCK)], None, .35, .2); g = shine(GLO, .2, 2.2); rad = lambda i: R_[min(7, int(i / 7.5))] + (R_[min(8, int(i / 7.5) + 1)] - R_[min(7, int(i / 7.5))]) * (i / 7.5 - int(i / 7.5))
    for i in range(9, 57, 3):
        d = (Q[i + 1] - Q[i - 1]).normalized(); n_ = Vector((-d.z, 0, d.x)); rr_ = rad(i); [lathe([(.012, .006), (.03, .008), (.062, .03), (.07, .0), (.06, -.03)], 11, 'cup', s, 6, 1, T(Q[i] + n_ * (rr_ * .92) + Vector((0, a * rr_ * .38, 0))) @ n_.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(max(.3, rr_ * 3.6), 4)) for a in S2]
        if i < 48 and i % 6 == 3: k = len(parts); ball(Q[i] - n_ * rr_ * .93, (rr_ * .26, rr_ * .26, rr_ * .26), 'lamp', g, 2); tint(k, 5)
@raw
def jelly(): # stings
    b = skin([(-.1, 'ff8a9c'), (.02, 'ffb9a8'), (.2, 'ffe9d0')], lambda x, y, z, P: [(cut(sin_(E.op('ARCTAN2', y, x) * 8) - .35 - z * 1.2, .15) * cut(.27 - z, .03), 'd83a6a'), (cut(.02 - abs_(z + .035), .01), 'fff6e0')], .16, .1); lathe([(.002, .3), (.12, .285), (.24, .2), (.31, .06), (.32, -.04), (.27, -.09), (.2, -.06), (.002, .02)], 40, 'bell', b, 34, 1, None, None); f = fin_('ff9ab0', 'fff0e4', 9, .3); p_ = skin([(0, 'd83a6a')], None, .3, .1)
    for a in S2: M = T((-.262, a * .115, .06)) @ Vector((-.9, a * .4, .1)).to_track_quat('Y', 'Z').to_matrix().to_4x4(); [ball((0, 0, 0), s, n, m, 3).data.transform(M @ T(c)) for c, s, n, m in (((0, 0, 0), (.05, .028, .056), 'eye', INK.setdefault('ink', shine('14101a', .22))), ((.014, .024, .022), (.015, .007, .015), 'glint', INK.setdefault('glint', shine('ffffff', .2, 1.2))))]
    limb([(-.305, -.035, .0), (-.312, 0, -.014), (-.305, .035, .0)], [.007, .009, .007], INK['ink'], 6, 8, 'smile')
    for i in range(4): t = i * TAU / 4 + .4; c = Vector((math.cos(t), math.sin(t), 0)); s = Vector((-c.y, c.x, 0)); q = [c * (.09 + .03 * math.sin(j * .76 + i)) + s * .05 * math.sin(j * .9 + i) + Vector((0, 0, .0 - j * .044)) for j in range(15)]; sheet_([[p + s * w_ * (1 - j / 16) + c * (.022 if e % 2 else -.022) for e, w_ in enumerate((-.085, -.04, 0, .04, .085))] for j, p in enumerate(q)], f, 'frill')
    for i in range(12): t = i * TAU / 12; c = Vector((math.cos(t), math.sin(t), 0)); L_ = .55 + .22 * ((i * 5) % 3) / 2; limb([c * .28 + Vector((0, 0, -.06)), c * .31 + Vector((0, 0, -.06 - L_ * .35)), c * .25 + Vector((0, 0, -.06 - L_ * .7)), c * .29 + Vector((0, 0, -.06 - L_))], [.013, .011, .009, .004], p_, 6, 12, 'thread'); k = len(parts); ball(c * .29 + Vector((0, 0, -.06 - L_)), .02, 'sting', shine('fff0a0', .2, 2), 2); tint(k, 5)

# ---------- coconut palm: fat stacked trunk, seven big paddle leaves, three coconuts ----------
@raw
def palm(lc=('dfe8c8', 'fbffe6')):
    TR = [(0, 0, -.3), (.1, 0, 1.0), (.4, 0, 2.3), (.95, 0, 3.6)]; C = curve(TR, 60); b = skin([(0, 'c98a56')], lambda x, y, z, P: [(cut(noise(P, 5, 3, (1, 1, 2)) - .06, .05), 'b87646')], .75, .25, 'rough', .5); lt = skin([(0, 'e8b47c')], None, .75, .2, 'rough', .5); N_ = 9
    for i in range(N_): # each piece sits in the one below it like a stack of cups
        p, q = C[int(i / N_ * 60)], C[min(60, int((i + 1) / N_ * 60) + 1)]; d = q - p; h = d.length; w = .27 - .125 * (i / N_) ** .7; M = T(p) @ d.to_track_quat('Z', 'X').to_matrix().to_4x4(); lathe([(w * .84, -.03), (w * .88, h * .3), (w * 1.0, h * .8), (w * 1.03, h * .95)], 12, 'trunk', b, 6, 1, M); lathe([(w * 1.02, h * .93), (w * .98, h * 1.02), (w * .6, h * 1.03)], 12, 'rim', lt, 4, 1, M)
    k = len(parts); lf = skin([(-9, lc[0])], lambda x, y, z, P: [], .5, .1, ao=.5); hi = skin([(-9, lc[1])], None, .5, .1, ao=.2); top = Vector(TR[-1]) + Vector((.02, 0, .05)); q_ = random.Random(3)
    for i in range(7):
        a = i / 7 * TAU + .25 + q_.uniform(-.08, .08); d = Vector((math.cos(a), math.sin(a), 0)); s = Vector((-d.y, d.x, 0)); L_ = 2.05 * (.94 + .12 * (i % 2)); up = .72 if i % 2 else .42; pt = lambda u: top + d * L_ * (u * 1.0 - .16 * u ** 3) + Vector((0, 0, up * math.sin(u * 2.2) - 1.05 * u ** 2.6)); W = lambda u: .5 * (max(0, math.sin(min(1, .06 + u * .95) ** .8 * PI)) ** .6) + .02; n = 15; R_ = []
        for j in range(n + 1): # big round scallops along both edges
            u = j / n; w = W(u) * (1 if j % 3 else .8); c = pt(u); t_ = (pt(min(1, u + .02)) - pt(max(0, u - .02))).normalized(); nn = t_.cross(s).normalized() * -1; nn = nn if nn.z > 0 else -nn; R_.append([c + s * e * w - nn * abs(e) ** 1.4 * w * .5 for e in (-1, -.55, 0, .55, 1)])
        sheet_(R_, lf, 'leaf'); limb([pt(.02) + Vector((0, 0, .015)), pt(.4) + Vector((0, 0, .02)), pt(.94) + Vector((0, 0, .01))], [.045, .032, .008], hi, 6, 9, 'rib')
    tint(k, 6); nt_ = skin([(0, '8a4e30')], lambda x, y, z, P: [(cut(noise(P, 7, 2) - .1, .05), 'a86440')], .5, .3, 'rough', .7); [ball(top + Vector((math.cos(t) * .27, math.sin(t) * .27, -.24)), (.19, .19, .205), 'coconut', nt_, 3) for t in (3.6, 4.9, 1.6)]; ball(top + Vector((0, 0, -.02)), (.15, .15, .13), 'heart', lf, 3); tint(len(parts) - 1, 6)

# ---------- how they look put together, for the picture page ----------
@kind('Sharks and sea monsters')
def shark(): shark2(); k = len(parts); sharkjaw(); pose(k, T((-.67, 0, -.055)) @ RY(-.42) @ T((.67, 0, .055)))
@kind('Sharks and sea monsters')
def seaserpent():
    serpent(); k = len(parts); serpentjaw(); pose(k, T((-.62, 0, 2.66)) @ RY(-.5) @ T((.62, 0, -2.66)))
@kind('Sharks and sea monsters')
def longdrop():
    leviathan(); levimaw()
@kind('Sharks and sea monsters')
def arm(): tentacle()
@kind('Sharks and sea monsters')
def stinger(): jelly()
@kind('Plants')
def coconut(): palm(('5da84a', 'a8d860'))
moon.VIEW.update(shark=(.62, .16), seaserpent=(.6, .12), longdrop=(1.15, .62), arm=(.5, .1), stinger=(1.1, .1), coconut=(.4, .1))

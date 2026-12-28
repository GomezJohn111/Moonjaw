# Pelican Quay
from moon import *
@kind('Everyday fish')
def sardine(): # a sliver of silver with a new moon for a tail
    b = skin([(0, 'f4f7f6'), (-.03, 'c9dbe4'), (.045, '2f6f9c'), (.1, '1c4470')], lambda x, y, z, P: [(cut(dot(frac(x + .02, .055), z, .0, .028, .016)) * cut(x + .2) * cut(.34 - x), '173a5e'), (cut(.007 - abs_(z - .005 + sin_(x * 5) * .006)) * cut(x + .28), 'f2c65a')], .16, .2, 'scale', 1.3)
    o = Body([(-.5, .0, .004, .004, .004), (-.46, 0, .045, .04, .03), (-.33, 0, .095, .1, .062), (-.08, -.005, .115, .14, .072), (.2, 0, .085, .1, .05), (.42, .005, .035, .036, .02), (.5, .005, .03, .03, .01)], b); f = fin_('3f7fa8', 'bfe0ee')
    eye(o, -.36, .18, .058, 'f4e6b0'); tail(o, f, (.26, .24), (.24, -.22), .16, .03); dorsal(o, -.06, .1, [.02, .12, .08, .03], f, 6); dorsal(o, .12, .32, [.05, .04, .015], f, 6, under=True); pecs(o, -.24, -.55, .15, .07, f); lips(o, -.497, -.44, -.2, INK['ink'], .005)
@kind('Armoured and odd-shaped')
def dabber(): # a boxfish that has rusted to the shape of a ferry
    rust = lambda x, y, z, P: [(cut(noise(P, 5, 4) - .05, .06), 'c95f2e'), (cut(noise(P, 9, 5) - .13, .04), '8a3a22'), (cut(.011 - frac(x + .09, .15), .006) * cut(x + .3), '5c2418'), (cut(.01 - abs_(z - .03), .006) * cut(x + .3), '5c2418'), (cut(dot(frac(x + .165, .075), frac(z + .015, .045), .03, .02, .011), .004) * cut(x + .28), 'f0a868')]
    b = skin([(0, 'f2d3a4'), (-.17, 'e07a3c'), (.2, 'b54a2a')], rust, .55, .5, 'rough', 1, wob=.02); o = Body([(-.5, -.05, .03, .03, .03, 3), (-.45, -.04, .07, .06, .055, 3), (-.34, 0, .19, .17, .13, 4), (-.2, .02, .26, .26, .2, 6), (.14, .02, .27, .27, .21, 6), (.3, .02, .19, .19, .14, 4), (.38, .02, .07, .07, .05, 2.5), (.5, .02, .06, .06, .03, 2)], b, 36)
    f = fin_('8a3a22', 'f2a65a'); eye(o, -.27, .5, .085, '5fc2b0', b, .3); tail(o, f, (.24, .16), (.24, -.16), .95, .06, notch=.1); dorsal(o, .06, .24, [.05, .16, .1], f, 6); dorsal(o, .08, .24, [.05, .13, .08], f, 6, under=True); pecs(o, -.08, -.2, .19, .15, f, .5, .1, out=.9); lips(o, -.5, -.44, -.1, shine('e8a090', .4), .017)
    bar = skin([(0, 'e6dcc4')], None, .8, .6, 'rough'); hole = shine('3a2430', .5)
    for x, z, a, s in ((.0, .97, -1, .05), (.07, .8, -1, .036), (-.07, .85, -1, .032), (.12, .97, 1, .045), (.2, -.3, -1, .035), (.14, -.55, -1, .042), (.17, .7, 1, .04), (-.02, 1, 1, .035)): p = o.at(x, z, a, -.01); n = (p - Vector((x, 0, .02))).normalized(); M = T(p) @ n.to_track_quat('Z', 'X').to_matrix().to_4x4(); lathe([(s, 0), (s * .85, s * .6), (s * .5, s * 1.1), (s * .32, s * 1.12), (s * .3, s * .8), (.002, s * .8)], 9, 'barnacle', bar, 6, 1, M); ball(M @ Vector((0, 0, s * .95)), s * .3, 'hole', hole, 1)
@kind('Everyday fish')
def mackerel(): # built like a torpedo, painted like a stormy sky
    b = skin([(0, 'fbf8ee'), (-.05, 'bfe0d8'), (.02, '2b9a8e'), (.1, '12606a')], lambda x, y, z, P: [(cut(sin_(x * 46 + sin_(z * 34 + x * 7) * 1.5) - .25, .3) * cut(z - .035 + sin_(x * 46) * .02) * cut(x + .34) * cut(.52 - x), '0d2c3e'), (cut(.01 - abs_(z + .012)) * cut(x + .3), 'f7d774')], .14, .12, 'scale', 1.6)
    o = Body([(-.62, -.01, .004, .004, .004), (-.55, -.005, .05, .05, .036), (-.38, 0, .12, .125, .085), (-.08, 0, .15, .155, .11), (.22, 0, .11, .11, .078), (.48, 0, .035, .035, .028), (.6, 0, .024, .024, .024)], b); f = fin_('155d6a', '7fd0c4')
    eye(o, -.45, .15, .05, 'f4d878'); tail(o, f, (.26, .3), (.26, -.3), .2, .03, notch=.03); dorsal(o, -.16, .04, [.17, .13, .08, .02], f, 7, .45, notch=.2); dorsal(o, .12, .24, [.1, .05, .02], f, 5); dorsal(o, .12, .24, [.1, .05, .02], f, 5, under=True)
    for i in range(5): [dorsal(o, .28 + i * .05, .305 + i * .05, [.012, .035 - i * .003], f, 2, .5, under=u) for u in (0, 1)]
    pecs(o, -.27, .0, .16, .08, f); lips(o, -.617, -.5, -.15, INK['ink'], .006)
@kind('Wings and capes')
def gurnard(): # walks on its fingers and opens its wings when surprised
    b = skin([(0, 'fff0dc'), (-.05, 'ff9a5c'), (.05, 'e2502f'), (.13, 'a62a2c')], lambda x, y, z, P: [(cut(dot(frac(x, .07), frac(z + .02, .05), .035, .025, .012)) * cut(z) * cut(x + .1), 'ffd0a0')], .35, .45, 'plate', 1.6)
    o = Body([(-.55, -.07, .02, .02, .04, 3), (-.48, -.05, .08, .06, .085, 3.4), (-.3, 0, .17, .12, .14, 3.2), (-.12, .01, .16, .13, .13, 2.6), (.15, .01, .1, .09, .08), (.42, .01, .05, .045, .035), (.55, .01, .04, .04, .015)], b); w = fin_('e2502f', 'ff8a4a', 9)
    def spot(u, v): return max_(cut(dot(u, v, .32, .66, .13, 1.6), .02), cut(dot(u, v, .62, .7, .11, 1.6), .02), cut(v - .93, .03))
    spot.hex = '2a9ce0'; w = fin_('d8482e', 'ffb25c', 9, .35, spot)
    for a in S2: p = o.at(-.2, -.05, a, -.02); fin([p + Vector((-.03, 0, .05)), p + Vector((.02, 0, .02)), p + Vector((.06, 0, -.05))], [p + Vector((-.14, a * .52, .3)), p + Vector((.12, a * .72, .2)), p + Vector((.36, a * .64, .06)), p + Vector((.42, a * .34, -.08))], w, 10, 6, .1, bow=.05, ripple=.014, side=Vector((0, 0, 1)))
    leg = skin([(0, 'ffd9b0')], None, .4, .1); [limb([o.at(-.3 + i * .045, -.7, a), o.at(-.3 + i * .045, -.8, a) + Vector((-.06 + i * .03, a * .07, -.1)), o.at(-.3 + i * .045, -.8, a) + Vector((-.13 + i * .06, a * .1, -.21))], [.016, .013, .006], leg, 8, 8) for a in S2 for i in range(3)]
    f = fin_('b8342c', 'ffb070'); eye(o, -.36, .72, .066, '6ad0c0', b, .25); tail(o, f, (.24, .19), (.24, -.17), .75, .04, notch=.08); dorsal(o, -.16, .0, [.22, .19, .1], f, 6, .4, notch=.3); dorsal(o, .06, .4, [.1, .09, .05], f, 10); lips(o, -.555, -.46, -.35, shine('7a2028', .4), .009)
@kind('Soft and boneless')
def clerk(): # a cuttlefish. It brings its own ink
    b = skin([(0, 'f0e2ee'), (-.06, '8a7fc4'), (.03, '4a4a94'), (.12, '2c2c62')], lambda x, y, z, P: [(cut(sin_(x * 38 + noise(P, 5) * 5) - .35, .35) * cut(z - .0) * cut(x + .14), 'e8dcf4'), (cut(dot(frac(x, .035), frac(z, .035), .018, .018, .008)) * cut(-.14 - x), 'f6c860')], .3, .3, 'pit')
    o = Body([(-.3, -.01, .09, .09, .1), (-.24, 0, .135, .125, .14), (-.14, 0, .12, .115, .12), (-.09, .0, .15, .13, .155), (.1, .01, .185, .13, .19), (.34, .01, .13, .1, .14), (.52, 0, .05, .04, .05), (.6, 0, .006, .006, .006)], b); f = fin_('6a62b4', 'cfc2f4', 14)
    for a in S2: X = [-.08 + .68 * i / 9 for i in range(10)]; fin([o.at(x, 0, a, -.01) for x in X], [o.at(x, 0, a, .02 + .13 * math.sin(PI * (.1 + .86 * i / 9))) + Vector((.02, 0, .03 * math.sin(i * 2.1))) for i, x in enumerate(X)], f, 16, 4, .1, ripple=.02, side=Vector((0, 0, 1)))
    eye(o, -.22, .15, .075, 'f6c040', b, .15, pup=.5); ar = skin([(0, 'c9b8e4'), (.0, '6a5cb0')], lambda x, y, z, P: [(cut(sin_(x * 60) - .5, .3), 'f0e2ee')], .3, .1)
    for i in range(8): t = -1.25 + i * .36; y, z = math.sin(t * 1.2) * .075, math.cos(t * 1.2) * .06 - .02; limb([(-.27, y, z), (-.42, y * 1.7, z * 1.6), (-.56, y * 2.2, z * 2.2 - .03 * (i % 2)), (-.66 - .03 * (i % 3), y * 1.9, z * 2.9 - .05)], [.034, .03, .02, .004], ar, 9, 16)
    for a in S2: limb([(-.28, a * .04, -.05), (-.55, a * .1, -.09), (-.82, a * .09, -.03), (-.94, a * .05, .06)], [.014, .011, .012, .012], ar, 8, 20); ball((-.98, a * .045, .085), (.075, .02, .035), 'club', ar, 3, (0, .5, 0))
@kind('Wings and capes')
def postcard(): # flies by air mail: red and blue along the edges
    b = skin([(0, 'ffffff'), (-.02, 'd8ecf6'), (.03, '5aa6dc'), (.07, '2f6fb4')], None, .16, .15, 'scale', 1.5); o = Body([(-.55, .0, .004, .004, .004), (-.5, 0, .04, .04, .035), (-.34, 0, .085, .09, .075, 2.4), (-.05, 0, .095, .1, .08, 2.6), (.25, 0, .07, .07, .05), (.48, .01, .03, .03, .02), (.58, .015, .026, .03, .008)], b)
    def air(u, v): return cut(v - .84, .02) * cut(sin_(u * 60) - .0, .1)
    air.hex = 'd8443a'
    w = fin_('cfe6f4', 'fdfaf0', 8, .3, air); nt = w.node_tree
    for a in S2:
        p = o.at(-.24, .35, a, -.015); fin([p + Vector((-.05, 0, .01)), p, p + Vector((.08, 0, -.02))], [p + Vector((.0, a * .62, .2)), p + Vector((.2, a * .7, .17)), p + Vector((.42, a * .54, .1)), p + Vector((.44, a * .2, .02))], w, 9, 6, .05, bow=.05, side=Vector((0, 0, 1)))
        p = o.at(.18, -.4, a, -.01); fin([p + Vector((-.03, 0, 0)), p + Vector((.05, 0, -.01))], [p + Vector((.1, a * .26, .0)), p + Vector((.24, a * .22, -.02)), p + Vector((.24, a * .06, -.02))], w, 6, 4, .05, side=Vector((0, 0, 1)))
    eye(o, -.4, .3, .056, 'cfe8f4'); f = fin_('3f86c8', 'e8f4fa'); tail(o, f, (.2, .19), (.34, -.34), .22, .03, notch=.03); dorsal(o, .2, .4, [.1, .07, .02], f, 6); lips(o, -.546, -.48, -.1, INK['ink'], .005)
@kind('Legends and giants')
def moonjaw(): # swallowed the moon once. It still shows
    glow = shine('fff3c4', .2, 2.2); b = skin([(0, 'cfd6e6'), (-.22, '7f8fb4'), (-.08, '3b4b7c'), (.22, '1f2a52')], lambda x, y, z, P: [(cut(noise(P, 3.5, 5) - .14, .03) * cut(z + .05), '4f62a0'), (cut(moon(x, z, .12, .1, .15)), 'fff0bc'), (cut(dot(x, z, .36, .17, .024)), 'fff0bc'), (cut(dot(x, z, .46, .09, .032)), 'fff0bc'), (cut(dot(x, z, .56, .15, .018)), 'fff0bc'), (cut(dot(x, z, .66, .07, .022)), 'fff0bc'), (cut(.008 - abs_(z + .1 - x * .5 - sin_(x * 20) * .012), .006) * cut(x + .32) * cut(-.12 - x), 'e8dff0'), (cut(.006 - abs_(z + .02 - x * .5), .006) * cut(x + .28) * cut(-.14 - x), 'e8dff0')], .38, .5, 'rough', 1.2)
    o = Body([(-.72, .1, .03, .05, .1, 3), (-.66, .1, .13, .07, .22, 3), (-.45, .09, .26, .16, .32, 2.8), (-.15, .06, .32, .3, .34), (.2, .03, .27, .25, .26), (.55, .02, .16, .14, .14), (.85, .03, .07, .065, .055), (.98, .03, .06, .06, .03)], b, 40, 60)
    jaw = Body([(-.98, -.02, .03, .03, .05, 3), (-.9, -.05, .06, .08, .19, 3), (-.66, -.12, .05, .13, .29, 3), (-.38, -.14, .06, .15, .3, 2.6), (-.12, -.12, .1, .13, .2), (.0, -.12, .01, .01, .02)], b, 36, 34); mouth = skin([(0, '5a2a5a')], None, .3, .3); ball((-.52, 0, -.02), (.3, .24, .07), 'maw', mouth, 4); ball((-.66, 0, .015), (.13, .13, .13), 'moonball', glow, 4)
    tooth = skin([(0, 'fff6dc')], None, .25, .1)
    for a in S2:
        for i in range(8): x = -.92 + i * .075; h = (.11, .075, .13, .07, .1, .065, .09, .055)[i]; p = jaw.at(x, .55, a, -.03); lathe([(.021, -.02), (.017, h * .5), (.001, h)], 7, 'tooth', tooth, 5, 1, T(p) @ RX(a * .15))
    eye(o, -.5, .5, .062, 'ffd85a', b, .0, look=(-.1, -.1), pup=.45); f = fin_('26345f', '8fa4d8', 8); tail(o, f, (.44, .52), (.4, -.42), .3, .06, 16, notch=.1); dorsal(o, -.2, .5, [.1, .24, .2, .14, .12, .05], f, 14, .5, notch=.3); dorsal(o, .2, .6, [.08, .2, .1, .03], f, 9, .5, under=True, notch=.2); pecs(o, -.12, -.5, .46, .3, f, .7, -.4, 9, .7)
    for a in S2: [whisk(jaw.at(-.86 + i * .1, -.7, a), jaw.at(-.86 + i * .1, -.8, a) + Vector((.02, a * .08, -.14)), jaw.at(-.8 + i * .12, -.8, a) + Vector((.14, a * .1, -.26 - .04 * i)), mouth, .013) for i in range(3)]
    st = limb([o.top(-.42, .02), o.top(-.42) + Vector((-.06, 0, .2)), o.top(-.42) + Vector((-.3, 0, .3)), o.top(-.42) + Vector((-.5, 0, .16))], [.026, .018, .012, .01], b, 9, 24); ball(o.top(-.42) + Vector((-.52, 0, .11)), .06, 'lure', glow, 3)
@kind('Armoured and odd-shaped')
def baker(): # a round loaf, scored across the top
    b = skin([(0, 'fff0cf'), (-.12, 'f4c274'), (.02, 'd98a3c'), (.2, 'a85a26')], lambda x, y, z, P: [(cut(.022 - abs_(frac(x - z * .55 + .02, .1)), .012) * cut(z - .1) * cut(x + .2) * cut(.3 - x), 'fbe6b8'), (cut(noise(P, 16, 3) - .2, .03) * cut(z - .02), 'fff4dc')], .6, .4, 'rough', 1.3)
    o = Body([(-.46, -.03, .02, .02, .02), (-.42, -.02, .09, .09, .08), (-.28, 0, .23, .19, .17), (-.04, .0, .31, .24, .22, 2.3), (.2, 0, .22, .17, .15), (.38, .0, .08, .07, .05), (.46, 0, .065, .06, .025)], b, 32); f = fin_('b8642c', 'ffd890', 8); eye(o, -.29, .32, .066, '5a3418', None, look=(-.15, 0), pup=.7); tail(o, f, (.22, .2), (.22, -.2), .6, .055); dorsal(o, -.16, .3, [.05, .09, .1, .09, .05], f, 13, notch=.35); dorsal(o, .1, .3, [.08, .08, .04], f, 7, under=True, notch=.2); pecs(o, -.12, -.25, .2, .11, f); lips(o, -.46, -.4, -.25, shine('8a4030', .4), .014)
@kind('Soft and boneless')
def lamplighter(): # a jellyfish with somebody's lamp still lit inside
    glow = shine('ffd98a', .2, 2.6); bell = skin([(0, 'ffb35c')], lambda x, y, z, P: [(cut(x + .33, .12), 'f0785a'), (cut(x + .12, .12), '7a4a8c'), (cut(.018 - abs_(frac(E.op('ARCTAN2', y, z), TAU / 24)), .012) * cut(x + .34), 'ffe9b8'), (cut(dot(x, z, -.36, 0, .09)), 'fff0c0')], .15, .1)
    f = fin_('e8806a', 'ffe2b0', 12, .2); V = [(-.5, .004), (-.48, .1), (-.4, .21), (-.24, .29), (-.08, .31), (.0, .29), (.02, .27)]; lathe([(rr, x) for x, rr in V], 32, 'bell', bell, 20, 1, RY(PI / 2) @ Matrix.Diagonal((1, .94, 1, 1)))
    ball((-.02, 0, 0), (.12, .2, .2), 'heart', glow, 3); n = 32; C = [(math.cos(TAU * i / n), math.sin(TAU * i / n)) for i in range(n + 1)]; sheet_([[(x, c * q * .94, s * q) for c, s in [(c_, s_) for c_, s_ in C]] if i < 2 else [(x + (.03 if j % 4 < 2 else -.01), c * q * .94, s * q) for j, (c, s) in enumerate(C)] for i, (x, q) in enumerate(((-.03, .3), (.04, .315), (.1, .29)))], f)
    arm = fin_('ffcf9a', 'fff2dc', 6)
    for i in range(5): t = i / 5 * TAU + .3; y, z = math.cos(t) * .08, math.sin(t) * .08; A = [(.02 + .13 * k, y * (1 + .35 * k), z * (1 + .3 * k) + .03 * math.sin(k * 1.6 + i)) for k in range(6)]; fin(A, [(p[0] + .02, p[1] + math.cos(t) * .075 * (1 - k * .13), p[2] + math.sin(t) * .075 * (1 - k * .13)) for k, p in enumerate(A)], arm, 16, 3, .1, ripple=.03)
    th = skin([(0, 'ffe0b0')], None, .2, 0); [limb([(.03, math.cos(t) * .26, math.sin(t) * .27), (.3, math.cos(t) * .24, math.sin(t) * .27 + .03 * math.sin(i)), (.6, math.cos(t) * .2, math.sin(t) * .24 + .05 * math.sin(i * 2.)), (.85 - .1 * (i % 3), math.cos(t) * .16, math.sin(t) * .2 - .05 * math.sin(i * 1.3))], [.009, .007, .006, .003], th, 6, 24) for i, t in enumerate([k / 12 * TAU for k in range(12)])]
@kind('Armoured and odd-shaped')
def teapot(): # a puffer with a spout, a lid and a handle of its own
    blue = '2f5fae'; b = skin([(0, 'ffffff'), (-.2, 'f6f4ee')], lambda x, y, z, P: [(cut(.018 - abs_(z - .23)), blue), (cut(.007 - abs_(z - .195)), blue), (cut(.012 - abs_(z + .24)), blue), (max_(*[cut(dot(x, z, .04 + math.cos(q) * .075, .0 + math.sin(q) * .075, .042)) for q in [i / 5 * TAU for i in range(5)]]), '3f78cc'), (cut(dot(x, z, .04, 0, .03)), 'f2c04a'), (max_(cut(dot(x, z, .2, .08, .03, .6)), cut(dot(x, z, -.1, .1, .026, .6)), cut(dot(x, z, .19, -.1, .026, .6))), '5a9a78')], .1, .05)
    o = Body([(-.62, .16, .035, .035, .035), (-.56, .13, .045, .05, .04), (-.44, .03, .07, .09, .07), (-.32, .0, .2, .2, .18), (-.1, 0, .32, .31, .3), (.12, 0, .32, .31, .3), (.3, .0, .19, .19, .17), (.36, 0, .07, .07, .06), (.4, 0, .02, .02, .02)], b, 36, 54); g = shine('e8b84a', .2)
    ball((-.625, 0, .16), (.016, .024, .024), 'hole', shine('3a2430', .5), 2); eye(o, -.27, .28, .062, '6ab4e8', b, .4); limb([(.3, 0, .16), (.46, 0, .26), (.62, 0, .16), (.62, 0, -.04), (.46, 0, -.15), (.32, 0, -.13)], [.04, .034, .034, .034, .034, .042], b, 12, 34); lathe([(.17, 0), (.165, .02), (.1, .055), (.03, .07), (.02, .085)], 28, 'lid', b, 10, 1, T((.01, 0, .29))); ball((.01, 0, .4), .036, 'knob', g, 3); f = fin_('5f93da', 'e6f2ff', 6); pecs(o, .0, -.35, .2, .15, f, .55, -.1, out=.9)
    [slab([(-.07, 0), (.07, 0), (.045, -.05), (-.045, -.05)], .05, 'foot', g, T((x, 0, -.3)), False, .008) for x in (0,)]

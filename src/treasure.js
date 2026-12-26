// Sunken chests: always in the same places, each player opens their own. Pieces of map lead to a golden one.
import * as THREE from 'three'
import { R, V, angle, frame, offset, rng, smooth } from './geo.js'
import { P, flat, save, scene } from './core.js'
import { PIECES, REGIONS } from './data.js'
import { height, platformAt, region } from './world.js'
import { one } from './assets.js'
import { stand } from './actors.js'
import { bubbles, ring, splash } from './splash.js'
import { arc, burst, flare, hitstop, nudge, puff, punch } from './fx.js'
import { sfx } from './audio.js'

const AGAIN = 1200, clock = () => Date.now() / 1000 // a chest fills up again after twenty minutes
export const chests = []
export function buildTreasure() {
  const r = rng(4711), add = (d) => { const f = frame(d), a = r() * 6.283; chests.push({ i: chests.length, d, h: height(d), face: flat(f.X.clone().multiplyScalar(Math.cos(a)).addScaledVector(f.Z, Math.sin(a)), d), open: 0, t: 0, g: null }) }
  const fits = (d) => { const h = height(d); return h < -2.7 && h > -7.2 && !platformAt(d) && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([x, z]) => Math.abs(height(offset(d, x, z)) - h) < 1.3) && chests.every((c) => angle(c.d, d) * R > 13) }
  for (const g of REGIONS) { let n = 0; for (let k = 0; k < 900 && n < 4; k++) { const a = r() * 6.283, m = g.id === 'harbor' && !n ? 22 + r() * 18 : 14 + r() * 46, d = offset(region[g.id].dir, Math.cos(a) * m, Math.sin(a) * m); if (fits(d)) { add(d); n++ } } }
}
export const full = (c) => save.gold === c.i || !(save.chests[c.i] > clock())
const build = (c, gold) => {
  if (c.g && c.gold === gold) return; if (c.g) scene.remove(c.g); c.gold = gold; const tint = gold ? { 1: 0x9a3040, 3: 0xf6c440 } : { 1: 0x9a6a42, 3: 0x4a4c5c }, s = gold ? 1.3 : 1.05
  c.g = new THREE.Group(); const box = one('chest', tint), lid = (c.lid = one('chestlid', tint)); lid.position.set(0, 0.41, -0.27); c.g.add(box, lid); c.g.scale.setScalar(s); c.s = s; scene.add(c.g); stand(c.g, c.d, R + c.h - 0.06, c.face); c.g.rotateZ(0.12); c.q = c.g.quaternion.clone()
}
export const chestNear = () => (P.under ? chests.find((c) => full(c) && !c.open && angle(c.d, P.dir) * R < 1.9 && P.h < c.h + 1.7) : null)
export function openChest(c, then) { // returns what was inside. then: called when the lid flies open
  const gold = save.gold === c.i; c.open = 0.001; c.then = then; save.chests[c.i] = clock() + AGAIN
  if (gold) { save.gold = null; save.golds++; return { gold, coins: 200 } }
  const coins = 15 + Math.floor(Math.random() * 31); let piece = 0
  if (save.gold == null && Math.random() < 0.55) { piece = ++save.map; if (save.map >= PIECES) { save.map = 0; const far = chests.filter((q) => q !== c && angle(q.d, c.d) * R > 40); save.gold = far[Math.floor(Math.random() * far.length)].i } } return { coins, piece, whole: piece >= PIECES }
}
export function updateTreasure(dt) {
  let n = 0; for (const c of [...chests].sort((a, b) => angle(a.d, P.dir) - angle(b.d, P.dir))) {
    const m = angle(c.d, P.dir) * R; if (m > 60) { if (c.g) c.g.visible = false; if (!full(c)) c.open = 0; continue }
    if (!c.open) build(c, save.gold === c.i); c.g.visible = full(c) || c.open > 0; if (c.open) { c.open += dt; if (c.open > 9 && m > 12) { c.open = 0; if (!full(c)) c.g.visible = false } } else if (!full(c)) { c.lid.rotation.x = -1.9; c.g.visible = true; continue } // an empty one stays open until it has filled up again
    if (c.open) opening(c, dt); if (c.open || n > 2 || m > 45) continue; n++ // bubbles give the closest ones away
    if ((c.t -= dt) < 0) { c.t = 0.34 + Math.random() * 0.2; bubbles(c.d, c.h + 0.5, 2); if ((c.beat = (c.beat || 0) + 1) % 4 === 0) { ring(c.d, 0.4); if (Math.random() < 0.6) splash(c.d, 2, 0.35) } }
  }
}
export const chestMarks = () => chests.filter((c) => full(c) && save.gold !== c.i && angle(c.d, P.dir) * R < 45).map((c) => ({ d: c.d, c: '#ffffff', r: 2.6 }))
export const goldDir = () => (save.gold == null ? null : chests[save.gold]?.d || null)
export const POP = 0.62 // seconds between turning the key and the lid flying open
// it shudders and strains against the latch, squats down, then bursts open
function opening(c, dt) {
  const u = c.open, was = u - dt, s = c.s, g = c.g; g.quaternion.copy(c.q); let sy = 1, lid = 0
  if (u < POP) { const k = u / POP; for (const [i, at] of [0.02, 0.22, 0.38].entries()) if (was < at && u >= at) { sfx.latch(i); nudge(0.16 + i * 0.08); bubbles(c.d, c.h + 0.5, 4 + i * 3); c.kick = 1; if (i === 1) sfx.creak() } c.kick = (c.kick || 0) * Math.exp(-11 * dt); g.rotateZ(Math.sin(u * 62) * 0.055 * k + c.kick * 0.05); g.rotateX(Math.sin(u * 47) * 0.03 * k); sy = 1 + c.kick * 0.05 - smooth(0.62, 1, k) * 0.17; lid = c.kick * 0.09 + k * 0.06; if (k > 0.35 && Math.random() < dt * 30 * k) puff(mouthOf(c), c.d.clone().multiplyScalar(0.7 + Math.random()), c.d, { l: 0.5, s: 0.06, c: 0xffe08a, drag: 0 }) }
  else { const k = u - POP; if (was < POP) { pop(c); if (c.then) { c.then(); c.then = null } } sy = 1 + Math.exp(-7 * k) * Math.cos(k * 21) * 0.24; lid = 1.9 * (1 - Math.exp(-7.5 * k) * Math.cos(k * 12.5)) // swings past and settles
    const shine = 1 - smooth(1.4, 3.4, k); if (shine > 0 && Math.random() < dt * 26 * shine) { const f = frame(c.d), a = Math.random() * 6.283, r = Math.random() * 0.3; puff(mouthOf(c).addScaledVector(f.X, Math.cos(a) * r).addScaledVector(f.Z, Math.sin(a) * r), c.d.clone().multiplyScalar(0.5 + Math.random() * 0.9), c.d, { l: 0.9 + Math.random() * 0.5, s: 0.03 + Math.random() * 0.04, c: Math.random() < 0.5 ? 0xffd65a : 0xfff2b8, drag: 0.4 }) } }
  const w = 1 / Math.sqrt(sy); g.scale.set(s * w, s * sy, s * w); c.lid.rotation.x = -lid
}
const mouthOf = (c) => c.d.clone().multiplyScalar(R + c.h + 0.42)
function pop(c) {
  const p = mouthOf(c), n = c.gold ? 46 : 24; hitstop(0.075, 0.05); nudge(c.gold ? 1 : 0.7); punch(c.gold ? 4.5 : 3); sfx.pop(c.gold); bubbles(c.d, c.h + 0.6, c.gold ? 50 : 30); ring(c.d, 0.8); flare(p.clone().addScaledVector(c.d, 0.3), c.gold ? 2.8 : 2.1, 0.5, 0xffc860, 0.6)
  burst(p, c.d, n, { pow: 5.2, g: 6.5, l: 1.25, s: 0.085, c: 0xffc93a, glow: false, drag: 1.4 }); burst(p, c.d, 16, { pow: 3.4, l: 0.8, s: 0.05, c: 0xfff2b8 }); const f = frame(c.d); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random() * 0.4, to = p.clone().addScaledVector(c.d, 1.2 + Math.random() * 0.8).addScaledVector(f.X, Math.cos(a) * 0.95).addScaledVector(f.Z, Math.sin(a) * 0.95); arc(p, to, { jag: 0, n: 1, l: 0.3, w: 0.035, c: 0xffe49a }) }
}

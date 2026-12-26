// Sunken chests: always in the same places, each player opens their own. Pieces of map lead to a golden one.
import * as THREE from 'three'
import { R, V, angle, frame, offset, rng, smooth } from './geo.js'
import { P, flat, save, scene } from './core.js'
import { PIECES, REGIONS } from './data.js'
import { height, platformAt, region } from './world.js'
import { one } from './assets.js'
import { stand } from './actors.js'
import { bubbles, ring, splash } from './splash.js'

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
  c.g = new THREE.Group(); const box = one('chest', tint), lid = (c.lid = one('chestlid', tint)); lid.position.set(0, 0.41, -0.27); c.g.add(box, lid); c.g.scale.setScalar(s); scene.add(c.g); stand(c.g, c.d, R + c.h - 0.06, c.face); c.g.rotateZ(0.12)
}
export const chestNear = () => (P.under ? chests.find((c) => full(c) && !c.open && angle(c.d, P.dir) * R < 1.9 && P.h < c.h + 1.7) : null)
export function openChest(c) { // returns what was inside
  const gold = save.gold === c.i; c.open = 0.001; save.chests[c.i] = clock() + AGAIN; bubbles(c.d, c.h + 0.6, 26)
  if (gold) { save.gold = null; save.golds++; return { gold, coins: 200 } }
  const coins = 15 + Math.floor(Math.random() * 31); let piece = 0
  if (save.gold == null && Math.random() < 0.55) { piece = ++save.map; if (save.map >= PIECES) { save.map = 0; const far = chests.filter((q) => q !== c && angle(q.d, c.d) * R > 40); save.gold = far[Math.floor(Math.random() * far.length)].i } } return { coins, piece, whole: piece >= PIECES }
}
export function updateTreasure(dt) {
  let n = 0; for (const c of [...chests].sort((a, b) => angle(a.d, P.dir) - angle(b.d, P.dir))) {
    const m = angle(c.d, P.dir) * R; if (m > 60) { if (c.g) c.g.visible = false; if (!full(c)) c.open = 0; continue }
    if (!c.open) build(c, save.gold === c.i); c.g.visible = full(c) || c.open > 0; if (c.open) { c.open += dt; if (c.open > 9 && m > 12) { c.open = 0; if (!full(c)) c.g.visible = false } } else if (!full(c)) { c.lid.rotation.x = -1.9; c.g.visible = true; continue } // an empty one stays open until it has filled up again
    c.lid.rotation.x = -smooth(0, 0.7, c.open) * 1.9; if (c.open || n > 2 || m > 45) continue; n++ // bubbles give the closest ones away
    if ((c.t -= dt) < 0) { c.t = 0.34 + Math.random() * 0.2; bubbles(c.d, c.h + 0.5, 2); if ((c.beat = (c.beat || 0) + 1) % 4 === 0) { ring(c.d, 0.4); if (Math.random() < 0.6) splash(c.d, 2, 0.35) } }
  }
}
export const chestMarks = () => chests.filter((c) => full(c) && save.gold !== c.i && angle(c.d, P.dir) * R < 45).map((c) => ({ d: c.d, c: '#ffffff', r: 2.6 }))
export const goldDir = () => (save.gold == null ? null : chests[save.gold]?.d || null)
void V

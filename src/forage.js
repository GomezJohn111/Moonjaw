// Things lying about: worth picking up, eating, selling or making something out of. New ones turn up every seven minutes, the same for everybody.
import * as THREE from 'three'
import { R, V, angle, frame, ll, offset, rng } from './geo.js'
import { G, P, persist, save, scene } from './core.js'
import { FORAGE, ITEMS, REGIONS } from './data.js'
import { one } from './assets.js'
import { blocked, height, platformAt, region, slope } from './world.js'
import { stand } from './actors.js'
import { gain, stat } from './stats.js'
import { burst, puff } from './fx.js'
import { net } from './net.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'
import { splash } from './splash.js'

const EPOCH = 420, LAND = 17, SEA = 7; let nodes = [], epoch = -1, tick = 0; export const drops = []
const roll = (table, r) => { let k = r() * Object.values(table).reduce((a, b) => a + b, 0); for (const id in table) if ((k -= table[id]) <= 0) return id; return Object.keys(table)[0] }
const dry = (d, id) => { const h = height(d); return h > (id === 'fen' ? 0.03 : 0.5) && h < 11 && !platformAt(d) && !blocked(d, V(0, 0, 0), 0.5) }
function grow(e) {
  for (const n of nodes) drop(n); nodes = []; const got = new Set(save.picked?.e === e ? save.picked.l : [])
  REGIONS.forEach((q, ri) => { const r = rng(e * 977 + ri * 131 + 7); for (let i = 0; i < LAND + SEA; i++) for (let k = 0; k < 26; k++) {
    const a = r() * 6.283, m = 5 + Math.sqrt(r()) * (i < LAND ? 40 : 62), d = offset(region[q.id].dir, Math.cos(a) * m, Math.sin(a) * m), h = height(d), wet = i >= LAND; if (wet ? !(h < -2.6 && h > -7 && !platformAt(d)) : !dry(d, q.id)) continue
    const key = ri * 100 + i, id = roll(wet ? FORAGE.sea : FORAGE[q.id], r); if (!got.has(key)) nodes.push({ key, d, h, id, wet, turn: r() * 6 }); break } })
}
const drop = (n) => { if (n.m) { scene.remove(n.m); n.m.traverse((o) => o.geometry?.dispose()); n.m = null } }
export function leave(d, id, secs = 90) { if (nodes.length + drops.length < 260) drops.push({ d, h: Math.max(height(d), platformAt(d)?.h ?? -99), id, wet: height(d) < -0.3, turn: Math.random() * 6, until: G.t + secs }) } // something new on the ground
export const have = (id) => save.items[id] || 0
export function give(id, n = 1) { save.items[id] = have(id) + n; persist() }

// ---------- secrets ----------
const spot = (d) => { for (let k = 0; k < 60; k++) { const a = k * 2.4, q = offset(d, Math.cos(a) * k * 0.22, Math.sin(a) * k * 0.22); if (height(q) > 0.25 && !platformAt(q) && !blocked(q, V(0, 0, 0), 0.25)) return q } return d }
let gnomes = null, duck = null; const DUCK = ll(-36, 146), WRECK = ll(22, -34)
function secrets() {
  gnomes = [['harbor', -14, -13], ['lake', 17, 16], ['frost', -19, 12], ['tropic', -11, -13], ['fen', 13, -12], ['ember', -19, -14]].map(([id, x, z]) => ({ d: spot(offset(region[id].dir, x, z)) })); gnomes.push({ d: offset(WRECK, 4.6, 2.2) })
  gnomes.forEach((g, i) => { g.i = i; g.m = new THREE.Group(); const m = one('gnome'); m.scale.setScalar(1.1); g.m.add(m); stand(g.m, g.d, R + height(g.d) - 0.02, frame(g.d).Z.applyAxisAngle(g.d, i * 1.7)); scene.add(g.m) })
  duck = { g: new THREE.Group(), f: frame(DUCK).Z, bob: 0, squash: 0 }; const m = one('bigduck'); m.scale.setScalar(2.6); duck.g.add(m); scene.add(duck.g)
}
export const GNOMES = 7
export const secretBodies = () => (gnomes ? [...gnomes.filter((g) => g.m.visible).map((g) => ({ d: g.d, r: 0.22, lo: height(g.d), hi: height(g.d) + 0.7 })), ...(duck.g.visible ? [{ d: DUCK, r: 1.9, lo: -1, hi: 2.4, deck: 1.75 }] : [])] : []) // you cannot walk through these
function findGnome(g) {
  if (save.gnomes[g.i]) return ui.toast('He winks. You have met before'); save.gnomes[g.i] = 1; const n = Object.keys(save.gnomes).length; save.coins += 25; sfx.win(n === GNOMES); burst(g.d.clone().multiplyScalar(R + height(g.d) + 0.8), g.d, 16, { pow: 3, s: 0.1, c: 0xffd27a, g: 5 }); gain('luck', 12)
  if (n === GNOMES) { save.extras.witch = true; save.coins += 200; ui.toast('That is all seven gnomes! 200 coins, and a witch hat under Change your look', 6500) } else ui.toast(`You found a hidden gnome! ${n} of ${GNOMES}. He gives you 25 coins`, 4600); persist(); G.hud?.()
}
function squeeze() { duck.squash = 1; sfx.quack(); splash(DUCK, 20, 1.2); if (!save.extras.snowhat) { save.extras.snowhat = true; persist(); setTimeout(() => ui.toast('QUACK. A woolly hat fell out. Find it under Change your look, Hat', 6000), 500) } else ui.toast('QUACK') }

// ---------- what is near enough to pick up ----------
export function nearby() { // returns { label, short, go }
  const m = (d) => angle(d, P.dir) * R; let best = null
  if (!P.boat) for (const n of [...drops, ...nodes]) { const q = m(n.d); if (q < 1.7 && Math.abs(n.h - P.h) < 2.2 && (!best || q < best.q)) best = { q, n } }
  if (best) { const n = best.n; return { label: `Pick up: ${ITEMS[n.id].name}`, short: 'Pick up', go: () => take(n) } }
  for (const g of gnomes || []) if (m(g.d) < 1.8 && Math.abs(height(g.d) - P.h) < 2.6) return { label: 'Say hello to the gnome', short: 'Hello', go: () => findGnome(g) }
  if (m(DUCK) < 6.5) return { label: 'Squeeze the duck', short: 'Squeeze', go: squeeze }
  if (!P.boat && !P.air && m(region.ember.dir) < 6.4 && P.h > 9 && have('emberstone')) return { label: 'Throw an ember stone into the volcano', short: 'Throw', go: () => { give('emberstone', -1); if (!save.items.emberstone) delete save.items.emberstone; const u = region.ember.dir; burst(u.clone().multiplyScalar(R + 12.6), u, 24, { pow: 7, s: 0.22, c: 0xff8a3a, g: 7 }); sfx.boom(); net.send({ t: 'offer' }) } }
  return null
}
function take(n) {
  let c = 1; if (Math.random() < 0.08 + stat('luck') * 0.03) c = 2; give(n.id, c); sfx.pick(); gain('luck', 3); ui.toast(`${ITEMS[n.id].name}${c > 1 ? ', two of them' : ''}. ${ITEMS[n.id].does || 'Sell it, or make something with it'}`, 2600); burst(n.d.clone().multiplyScalar(R + n.h + 0.4), n.d, 7, { pow: 2, l: 0.6, s: 0.07, c: 0xfff0b0 })
  drop(n); const i = drops.indexOf(n); if (i >= 0) drops.splice(i, 1); else { nodes.splice(nodes.indexOf(n), 1); if (save.picked?.e !== epoch) save.picked = { e: epoch, l: [] }; save.picked.l.push(n.key) } persist(); G.hud?.()
}
// how a thing rests when nobody holds it: tall ones have toppled over, and everything follows the slope and sinks in a little
const box = new THREE.Box3(), size = V()
function lying(n) {
  const m = new THREE.Group(), b = one(n.id); b.scale.setScalar(1.35); m.add(b); box.setFromObject(b).getSize(size); if (size.y > Math.max(size.x, size.z) * 1.25) { b.rotation.set(0, 0, 1.45); b.updateMatrixWorld(true); box.setFromObject(b) } b.position.y = -box.min.y - 0.025
  const up = slope(n.d), g = Math.max(n.h, height(n.d)); stand(m, up, 1, frame(up).Z.applyAxisAngle(up, n.turn)); m.position.copy(n.d).multiplyScalar(R + g); return m
}
export function updateForage(dt) {
  if (!gnomes) secrets(); const e = Math.floor(net.now() / EPOCH); if (e !== epoch) { epoch = e; grow(e) }
  if ((tick += dt) > 0.4) { tick = 0; for (const n of [...nodes, ...drops]) { const near = angle(n.d, P.dir) * R < 46; if (near && !n.m) { n.m = lying(n); scene.add(n.m) } else if (!near) drop(n) }
    for (const g of gnomes) g.m.visible = angle(g.d, P.dir) * R < 55; duck.g.visible = angle(DUCK, P.dir) * R < 120 }
  for (let i = drops.length - 1; i >= 0; i--) if (G.t > drops[i].until) { drop(drops[i]); drops.splice(i, 1) }
  for (const n of [...nodes, ...drops]) if (n.m) { const near = angle(n.d, P.dir) * R; if (near < 24 && Math.random() < dt * (n.until ? 3.4 : 1.5)) { const f = frame(n.d), a = Math.random() * 6.283, r = 0.1 + Math.random() * 0.22; puff(n.d.clone().multiplyScalar(R + n.h + 0.12 + Math.random() * 0.25).addScaledVector(f.X, Math.cos(a) * r).addScaledVector(f.Z, Math.sin(a) * r), n.d.clone().multiplyScalar(0.35), n.d, { l: 0.7, s: 0.055, c: 0xfff3c0 }) } }
  if (duck.g.visible) { duck.bob += dt; duck.squash = Math.max(0, duck.squash - dt * 1.8); const q = Math.sin(duck.squash * 14) * duck.squash * 0.3; duck.f.applyAxisAngle(DUCK, dt * 0.06); stand(duck.g, DUCK, R - 0.75 + Math.sin(duck.bob * 1.1) * 0.12, duck.f); duck.g.scale.set(1 + q, 1 - q, 1 + q) }
}
export const hideForage = () => { for (const n of [...nodes, ...drops]) drop(n); for (const g of gnomes || []) g.m.visible = false; if (duck) duck.g.visible = false }


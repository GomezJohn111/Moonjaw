// Slingshot, harpoon launcher and paddle. Your own screen decides whether you hit; the shared world checks it and takes the health away.
import * as THREE from 'three'
import { Builder, R, T, V, angle, clamp } from './geo.js'
import { plain } from './render.js'
import { G, P, scene } from './core.js'
import { POWERS, TOOLS } from './data.js'
import { arc, burst, flare, hitstop, nudge, puff, punch } from './fx.js'
import { one } from './assets.js'
import { height, platformAt } from './world.js'
import { flock, where } from './flock.js'
import { crowd } from './crowd.js'
import { bubbles, splash } from './splash.js'
import { net } from './net.js'
import { game, scatter } from './animals.js'
import { quarry } from './danger.js'
import { stopped } from './adrift.js'
import { sfx } from './audio.js'

const kit = (w) => TOOLS[w] || POWERS[w], long = { harpoon: 'bolt', bow: 'arrow', crossbow: 'bolt' }, orb = {}
function missile(w) { if (POWERS[w]) { const m = new THREE.Mesh((orb[w] ??= new Builder().add('ball', POWERS[w].col, T(0, 0, 0, 0, 0, 0, 0.26), { glow: true }).build()).clone(), plain); m.layers.set(1); return m } return one(long[w] || 'pebble') }
// what a blow feels like when it lands: a blink of stillness, a jolt, sparks and a crack
function impact(p, k, c = 0xfff0b8) {
  const up = p.clone().normalize(), far = clamp(1.25 - p.distanceTo(P.mid || p) / 34, 0.35, 1); hitstop(0.045 + 0.04 * k); nudge(0.65 * k * far); punch(1.8 * k * far); sfx.whack(0.55 + 0.45 * k); flare(p, 0.8 + 0.8 * k, 0.17, c, 1.4); burst(p, up, 6 + Math.round(8 * k), { pow: 5 + 2 * k, l: 0.4, s: 0.06, g: 6, c })
  for (let i = 0; i < 6; i++) { const v = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); arc(p.clone().addScaledVector(v, 0.18), p.clone().addScaledVector(v, 0.5 + Math.random() * 0.6 * k), { jag: 0, n: 1, l: 0.14, w: 0.035, c: 0xffffff }) }
}
const shots = [], UPZ = V(0, 1, 0)
const near = (a, b, p) => { const d = b.clone().sub(a), k = Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / Math.max(1e-6, d.lengthSq()))); return a.clone().addScaledVector(d, k).distanceTo(p) }
export function fire(w, from, dir, mine) {
  const K = kit(w); if (!K?.speed) return; const m = missile(w); m.position.copy(from); if (long[w]) m.quaternion.setFromUnitVectors(UPZ, dir); else m.scale.setScalar(1.25); scene.add(m)
  shots.push({ w, m, p: from.clone(), v: dir.clone().multiplyScalar(K.speed), mine, t: 0 }); POWERS[w] ? sfx.magic() : w === 'bow' ? sfx.bow() : long[w] ? sfx.harpoon() : sfx.sling()
  if (mine) { const up = from.clone().normalize(), q = from.clone().addScaledVector(dir, 0.5), k = clamp(K.dmg / 40, 0.3, 1); nudge(0.3 + 0.3 * k); punch(-1.2 - 1.6 * k); for (let i = 0; i < 7; i++) puff(q, dir.clone().multiplyScalar(2 + Math.random() * 4).add(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2)), up, { l: 0.28, s: 0.05 + 0.05 * k, grow: 0.8, c: POWERS[w] ? K.col : 0xf2ece0, glow: !!POWERS[w], drag: 4 }) }
  scatter(from.clone().normalize(), 13); if (mine) net.send({ t: 'shot', w, o: from.toArray().map((x) => +x.toFixed(2)), v: dir.toArray().map((x) => +x.toFixed(4)) })
}
// Put the cross on a bird or a person and let go: the shot allows for how far they will have moved and how far it drops.
export function aimAt(w, cam, from, ray, up) {
  const K = kit(w), o = cam.position; let to = null, bd = 9
  const look = (p, then, slack) => { const v = p.clone().sub(o), l = v.length(), a = Math.acos(Math.min(1, v.dot(ray) / l)) / slack; if (l < 80 && a < 1 && a < bd) { bd = a; to = then } }
  for (const b of flock) if (b.back <= G.now && b.b) { const p = where(b, G.now).clone(); look(p, (t) => where(b, G.now + t).clone(), 0.035 + 0.45 / p.distanceTo(o)) }
  for (const q of crowd.values()) if (q.solid) { const p = q.mid.clone(); look(p, () => p, 0.3 / p.distanceTo(o) + 0.012) }
  for (const q of prey()) look(q.p, () => q.p, (q.r * 0.8) / q.p.distanceTo(o) + 0.014)
  if (!to) { const p = o.clone().addScaledVector(ray, 45); return p.sub(from).normalize() }
  let t = 0.2, p; for (let i = 0; i < 4; i++) { p = to(t).addScaledVector(up, 0.5 * K.drop * t * t); t = p.distanceTo(from) / K.speed } return p.sub(from).normalize()
}
const prey = () => [...quarry(), ...game()] // everything alive that is not a person or a bird
export function swing() { // the paddle: whoever is in front of you, near enough
  let best = null; for (const q of crowd.values()) { if (!q.solid) continue; const d = angle(q.dir, P.dir) * R, f = q.dir.clone().sub(P.dir).normalize().dot(P.face); if (d < TOOLS.paddle.reach && (f > 0.25 || d < 0.8) && (!best || d < best.d)) best = { q, d } }
  sfx.swing(); const up = P.dir, side = V().crossVectors(P.face, up), mid = P.mid.clone().addScaledVector(up, 0.12), on = (a) => mid.clone().addScaledVector(P.face, Math.cos(a) * 1.35).addScaledVector(side, Math.sin(a) * 1.35); for (let i = 0; i < 9; i++) arc(on(1.25 - i * 0.27), on(1.25 - (i + 1) * 0.27), { jag: 0, n: 1, l: 0.09 + i * 0.013, w: 0.02 + i * 0.006, c: 0xf6fbff }) // the sweep of it hangs in the air
  P.vel.addScaledVector(P.face, 1.6); const beast = prey().map((q) => ({ q, d: q.p.distanceTo(mid) - q.r, f: q.p.clone().sub(mid).normalize().dot(P.face) })).filter((e) => e.d < TOOLS.paddle.reach - 0.5 && (e.f > 0.2 || e.d < 0)).sort((a, b) => a.d - b.d)[0]
  if (beast && (!best || beast.d < best.d)) { beast.q.hit(TOOLS.paddle.dmg, P.dir); return impact(beast.q.p.clone().lerp(mid, 0.3), 0.9) } stopped(mid, mid.clone().addScaledVector(P.face, 1.5), P.face.clone().multiplyScalar(20)); if (best) { net.send({ t: 'hit', to: best.q.id, w: 'paddle' }); impact(best.q.mid.clone().lerp(P.mid, 0.25), 0.9) }
}
export function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], a = s.p.clone(), up = a.clone().normalize(), K = kit(s.w); if (POWERS[s.w]) puff(s.p, V(), up, { l: 0.45, s: 0.2, c: K.col }); s.t += dt; s.v.addScaledVector(up, -K.drop * dt); s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p); if (long[s.w]) s.m.quaternion.setFromUnitVectors(UPZ, s.v.clone().normalize()); else s.m.rotateX(dt * 14)
    let done = s.t > 3
    if (s.mine) {
      for (const b of flock) if (b.back <= G.now && b.p.distanceToSquared(s.p) < 40 && near(a, s.p, where(b, G.now)) < 0.5 + b.kind.size * 0.32) { b.back = G.now + 2; net.send({ t: 'bird', i: b.i }); impact(s.p, 0.45); burst(s.p, up, 12, { pow: 2.4, l: 1.3, s: 0.07, g: 1.6, c: 0xf6f2ea, glow: false, drag: 3 }); done = true; break } // the world confirms and says who gets it
      if (!done) for (const q of crowd.values()) if (q.solid && near(a, s.p, q.mid) < 0.72) { net.send({ t: 'hit', to: q.id, w: s.w }); impact(s.p, clamp(K.dmg / 40, 0.35, 1)); done = true; break }
      if (!done) for (const q of prey()) if (q.p.distanceToSquared(s.p) < 90 && near(a, s.p, q.p) < q.r + 0.12) { q.hit(K.dmg || 10, a.clone().normalize()); impact(s.p, clamp(K.dmg / 40, 0.35, 1)); done = true; break }
    } else if (near(a, s.p, P.mid || a.clone().multiplyScalar(2)) < 0.6) done = true
    if (!done && (stopped(a, s.p, s.v) || G.bump?.(a, s.p))) done = true
    if (!done) { const d = s.p.clone().normalize(), r = s.p.length() - R, g = platformAt(d)?.h ?? height(d); if (long[s.w] && g < -0.6 && r < 0 && r > Math.max(g, -3.2)) { if (!s.wet) { s.wet = true; splash(d, 14, 0.9); sfx.plop() } s.v.multiplyScalar(Math.exp(-1.6 * dt)); bubbles(d, r, 1) } // bolts and arrows go on a little way under water
      else if (r < Math.max(g, 0)) { done = true; if (s.wet) { /* spent */ } else if (g < 0) { splash(d, long[s.w] ? 14 : 7, long[s.w] ? 0.9 : 0.55); sfx.plop() } else sfx.tick(); if (g >= 0) G.struck?.(d, r) } }
    if (done && POWERS[s.w]) burst(s.p, up, 14, { pow: 5, s: 0.16, c: K.col, g: 5, l: 0.7 })
    if (done) { scene.remove(s.m); s.m.geometry.dispose(); shots.splice(i, 1) }
  }
}
export { THREE }

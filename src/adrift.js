// Things that give way: buoys and flags on floats bob and drift when something pushes them. Lanterns, crates and barrels break when a shot hits them, and are mended a little later.
import * as THREE from 'three'
import { R, T, V, angle, clamp, frame, lerp, offset } from './geo.js'
import { G, P, at, flat, scene, step } from './core.js'
import { one, parts } from './assets.js'
import { around, buoys, fragile, height, lamps } from './world.js'
import { stand } from './actors.js'
import { boats } from './boats.js'
import { ring, splash } from './splash.js'
import { arc, burst, flare, puff } from './fx.js'
import { sfx } from './audio.js'

export const floats = []; let all = null
export function floatAt(g, d, { r = 0.5, o = 0, tall = 1.2, up = 0 } = {}) { const q = { g, home: d.clone(), d: d.clone(), v: V(), r, o, tall, up, tilt: V(), f: frame(d).Z.clone(), spin: 0, wet: 0 }; floats.push(q); return q }
export function haul(q) { const i = floats.indexOf(q); if (i >= 0) floats.splice(i, 1) }
const headless = (n) => { const p = parts[n], I = p.geo.index, keep = []; for (let i = 0; i < I.count; i += 3) if (p.cls[I.getX(i)] !== 5) keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); return keep }
export function buildAdrift(group) {
  all = group
  for (const [d, n] of buoys) { const g = new THREE.Group(); g.add(one('buoy')); g.m = g.children[0]; g.rotation.y = n; all.add(g); const q = floatAt(g, d, { o: n * 1.7, r: 0.5 }); q.lamp = { p: at(d, 1.1), reach: 7 }; lamps.push(q.lamp) }
  for (const q of fragile) wrap(q)
}
function wrap(q) { q.m = one(q.n, q.tint); q.m.applyMatrix4(q.M); q.whole = q.m.geometry.index; q.mid = V(0, q.n === 'lamp' ? 2.7 : 0.3, 0).applyMatrix4(q.M); q.until = 0; all.add(q.m) }
export function addFragile(q) { fragile.push(q); wrap(q) }
// something at p, r wide, moving at v: whatever floats there is shoved out of its way
const A = V(), B = V()
function shove(q, d, r, v, dt) { const m = angle(q.d, d) * R; if (m > r + q.r) return false; A.copy(q.d).sub(d); if (A.lengthSq() < 1e-10) A.copy(q.f); flat(A, q.d); q.v.addScaledVector(A, (r + q.r - m) * 9 * Math.min(1, dt * 12) + Math.min(6, v) * dt * 5); q.spin += (Math.random() - 0.5) * 2 * dt * v; if (q.wet < G.t) { q.wet = G.t + 0.5; splash(q.d, 6, 0.6); ring(q.d, 0.7); if (v > 2) sfx.thud() } return true }
export function updateAdrift(dt) {
  const t = G.t
  for (const q of floats) {
    const m = angle(q.home, P.dir) * R; q.g.visible = m < 95; if (m > 95) { if (q.d !== q.home) q.d.copy(q.home); continue }
    if (P.swim && !P.boat && Math.abs(P.h + 0.8) < 1.6) shove(q, P.dir, 0.34, P.speed, dt)
    for (const b of boats) if (!b.off && angle(b.dir, q.d) * R < 3.4) for (const k of [-1.15, 0, 1.15]) if (shove(q, step(b.dir, b.face, k), 0.7, Math.abs(b.v), dt)) break
    A.copy(q.home).sub(q.d).multiplyScalar(R); q.v.addScaledVector(A, 0.5 * dt).multiplyScalar(Math.exp(-0.75 * dt)); flat2(q.v, q.d); const l = q.v.length() // its anchor chain pulls it home again
    if (l > 0.01) { const nd = step(q.d, B.copy(q.v).divideScalar(l), l * dt); if (height(nd) < -0.6) q.d.copy(nd); else q.v.multiplyScalar(-0.3) }
    q.tilt.lerp(q.v, 1 - Math.exp(-3 * dt)); q.spin *= Math.exp(-0.8 * dt); q.f.applyAxisAngle(q.d, q.spin * dt); flat(q.f, q.d)
    stand(q.g, q.d, R + q.up - 0.05 + Math.sin(t * 1.5 + q.o) * 0.08, q.f); const X = B.crossVectors(q.d, q.f); q.g.rotateX(clamp(q.tilt.dot(q.f) * 0.16, -0.7, 0.7) + Math.sin(t * 1.1 + q.o) * 0.05); q.g.rotateZ(clamp(-q.tilt.dot(X) * 0.16, -0.7, 0.7) + Math.sin(t * 0.9 + q.o * 2) * 0.05)
    if (q.lamp) q.lamp.p.copy(q.d).multiplyScalar(R + 1.1)
  }
  for (const q of fragile) { q.m.visible = !q.gone && angle(q.d, P.dir) * R < 95; if (q.until && t > q.until && (!P.mid || q.mid.distanceTo(P.mid) > 2.5)) mend(q) }
}
const flat2 = (v, up) => v.addScaledVector(up, -v.dot(up))
function mend(q) { q.until = 0; q.gone = false; q.m.geometry.setIndex(q.whole); if (q.lamp) q.lamp.p.copy(q.lampAt); if (q.c.r0) { q.c.r = q.c.r0; q.c.r0 = 0 } if (angle(q.d, P.dir) * R < 40) burst(q.mid, q.d, 14, { pow: 1.6, l: 0.8, s: 0.07, c: 0xffe9a0 }) }
function smash(q, v) {
  const up = q.d; if (q.n === 'lamp') { // the glass goes, the light goes out, the post stays
    q.until = G.t + 60; q.m.geometry.setIndex((q.bare ??= headless('lamp'))); q.lampAt ??= q.lamp.p.clone(); q.lamp.p.set(0, 0, 0); sfx.glass(); flare(q.mid, 1.6, 0.25, 0xffdf9a, 1.6)
    for (let i = 0; i < 22; i++) puff(q.mid, V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5).addScaledVector(v, 0.05).addScaledVector(up, 1.5), up, { l: 0.9 + Math.random() * 0.5, s: 0.03 + Math.random() * 0.06, g: 11, c: i % 3 ? 0xfff0c0 : 0xffc86a }); for (let i = 0; i < 4; i++) arc(q.mid, q.mid.clone().add(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)), { l: 0.2, w: 0.02, c: 0xffe9a0 })
  } else { q.until = G.t + 75; q.gone = true; q.c.r0 = q.c.r; q.c.r = -9; sfx.crack(); for (let i = 0; i < 26; i++) puff(q.mid, V(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).multiplyScalar(6).addScaledVector(v, 0.06).addScaledVector(up, 2.4), up, { l: 0.8 + Math.random() * 0.6, s: 0.06 + Math.random() * 0.13, g: 13, c: i % 3 ? 0xa8733f : 0x6b4329, glow: false }) }
}
const near = (a, b, p) => { const d = b.clone().sub(a), k = clamp(p.clone().sub(a).dot(d) / Math.max(1e-6, d.lengthSq())); return a.clone().addScaledVector(d, k).distanceTo(p) }
// a shot flew from a to b at speed v. Does anything stop it?
export function stopped(a, b, v) {
  const d = b.clone().normalize(), h = b.length() - R
  for (const q of fragile) if (!q.until && q.mid.distanceToSquared(b) < 60 && near(a, b, q.mid) < (q.n === 'lamp' ? 0.45 : 0.62)) { smash(q, v); return 'break' }
  for (const q of floats) if (q.g.visible && angle(q.d, d) * R < 5 && near(a, b, at(q.d, q.up + q.tall * 0.4)) < q.r + 0.35) { q.v.addScaledVector(flat2(v.clone(), q.d), 0.07); q.spin += (Math.random() - 0.5) * 5; splash(q.d, 10, 0.9); sfx.thud(); return 'float' }
  for (const c of around(d)) { const m = angle(c.d, d) * R; if (m > Math.max(c.r, c.cr * 0.85)) continue; if (c.c ? b.distanceTo(c.c) < c.cr * 0.85 || (m < c.r && h < c.c.length() - R) : m < c.r && h < (c.y ?? height(c.d) + 2.6)) { sfx.tick(); burst(b, d, 6, { pow: 2.2, l: 0.4, s: 0.05, g: 8, c: 0xb89a78, glow: false }); return 'wall' } }
  return ''
}

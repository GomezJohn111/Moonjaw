// Slingshot, harpoon launcher and paddle. Your own screen decides whether you hit; the shared world checks it and takes the health away.
import * as THREE from 'three'
import { R, V, angle } from './geo.js'
import { G, P, scene } from './core.js'
import { TOOLS } from './data.js'
import { one } from './assets.js'
import { height, platformAt } from './world.js'
import { flock, where } from './flock.js'
import { crowd } from './crowd.js'
import { splash } from './splash.js'
import { net } from './net.js'
import { sfx } from './audio.js'

const shots = [], UPZ = V(0, 1, 0)
const near = (a, b, p) => { const d = b.clone().sub(a), k = Math.min(1, Math.max(0, p.clone().sub(a).dot(d) / Math.max(1e-6, d.lengthSq()))); return a.clone().addScaledVector(d, k).distanceTo(p) }
export function fire(w, from, dir, mine) {
  const T = TOOLS[w], m = one(w === 'harpoon' ? 'bolt' : 'pebble'); m.position.copy(from); if (w === 'harpoon') m.quaternion.setFromUnitVectors(UPZ, dir); else m.scale.setScalar(1.25); scene.add(m)
  shots.push({ w, m, p: from.clone(), v: dir.clone().multiplyScalar(T.speed), mine, t: 0 }); w === 'harpoon' ? sfx.harpoon() : sfx.sling()
  if (mine) net.send({ t: 'shot', w, o: from.toArray().map((x) => +x.toFixed(2)), v: dir.toArray().map((x) => +x.toFixed(4)) })
}
// Put the cross on a bird or a person and let go: the shot allows for how far they will have moved and how far it drops.
export function aimAt(w, cam, from, ray, up) {
  const T = TOOLS[w], o = cam.position; let to = null, bd = 9
  const look = (p, then, slack) => { const v = p.clone().sub(o), l = v.length(), a = Math.acos(Math.min(1, v.dot(ray) / l)) / slack; if (l < 80 && a < 1 && a < bd) { bd = a; to = then } }
  for (const b of flock) if (b.back <= G.now && b.b) { const p = where(b, G.now).clone(); look(p, (t) => where(b, G.now + t).clone(), 0.035 + 0.45 / p.distanceTo(o)) }
  for (const q of crowd.values()) if (q.solid) { const p = q.mid.clone(); look(p, () => p, 0.3 / p.distanceTo(o) + 0.012) }
  if (!to) { const p = o.clone().addScaledVector(ray, 45); return p.sub(from).normalize() }
  let t = 0.2, p; for (let i = 0; i < 4; i++) { p = to(t).addScaledVector(up, 0.5 * T.drop * t * t); t = p.distanceTo(from) / T.speed } return p.sub(from).normalize()
}
export function swing() { // the paddle: whoever is in front of you, near enough
  let best = null; for (const q of crowd.values()) { if (!q.solid) continue; const d = angle(q.dir, P.dir) * R, f = q.dir.clone().sub(P.dir).normalize().dot(P.face); if (d < TOOLS.paddle.reach && (f > 0.25 || d < 0.8) && (!best || d < best.d)) best = { q, d } }
  sfx.swing(); if (best) { net.send({ t: 'hit', to: best.q.id, w: 'paddle' }); sfx.hit() }
}
export function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], a = s.p.clone(), up = a.clone().normalize(), T = TOOLS[s.w]; s.t += dt; s.v.addScaledVector(up, -T.drop * dt); s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p); if (s.w === 'harpoon') s.m.quaternion.setFromUnitVectors(UPZ, s.v.clone().normalize()); else s.m.rotateX(dt * 14)
    let done = s.t > 3
    if (s.mine) {
      for (const b of flock) if (b.back <= G.now && b.p.distanceToSquared(s.p) < 40 && near(a, s.p, where(b, G.now)) < 0.5 + b.kind.size * 0.32) { b.back = G.now + 2; net.send({ t: 'bird', i: b.i }); sfx.hit(); done = true; break } // the world confirms and says who gets it
      if (!done) for (const q of crowd.values()) if (q.solid && near(a, s.p, q.mid) < 0.72) { net.send({ t: 'hit', to: q.id, w: s.w }); sfx.hit(); done = true; break }
    } else if (near(a, s.p, P.mid || a.clone().multiplyScalar(2)) < 0.6) done = true
    if (!done) { const d = s.p.clone().normalize(), r = s.p.length() - R, g = platformAt(d)?.h ?? height(d); if (r < Math.max(g, 0)) { done = true; if (g < 0) { splash(d, s.w === 'harpoon' ? 14 : 7, s.w === 'harpoon' ? 0.9 : 0.55); sfx.plop() } else sfx.tick() } }
    if (done) { scene.remove(s.m); s.m.geometry.dispose(); shots.splice(i, 1) }
  }
}
export { THREE }

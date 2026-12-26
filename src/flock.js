// Birds. Where each one is depends only on the shared clock, so everybody sees the same bird in the same place.
import * as THREE from 'three'
import { R, V, clamp, frame, lerp, ll, offset, rng, smooth } from './geo.js'
import { at, scene } from './core.js'
import { BIRDS } from './data.js'
import { height, region } from './world.js'
import { bird, flap } from './actors.js'
import { ring, splash } from './splash.js'
import { sfx } from './audio.js'

export const flock = [], falling = []; const SEA = [ll(22, -34), ll(-16, -14), ll(-28, 8)]
export function buildFlock() {
  const r = rng(23)
  for (const kind of BIRDS) for (let n = 0; n < kind.n; n++) {
    const id = kind.at[n % kind.at.length], base = id === 'open' ? SEA[n % 3] : region[id].dir, far = id === 'ember' ? 0 : 8 + r() * 26, a = r() * 6.28, c = offset(base, Math.cos(a) * far, Math.sin(a) * far), rad = lerp(...kind.rad, r()), f = frame(c)
    let top = 0; for (let i = 0; i < 12; i++) top = Math.max(top, height(offset(c, Math.cos(i / 1.91) * rad, Math.sin(i / 1.91) * rad))); if (id === 'ember') top = 8
    flock.push({ i: flock.length, kind, c, X: f.X, Z: f.Z, Y: f.Y, rad, h: top + lerp(...kind.h, r()), o: r() * 6.28, way: r() < 0.5 ? -1 : 1, back: 0, b: null, p: V(), z: V() })
  }
}
const fr = new THREE.Matrix4(), X = V()
const dip = (b, t) => { const k = Math.sin(t * 0.17 + b.o * 5); return k > 0.8 ? smooth(0.8, 1, k) * (b.h - 1.6) * 0.62 : 0 } // now and then one swoops low
export function where(b, t) { const a = (t * b.kind.v / b.rad) * b.way + b.o, w = 1 + 0.14 * Math.sin(a * 2 + b.o); b.p.copy(b.c).multiplyScalar(R + b.h - dip(b, t) + Math.sin(t * 0.6 + b.o) * 0.5).addScaledVector(b.X, Math.cos(a) * b.rad * w).addScaledVector(b.Z, Math.sin(a) * b.rad * w); b.z.copy(b.X).multiplyScalar(-Math.sin(a) * b.way).addScaledVector(b.Z, Math.cos(a) * b.way); return b.p }
export function updateFlock(dt, now, eye) {
  for (const b of flock) {
    where(b, now); const near = b.p.distanceTo(eye) < 120 && b.back <= now; if (near && !b.b) { b.b = bird(b.kind.id); b.b.g.scale.setScalar(b.kind.size); scene.add(b.b.g) } if (!b.b) continue; b.b.g.visible = near; if (!near) continue
    // beat for a while, then glide; the beat eases in and out
    const effort = Math.max(smooth(-0.35, 0.5, Math.sin(now * 0.8 + b.o)), dip(b, now) > dip(b, now + 0.3) + 0.05 ? 1 : 0), ride = flap(b.b, dt * (b.kind.size > 1.3 ? 0.7 : 1.1), effort), g = b.b.g
    g.quaternion.setFromRotationMatrix(fr.makeBasis(X.copy(b.Y).cross(b.z), b.Y, b.z)); g.rotateZ(b.way * (0.3 + Math.sin(now * 0.5 + b.o) * 0.12)); g.rotateX(-0.12 * effort - clamp((dip(b, now) - dip(b, now + 0.2)) / 0.2 / b.kind.v, -0.7, 0.7)); g.position.copy(b.p).addScaledVector(b.Y, ride * b.kind.size)
  }
  for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.t += dt; const up = f.g.position.clone().normalize(); f.v.addScaledVector(up, -9 * dt); f.g.position.addScaledVector(f.v, dt); f.g.rotateX(dt * 5); f.g.rotateZ(dt * 3); const h = height(up), r = f.g.position.length() - R; if (r < Math.max(h, 0) + 0.15 || f.t > 8) { if (h < 0) { splash(up, 16, 1); sfx.splash() } else sfx.thud(); scene.remove(f.g); falling.splice(i, 1) } }
}
export function shootDown(i, back, now) { const b = flock[i]; b.back = back; if (!b.b?.g.visible) return; const f = bird(b.kind.id); f.g.scale.setScalar(b.kind.size); f.g.position.copy(b.b.g.position); f.g.quaternion.copy(b.b.g.quaternion); f.wings.forEach((w) => { w.inner.rotation.z = w.s * 0.9; w.outer.rotation.z = w.s * 0.5 }); scene.add(f.g); b.b.g.visible = false; falling.push({ g: f.g, v: b.z.clone().multiplyScalar(b.kind.v * 0.5).addScaledVector(b.Y, 1.5), t: 0 }); void now }
export { at, ring }

// Everything water does when something touches it: spreading rings, droplets and the white crown of a big splash.
import * as THREE from 'three'
import { R, Builder, T, frame } from './geo.js'
import { U, plain, spray } from './render.js'
import { scene } from './core.js'
import { burst } from './fx.js'
import { LAVA, level, molten } from './world.js'

const N = 260, drops = [], M4 = new THREE.Matrix4(); let dm, crowns = [], slot = 0
export function buildSplash() {
  dm = new THREE.InstancedMesh(new Builder().add('ball', 0xf4fbff, T(0, 0, 0, 0, 0, 0, 0.045)).build(), plain, N); dm.frustumCulled = false; dm.layers.set(1); scene.add(dm)
  const g = new THREE.CylinderGeometry(0.62, 0.34, 1, 22, 6, true).translate(0, 0.5, 0), n = g.attributes.position.count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) k[i * 3] = g.attributes.position.getY(i)
  g.setAttribute('aTint', new THREE.BufferAttribute(k, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
  crowns = Array.from({ length: 5 }, () => { const mt = spray.clone(); for (const u in U) mt.uniforms[u] = U[u]; const m = new THREE.Mesh(g, mt); m.layers.set(1); m.renderOrder = 7; m.visible = false; scene.add(m); return { m, t: 9, s: 1 } })
}
export function ring(dir, k = 0.5) { if (molten(dir) || level(dir) > 1) return; const i = slot++ % 14; U.uRip.value[i].set(dir.x * R, dir.y * R, dir.z * R, U.uTime.value); U.uRipA.value[i] = Math.min(1.2, k) }
export function bubbles(dir, h, n) { const f = frame(dir); for (let i = 0; i < n && drops.length < N; i++) { const a = Math.random() * 6.28, s = Math.random() * 0.35; drops.push({ p: dir.clone().multiplyScalar(R + h + (Math.random() - 0.5) * 0.4).addScaledVector(f.X, Math.cos(a) * s).addScaledVector(f.Z, Math.sin(a) * s), v: dir.clone().multiplyScalar(0.9 + Math.random() * 0.9), up: dir.clone(), l: 0.5 + Math.random() * 0.5, air: 1 }) } }
export const drip = (p, v, up, l, s = 1) => { if (drops.length < N) drops.push({ p, v, up, l, s }) } // one drop, thrown however you like
export function splash(dir, n = 14, pow = 1, h = 0) {
  if (molten(dir)) return burst(dir.clone().multiplyScalar(R + LAVA + 0.1), dir, Math.min(30, n), { pow: 2.4 + pow * 2, s: 0.08 + pow * 0.07, c: 0xff7a2a, g: 9, l: 0.9 }) // lava throws sparks
  h += level(dir); const f = frame(dir); if (h < 0.3) ring(dir, 0.25 + pow * 0.45)
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (0.6 + Math.random() * 1.4) * pow; if (drops.length < N) drops.push({ p: dir.clone().multiplyScalar(R + h), v: f.X.clone().multiplyScalar(Math.cos(a) * s).addScaledVector(f.Z, Math.sin(a) * s).addScaledVector(dir, (2 + Math.random() * 2.4) * pow), up: dir.clone(), l: 0.9 }) }
  if (pow >= 0.9 && h < 0.3) { const c = crowns.reduce((a, b) => (b.t > a.t ? b : a)); c.t = 0; c.s = pow; c.m.position.copy(dir).multiplyScalar(R - 0.06); c.m.quaternion.setFromUnitVectors(UP, dir) }
}
const UP = new THREE.Vector3(0, 1, 0)
export function updateSplash(dt) {
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; if (d.air) { d.p.addScaledVector(d.v, dt); if (d.p.length() > R - 0.05) drops.splice(i, 1); continue } d.l -= dt; d.v.addScaledVector(d.up, -9 * dt); d.p.addScaledVector(d.v, dt); if (d.l <= 0) drops.splice(i, 1) }
  dm.count = drops.length; drops.forEach((d, i) => dm.setMatrixAt(i, M4.makeScale(...Array(3).fill((d.l + 0.4) * (d.s || 1))).setPosition(d.p))); dm.instanceMatrix.needsUpdate = true
  for (const c of crowns) { c.t += dt; const k = c.t / (0.45 + c.s * 0.2); c.m.visible = k < 1; if (k < 1) { const w = c.s * (0.45 + k * 0.95), h = c.s * 0.95 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88)); c.m.scale.set(w, Math.max(0.02, h), w); c.m.material.uniforms.uAge.value = k } }
}

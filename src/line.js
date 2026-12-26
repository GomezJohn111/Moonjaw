// Fishing lines and floats, for you and for everybody else.
import * as THREE from 'three'
import { V, Builder, T } from './geo.js'
import { plain, thread } from './render.js'
import { cam, scene } from './core.js'

const LN = 18; let floatG
export function floater() {
  floatG ??= new Builder().add('sph', (p) => p.y > 0 ? 0xe4503f : 0xffffff, T(0, 0.03, 0, 0, 0, 0, 0.12)).add('cyl', 0x2b2f4d, T(0, 0.19, 0, 0, 0, 0, 0.015, 0.14, 0.015)).build()
  const m = new THREE.Mesh(floatG, plain); m.visible = false; scene.add(m); return m
}
export function ribbon() {
  const g = new THREE.BufferGeometry(), p = new Float32Array(LN * 6), li = []; for (let i = 0; i < LN - 1; i++) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(LN * 6).fill(0.5), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(LN * 6).fill(0.98), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(LN * 4), 2)); g.setIndex(li)
  const m = new THREE.Mesh(g, thread); m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m); return m
}
const p = V(), s = V(), dir = V()
export function hang(line, a, b, up, sag) { // a: the tip of the rod, b: the top of the float
  const at = line.geometry.attributes.position, lp = at.array; dir.copy(b).sub(a)
  for (let i = 0; i < LN; i++) { const k = i / (LN - 1); p.lerpVectors(a, b, k).addScaledVector(up, -Math.sin(k * Math.PI) * sag * 0.5); s.copy(p).sub(cam.position); const w = 0.0011 * s.length() + 0.002; s.cross(dir).normalize().multiplyScalar(w); const j = i * 6; lp[j] = p.x + s.x; lp[j + 1] = p.y + s.y; lp[j + 2] = p.z + s.z; lp[j + 3] = p.x - s.x; lp[j + 4] = p.y - s.y; lp[j + 5] = p.z - s.z }
  at.needsUpdate = true
}

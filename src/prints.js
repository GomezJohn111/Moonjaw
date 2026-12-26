// Footsteps: how each kind of ground sounds, what flies up from it, and the prints that stay behind in snow, sand and mud.
import * as THREE from 'three'
import { R, V, clamp } from './geo.js'
import { G, scene, step } from './core.js'
import { print } from './render.js'
import { slope, soil } from './world.js'
import { puff } from './fx.js'
import { splash } from './splash.js'
import { sfx } from './audio.js'

const N = 460, KINDS = { snow: [0, 75], sand: [1, 34], mud: [2, 50], damp: [3, 9] }, born = new Float32Array(N).fill(-999), life = new Float32Array(N).fill(1), M = new THREE.Matrix4(), Q = new THREE.Matrix4(), X = V(), Z = V(), col = new THREE.Color(); let m, next = 0, tick = 0
export function buildPrints() {
  const g = new THREE.PlaneGeometry(0.27, 0.47).rotateX(-Math.PI / 2); g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(8), 2))
  m = new THREE.InstancedMesh(g, print, N); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 1; for (let i = 0; i < N; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, col.setRGB(0, 0, 0)) } scene.add(m)
}
function press(kind, d, face, side, h, size) {
  X.crossVectors(d, face).multiplyScalar(-side * 0.14); const p = d.clone().multiplyScalar(R).add(X).normalize(), n = kind === 'damp' ? p.clone() : slope(p); Z.copy(face).addScaledVector(n, -face.dot(n)).normalize(); X.crossVectors(n, Z)
  const i = next++ % N; M.makeBasis(X, n, Z).setPosition(p.multiplyScalar(R + h + 0.035)); m.setMatrixAt(i, M.multiply(Q.makeScale(size, 1, size))); born[i] = G.t; life[i] = KINDS[kind][1]; m.setColorAt(i, col.setRGB(KINDS[kind][0] / 8, 1, 0)); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
}
export function updatePrints(dt) { // they fade as wind and water smooth them over
  if ((tick += dt) < 0.25) return; tick = 0; let any = false; const c = m.instanceColor.array; for (let i = 0; i < N; i++) { const k = c[i * 3 + 1]; if (!k) continue; any = true; c[i * 3 + 1] = clamp((1 - (G.t - born[i]) / life[i]) * 2.2) } if (any) m.instanceColor.needsUpdate = true
}
// what is under somebody's feet. g: what world.footing() said, if it is known
export const under = (d, h, g, room) => (room || g?.wood ? 'wood' : g?.stone ? 'stone' : h < -0.06 ? 'water' : soil(d))
// one foot comes down. side: -1 left, 1 right. vol: how loud it is from where you are. damp: how wet the person is
export function tread(d, face, side, { h, on, speed = 4, vol = 1, damp = 0, size = 1, room = false }) {
  const run = speed > 5.6; if (vol > 0.04) sfx.step(on, vol * (run ? 1.2 : 0.95)); if (on === 'water') { if (vol > 0.25) splash(step(d, face, 0.2), h < -0.45 ? 2 : 5, 0.45); return } if (room) return
  if (KINDS[on] && on !== 'damp') press(on, d, face, side, h, size); else if (damp > 0.25 && (on === 'wood' || on === 'stone')) press('damp', d, face, side, h, size)
  const n = run ? { sand: 3, snow: 4, mud: 2, stone: 1 }[on] || 0 : on === 'snow' ? 1 : 0; for (let i = 0; i < n; i++) puff(d.clone().multiplyScalar(R + h + 0.05), face.clone().multiplyScalar(-0.5 - Math.random()).addScaledVector(d, 0.7 + Math.random() * 1.1), d, { l: 0.5, s: 0.07, grow: on === 'mud' ? 0 : 0.12, g: 4, c: { sand: 0xe6cfa0, snow: 0xffffff, mud: 0x5a4630, stone: 0xb0a498 }[on], glow: false })
}
export function land(d, face, drop, o) { const v = clamp(drop / 7.5, 0.6, 1.5); sfx.land(o.on, v); if (o.room || o.on === 'water') return; for (const s of [-1, 1]) if (KINDS[o.on]) press(o.on, d, face, s, o.h, 1.05); if (drop > 5.5) for (let i = 0; i < 7; i++) puff(d.clone().multiplyScalar(R + o.h + 0.05), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3).addScaledVector(d, 0.6), d, { l: 0.55, s: 0.09, grow: 0.2, g: 2, c: { snow: 0xffffff, sand: 0xe6cfa0, mud: 0x5a4630 }[o.on] || 0xc8bca8, glow: false }) }

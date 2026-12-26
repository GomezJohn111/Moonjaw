// Inside the houses. A room sits at its house's spot on the planet with the rest of the world hidden around it.
import * as THREE from 'three'
import { R, V, clamp } from './geo.js'
import { P, flat, rr, save, scene } from './core.js'
import { U } from './render.js'
import { one } from './assets.js'
import { fishMesh } from './actors.js'
import { FISH } from './data.js'
import { height } from './world.js'

const HX = 3.5, HZ = 3, PI = Math.PI
// [model, x, z, turn, colours, half width, half depth, height]   back wall is -z, the door is +z
export const ROOMS = {
  shop: { name: "Marlow's shop", paint: { 1: 0xe8cf9c, 3: 0xf6ead2, 4: 0x3f7f96 }, put: [['counter', 0, -1.3, 0, 0, 1.25, 0.35], ['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['shelf', 0, -2.75, 0, 0, 1, 0.25], ['shelf', 2.35, -2.75, 0, 0, 1, 0.25], ['shelf', 3.25, 0.3, -PI / 2, 0, 0.25, 1], ['rug', 0, 1, 0, { 1: 0xb8503c, 2: 0xe8c878 }], ['stove', -3, 0.6, PI / 2, 0, 0.42, 0.42]], use: [{ x: 0, z: -0.6, r: 1.5, id: 'store', label: 'See what is for trade', short: 'Trade' }] },
  home: { name: 'Your house', paint: { 1: 0xe89c80, 3: 0xf6ead2, 4: 0xe0b04a }, home: true, put: [['bed', -2.6, -1.8, 0, { 2: 0x4a8a9a }, 0.62, 1.05], ['table', 1.7, -0.4, 0.05, 0, 0.8, 0.5], ['chair', 0.6, -0.4, -PI / 2, 0, 0.26, 0.26], ['chair', 2.85, -0.3, PI / 2, 0, 0.26, 0.26], ['stove', 2.9, -2.4, -0.5, 0, 0.42, 0.42], ['rug', -0.6, 0.9, 0.2, { 1: 0x3f6f90, 2: 0xf0dcb0 }], ['mirror', -3.42, 0.9, PI / 2, 0, 0, 0, 1.3], ['tank', 0.9, -2.72, 0, 0, 0.6, 0.3]], use: [{ x: -2.9, z: 0.9, r: 1.2, id: 'style', label: 'Look in the mirror', short: 'Mirror' }] },
  ines: { name: "Ines's house", paint: { 1: 0x9cc8bc, 3: 0xfaf2e2, 4: 0xb84a38 }, put: [['bed', 2.6, -1.8, 0, { 2: 0xd8604c }, 0.62, 1.05], ['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['shelf', -0.3, -2.75, 0, 0, 1, 0.25], ['table', -1.4, 0, 0, 0, 0.8, 0.5], ['chair', -1.4, 0.8, PI, 0, 0.26, 0.26], ['rug', 1, 0.8, 0, { 1: 0xe0a850, 2: 0x3a7a8c }], ['stove', -3, 1.6, PI / 2, 0, 0.42, 0.42]], use: [] },
  yuki: { name: "Yuki's cabin", paint: { 1: 0xb0745a, 3: 0x6a4434, 4: 0x3f5f80 }, put: [['stove', 0, -2.4, 0, 0, 0.42, 0.42], ['bed', -2.6, -1.8, 0, { 2: 0x7a5cc0 }, 0.62, 1.05], ['shelf', 2.35, -2.75, 0, 0, 1, 0.25], ['rug', 0, -0.4, 0, { 1: 0x7a8cc0, 2: 0xf4f0ea }], ['table', 2.3, 0.2, PI / 2, 0, 0.5, 0.8], ['chair', 1.4, 0.2, -PI / 2, 0, 0.26, 0.26]], use: [] },
  tavi: { name: "Tavi's hut", paint: { 1: 0xe8d4a0, 3: 0xb08850, 4: 0x2f9a86 }, put: [['tank', -2.6, -2.7, 0, 0, 0.6, 0.3], ['tank', -1.2, -2.7, 0, 0, 0.6, 0.3], ['bed', 2.6, -1.8, 0, { 2: 0xf0a040 }, 0.62, 1.05], ['table', -1.8, 0.4, 0, 0, 0.8, 0.5], ['chair', -1.8, 1.2, PI, 0, 0.26, 0.26], ['rug', 0.8, 0.6, 0, { 1: 0x2fa89a, 2: 0xf6c860 }], ['shelf', 0.7, -2.75, 0, 0, 1, 0.25]], use: [] },
}
const M4 = new THREE.Matrix4()
export function enter(door) {
  const def = ROOMS[door.room], Y = door.at.clone(), Z = flat(door.out.clone(), Y), X = V().crossVectors(Y, Z), h = height(Y) + 0.4, g = new THREE.Group()
  g.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); g.position.copy(Y).multiplyScalar(R + h)
  const shell = one('room', def.paint); shell.layers.set(1); g.add(shell); const add = (n, x, y, z, turn, tint) => { const m = one(n, tint || undefined); m.position.set(x, y, z); m.rotation.y = turn; g.add(m); return m }
  for (const [n, x, z, turn, tint, , , y] of def.put) add(n, x, y || 0, z, turn, tint)
  if (def.home) { // your four biggest catches, mounted on the walls
    const best = FISH.filter((f) => save.log[f.id]).sort((a, b) => b.rare - a.rare || save.log[b.id].best - save.log[a.id].best).slice(0, 4), wall = [[-1.25, 2.55, -2.9, 0], [1.3, 2.55, -2.9, 0], [3.38, 1.7, -0.6, -PI / 2], [3.38, 1.7, 1.2, -PI / 2]]
    best.forEach((f, i) => { const [x, y, z, r] = wall[i]; add('plaque', x, y, z, r); const m = fishMesh(f); m.scale.setScalar(0.92 / (2.6 * f.shape[0])); const o = new THREE.Group(); o.rotation.y = r + PI / 2; o.position.set(x + Math.sin(r) * 0.12, y + 0.02, z + Math.cos(r) * 0.12); o.add(m); g.add(o) })
  }
  scene.add(g); U.uInside.value = 1; rr.r.setClearColor(0x120d0c, 1)
  const room = { id: door.room, def, g, X, Y, Z, h, door }; P.room = room; P.dir.copy(from(room, 0, HZ - 0.7)); P.h = floor(room, P.dir); P.face.copy(Z).negate(); P.vel.set(0, 0, 0); return room
}
export function exit() { const r = P.room; scene.remove(r.g); r.g.traverse((o) => o.geometry?.dispose()); P.room = null; U.uInside.value = 0; rr.r.setClearColor(0x000000, 0); P.dir.copy(r.door.d); P.face.copy(r.door.out); flat(P.face, P.dir); return r }
const from = (r, x, z) => r.Y.clone().multiplyScalar(R + r.h).addScaledVector(r.X, x).addScaledVector(r.Z, z).normalize()
export const local = (r, d) => { const v = d.clone().multiplyScalar((R + r.h) / d.dot(r.Y)); return [v.dot(r.X), v.dot(r.Z)] }
export const floor = (r, d) => (R + r.h) / d.dot(r.Y) - R // the floor is flat even though the planet is not
export function inRoom(r, nd) { // the nearest place to nd that is not inside a wall or a table
  let [x, z] = local(r, nd); const pad = 0.28
  for (const [, px, pz, , , w, d] of r.def.put) if (w) { const dx = x - px, dz = z - pz, ox = w + pad - Math.abs(dx), oz = d + pad - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz } }
  return from(r, clamp(x, -HX + 0.4, HX - 0.4), clamp(z, -HZ + 0.4, HZ - 0.35))
}
export function useIn(r, d) { const [x, z] = local(r, d); if (Math.abs(x) < 0.9 && z > HZ - 1) return { id: 'out', label: 'Go outside', short: 'Out' }; return r.def.use.find((u) => Math.hypot(u.x - x, u.z - z) < u.r) }
export { from as roomPoint }

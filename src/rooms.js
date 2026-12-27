// Inside the houses. A room sits at its house's spot on the planet with the rest of the world hidden around it.
import * as THREE from 'three'
import { Builder, R, T, V, clamp } from './geo.js'
import { G, P, flat, rr, save, scene } from './core.js'
import { U, plain } from './render.js'
import { one } from './assets.js'
import { fishMesh } from './actors.js'
import { FISH } from './data.js'
import { tank } from './tank.js'
import { height, tower } from './world.js'

const HX = 3.5, HZ = 3, PI = Math.PI
// [model, x, z, turn, colours, half width, half depth, height]   back wall is -z, the door is +z
export const ROOMS = {
  shop: { name: "Marlow's shop", paint: { 1: 0xe8cf9c, 3: 0xf6ead2, 4: 0x3f7f96 }, put: [['counter', 0, -1.3, 0, 0, 1.25, 0.35], ['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['shelf', 0, -2.75, 0, 0, 1, 0.25], ['shelf', 2.35, -2.75, 0, 0, 1, 0.25], ['shelf', 3.25, 0.3, -PI / 2, 0, 0.25, 1], ['rug', 0, 1, 0, { 1: 0xb8503c, 2: 0xe8c878 }], ['stove', -3, 0.6, PI / 2, 0, 0.42, 0.42]], use: [{ x: 0, z: -0.6, r: 1.5, id: 'store', label: 'See what is for trade', short: 'Trade' }] },
  home: { name: 'The guest house', paint: { 1: 0xe89c80, 3: 0xf6ead2, 4: 0xe0b04a }, home: true, put: [['bed', -2.6, -1.8, 0, { 2: 0x4a8a9a }, 0.62, 1.05], ['table', 1.7, -0.4, 0.05, 0, 0.8, 0.5], ['chair', 0.6, -0.4, -PI / 2, 0, 0.26, 0.26], ['chair', 2.85, -0.3, PI / 2, 0, 0.26, 0.26], ['stove', 2.9, -2.4, -0.5, 0, 0.42, 0.42], ['rug', -0.6, 0.9, 0.2, { 1: 0x3f6f90, 2: 0xf0dcb0 }], ['mirror', -3.42, 0.9, PI / 2, 0, 0, 0, 1.3], ['tank', 0.9, -2.72, 0, 0, 0.6, 0.3]], use: [{ x: -2.9, z: 0.9, r: 1.2, id: 'style', label: 'Look in the mirror', short: 'Mirror' }] },
  ines: { name: "Ines's house", paint: { 1: 0x9cc8bc, 3: 0xfaf2e2, 4: 0xb84a38 }, put: [['bed', 2.6, -1.8, 0, { 2: 0xd8604c }, 0.62, 1.05], ['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['shelf', -0.3, -2.75, 0, 0, 1, 0.25], ['table', -1.4, 0, 0, 0, 0.8, 0.5], ['chair', -1.4, 0.8, PI, 0, 0.26, 0.26], ['rug', 1, 0.8, 0, { 1: 0xe0a850, 2: 0x3a7a8c }], ['stove', -3, 1.6, PI / 2, 0, 0.42, 0.42]], use: [] },
  yuki: { name: "Yuki's cabin", paint: { 1: 0xb0745a, 3: 0x6a4434, 4: 0x3f5f80 }, put: [['stove', 0, -2.4, 0, 0, 0.42, 0.42], ['bed', -2.6, -1.8, 0, { 2: 0x7a5cc0 }, 0.62, 1.05], ['shelf', 2.35, -2.75, 0, 0, 1, 0.25], ['rug', 0, -0.4, 0, { 1: 0x7a8cc0, 2: 0xf4f0ea }], ['table', 2.3, 0.2, PI / 2, 0, 0.5, 0.8], ['chair', 1.4, 0.2, -PI / 2, 0, 0.26, 0.26]], use: [] },
  tavi: { name: "Tavi's hut", paint: { 1: 0xe8d4a0, 3: 0xb08850, 4: 0x2f9a86 }, put: [['tank', -2.6, -2.7, 0, 0, 0.6, 0.3], ['tank', -1.2, -2.7, 0, 0, 0.6, 0.3], ['bed', 2.6, -1.8, 0, { 2: 0xf0a040 }, 0.62, 1.05], ['table', -1.8, 0.4, 0, 0, 0.8, 0.5], ['chair', -1.8, 1.2, PI, 0, 0.26, 0.26], ['rug', 0.8, 0.6, 0, { 1: 0x2fa89a, 2: 0xf6c860 }], ['shelf', 0.7, -2.75, 0, 0, 1, 0.25]], use: [] },
  light: { name: 'The lighthouse', paint: { 1: 0xf4ece0, 3: 0xcc4434, 4: 0x2f6f86 }, put: [['spiral', -1.9, -1.5, 2.2, 0, 0.55, 0.55, 0, 0.84], ['table', 1.9, -2.3, 0, 0, 0.8, 0.5], ['chair', 1.9, -1.5, PI, 0, 0.26, 0.26], ['stove', 3, 0.3, -PI / 2, 0, 0.42, 0.42], ['shelf', 0.2, -2.75, 0, 0, 1, 0.25], ['rug', 0.6, 0.6, 0.1, { 1: 0xcc4434, 2: 0xf4ece0 }], ['crate', -3, 0.9, 0.3, 0, 0.36, 0.36], ['coil', -2.9, 2, 0]], use: [{ x: -1.9, z: -1.5, r: 1.7, id: 'up', label: 'Climb to the lookout', short: 'Climb' }] },
  library: { name: 'The reading room', paint: { 1: 0xc8b4d4, 3: 0xf6ead2, 4: 0x3f7f96 }, put: [['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['shelf', 0, -2.75, 0, 0, 1, 0.25], ['shelf', 2.35, -2.75, 0, 0, 1, 0.25], ['shelf', -3.25, -0.6, PI / 2, 0, 0.25, 1], ['shelf', 3.25, -0.6, -PI / 2, 0, 0.25, 1], ['table', 0, 0.2, 0, 0, 0.8, 0.5], ['chair', -1.15, 0.2, PI / 2 * 3, 0, 0.26, 0.26], ['chair', 1.15, 0.2, PI / 2, 0, 0.26, 0.26], ['rug', 0, 0.3, 0, { 1: 0x7a5a80, 2: 0xf0dcb0 }], ['stove', 3, 1.7, -PI / 2, 0, 0.42, 0.42]], use: [{ x: 0, z: -1.9, r: 1.5, id: 'read', label: 'Take a book off the shelf', short: 'Read' }, { x: -2.5, z: -0.6, r: 1.1, id: 'read', label: 'Take a book off the shelf', short: 'Read' }, { x: 2.5, z: -0.6, r: 1.1, id: 'read', label: 'Take a book off the shelf', short: 'Read' }] },
  bakery: { name: 'The bakehouse', paint: { 1: 0xf0c8a0, 3: 0xfaf2e2, 4: 0xb84a38 }, put: [['stove', -0.7, -2.45, 0, 0, 0.42, 0.42], ['stove', 0.7, -2.45, 0, 0, 0.42, 0.42], ['shelf', -2.6, -2.75, 0, 0, 1, 0.25], ['shelf', 2.6, -2.75, 0, 0, 1, 0.25], ['counter', 0, -0.5, 0, 0, 1.25, 0.35], ['table', -2.4, 1.1, PI / 2, 0, 0.5, 0.8], ['rug', 0.6, 1.3, 0, { 1: 0xb8503c, 2: 0xf6e0b0 }], ['barrel', 2.9, 0.7, 0, 0, 0.4, 0.4, 0, 2]], use: [{ x: 0, z: 0.3, r: 1.4, id: 'bun', label: 'Have a warm bun', short: 'Eat' }] },
  aquarium: { name: 'The fish house', paint: { 1: 0xa8c8c0, 3: 0xfaf2e2, 4: 0xe0b04a }, fish: true, put: [['tank', -2.5, -2.6, 0, 0, 0.8, 0.4, 0, 1.35], ['tank', -0.4, -2.6, 0, 0, 0.8, 0.4, 0, 1.35], ['tank', 1.7, -2.6, 0, 0, 0.8, 0.4, 0, 1.35], ['tank', -3.05, 0, PI / 2, 0, 0.4, 0.8, 0, 1.35], ['tank', 3.05, 0, -PI / 2, 0, 0.4, 0.8, 0, 1.35], ['rug', 0, 0.4, 0, { 1: 0x2f6f86, 2: 0xf0dcb0 }], ['seat', 0, 0.3, 0, 0, 0.75, 0.25, 0, 0.8]], use: [{ x: 0, z: -1.6, r: 1.4, id: 'fish', label: 'See every fish you have caught', short: 'Look' }] },
  cabin: { name: 'The forest cabin', paint: { 1: 0xc89a68, 3: 0x7a4a34, 4: 0x4a7a5a }, put: [['bed', 2.6, -1.8, 0, { 2: 0x4a7a5a }, 0.62, 1.05], ['stove', 0, -2.4, 0, 0, 0.42, 0.42], ['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['table', -2.2, 0.2, 0.1, 0, 0.8, 0.5], ['chair', -2.2, 1, PI, 0, 0.26, 0.26], ['rug', 0.4, 0, 0, { 1: 0xc8582c, 2: 0xf0dcb0 }], ['woodpile', 3, 0.9, PI / 2, 0, 0.4, 0.6]], use: [] },
  tent: { name: 'The tent', paint: { 1: 0xe2a838, 3: 0xc88a28, 4: 0x8a5a2a }, put: [['bed', -1.6, -1.7, 0, { 2: 0xb85030 }, 0.62, 1.05], ['bed', 1.6, -1.7, 0, { 2: 0x4a6a8a }, 0.62, 1.05], ['rug', 0, 0.6, 0, { 1: 0x8a5a2a, 2: 0xf6e0b0 }], ['crate', -2.8, 0.7, 0.4, 0, 0.36, 0.36], ['barrel', 2.8, 0.7, 0, 0, 0.4, 0.4, 0, 2]], use: [] },
  nell: { name: "Nell's workshop", paint: { 1: 0x9cc8bc, 3: 0xf6ead2, 4: 0xe0b04a }, put: [['counter', 0, -1.3, 0, 0, 1.25, 0.35], ['shelf', -2.35, -2.75, 0, 0, 1, 0.25], ['shelf', 2.35, -2.75, 0, 0, 1, 0.25], ['table', -2.6, 0.7, PI / 2, 0, 0.5, 0.8], ['anvil', 2.7, 0.4, -0.5, 0, 0.45, 0.4, 0, 0.8], ['woodpile', 0, -2.7, 0, 0, 0.6, 0.35, 0, 0.8], ['chair', 2.7, 1.8, -2.2, 0, 0.26, 0.26], ['tank', -2.6, 0.7, PI / 2, 0, 0, 0, 0.82, 0.5, []], ['rug', 0, 1, 0, { 1: 0xc8964a, 2: 0xf0dcb0 }]], use: [{ x: 0, z: -0.6, r: 1.6, id: 'nell', label: 'See the furniture', short: 'Look' }] },
  cafe: { name: "Basil's café", paint: { 1: 0xf0c8a0, 3: 0xfaf2e2, 4: 0x3f7f96 }, put: [['stove', -0.8, -2.45, 0, 0, 0.42, 0.42], ['stove', 0.6, -2.45, 0, 0, 0.42, 0.42], ['shelf', 2.5, -2.75, 0, 0, 1, 0.25], ['cauldron', -2.5, -2.2, 0, 0, 0.5, 0.5, 0, 0.8], ['counter', 0, -0.9, 0, 0, 1.25, 0.35], ['table', -2.3, 1, 0, 0, 0.8, 0.5], ['chair', -2.3, 1.8, PI, 0, 0.26, 0.26], ['table', 2.4, 1, 0, 0, 0.8, 0.5], ['chair', 2.4, 1.8, PI, 0, 0.26, 0.26], ['rug', 0, 1.1, 0, { 1: 0x3f7f96, 2: 0xf6e0b0 }]], use: [{ x: 0, z: -0.1, r: 1.5, id: 'cook', label: 'Cook something', short: 'Cook' }] },
  lamp: { name: 'The lookout', open: true, put: [['scope', 0.75, 3.0, PI, 0, 0.3, 0.3, 0, 1.15]], use: [{ x: 0.75, z: 2.9, r: 0.95, id: 'spy', label: 'Look through the telescope', short: 'Look' }, { x: 0, z: 1.6, r: 1.0, id: 'down', label: 'Climb down', short: 'Down' }] },
}
for (const k in ROOMS) for (const [n, x, z] of ROOMS[k].put) if (n === 'bed') ROOMS[k].use.push({ x, z, r: 1.45, id: 'rest', label: 'Have a rest', short: 'Rest' })
const M4 = new THREE.Matrix4()
export function enter(door, def = ROOMS[door.room], id = door.room) {
  const Y = door.at.clone(), Z = flat(door.out.clone(), Y), X = V().crossVectors(Y, Z), h = def.h ?? height(Y) + (def.open ? tower.up : 0.4), g = new THREE.Group()
  g.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); g.position.copy(Y).multiplyScalar(R + h)
  const room = { id, def, g, X, Y, Z, h, door, open: !!def.open }; fill(room)
  scene.add(g); if (!def.open) { U.uInside.value = 1; rr.r.setClearColor(0x120d0c, 1) }
  P.room = room; room.tick(0); P.dir.copy(from(room, 0, def.open ? 2.3 : HZ - 0.7)); P.h = floor(room, P.dir); P.face.copy(Z).multiplyScalar(def.open ? 1 : -1); P.vel.set(0, 0, 0); return room
}
// the same room with other things in it
export function refresh(room, def) { room.g.traverse((o) => o.geometry?.dispose()); room.g.clear(); room.def = def; fill(room); room.tick(G.t) }
function fill(room) {
  const { def, g } = room, add = (n, x, y, z, turn, tint, s = 1) => { const m = n.isObject3D ? n : one(n, tint || undefined); m.position.set(x, y, z); m.rotation.y = turn; if (m !== n) m.scale.setScalar(s); g.add(m); return m }, swim = []; def.make?.(g, swim)
  if (!def.open && !def.cave) { // a solid wall behind the planks, so nothing shows between them
  const shell = one('room', def.paint); shell.layers.set(1); g.add(shell); const back = new THREE.Color(def.paint[1]).multiplyScalar(0.42).getHex(), W = new Builder(); for (const s of [-1, 1]) { W.add('box', back, T(s * (HX + 0.2), 1.6, 0, 0, 0, 0, 0.1, 3.8, HZ * 2 + 0.6)); W.add('box', back, T(0, 1.6, s * (HZ + 0.2), 0, 0, 0, HX * 2 + 0.6, 3.8, 0.1)); W.add('box', back, T(0, s > 0 ? 3.4 : -0.25, 0, 0, 0, 0, HX * 2 + 0.6, 0.1, HZ * 2 + 0.6)) } const solid = new THREE.Mesh(W.build(), plain); solid.layers.set(1); g.add(solid) }
  const got = FISH.filter((f) => save.log[f.id]).sort((a, b) => b.rare - a.rare); let tanks = 0 // your catches, small, behind the glass
  for (const [n, x, z, turn, tint, , , y, s, list] of def.put) if (n === 'tank') { const k = tanks++, m = tank(s || 1, list ? list : def.fish ? got.filter((_, i) => i < 15 && i % 5 === k).map((f) => [f]) : got.length ? [[got[k % got.length]]] : []); m.position.set(x, y || 0, z); m.rotation.y = turn; g.add(m); swim.push(m) } else add(n, x, y || 0, z, turn, tint, s)
  if (def.home) { // your four biggest catches, mounted on the walls
    const best = FISH.filter((f) => save.log[f.id]).sort((a, b) => b.rare - a.rare || save.log[b.id].best - save.log[a.id].best).slice(0, 4), wall = [[-1.25, 2.55, -2.9, 0], [1.3, 2.55, -2.9, 0], [3.38, 1.7, -0.6, -PI / 2], [3.38, 1.7, 1.2, -PI / 2]]
    best.forEach((f, i) => { const [x, y, z, r] = wall[i]; add('plaque', x, y, z, r); const m = fishMesh(f); m.scale.setScalar(0.92 / (2.6 * f.shape[0])); const o = new THREE.Group(); o.rotation.y = r + PI / 2; o.position.set(x + Math.sin(r) * 0.12, y + 0.02, z + Math.cos(r) * 0.12); o.add(m); g.add(o) })
  }
  room.tick = (t) => { for (const q of swim) q.tick(t) }
}
export function exit() { const r = P.room; scene.remove(r.g); r.g.traverse((o) => o.geometry?.dispose()); P.room = null; U.uInside.value = 0; rr.r.setClearColor(0x000000, 0); P.dir.copy(r.door.d).multiplyScalar(R).addScaledVector(r.door.out, 1.1).normalize(); P.face.copy(r.door.out); flat(P.face, P.dir); return r }
const from = (r, x, z) => r.Y.clone().multiplyScalar(R + r.h).addScaledVector(r.X, x).addScaledVector(r.Z, z).normalize()
export const local = (r, d) => { const v = d.clone().multiplyScalar((R + r.h) / d.dot(r.Y)); return [v.dot(r.X), v.dot(r.Z)] }
export const floor = (r, d) => (R + r.h) / d.dot(r.Y) - R // the floor is flat even though the planet is not
// the camera stays inside the walls, under the ceiling and above the floor
const rel = V(); export function keepIn(r, p) { rel.copy(p).sub(r.g.position); const x = clamp(rel.dot(r.X), 0.35 - HX, HX - 0.35), y = clamp(rel.dot(r.Y), 0.3, 2.75), z = clamp(rel.dot(r.Z), 0.35 - HZ, HZ - 0.35); return p.copy(r.g.position).addScaledVector(r.X, x).addScaledVector(r.Y, y).addScaledVector(r.Z, z) }
export function inRoom(r, nd) { // the nearest place to nd that is not inside a wall or a table
  let [x, z] = local(r, nd); const pad = 0.28
  for (const [, px, pz, , , w, d] of r.def.put) if (w) { const dx = x - px, dz = z - pz, ox = w + pad - Math.abs(dx), oz = d + pad - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz } }
  if (r.open) return from(r, clamp(x, -1, 1), clamp(z, 1.45, 3.12))
  return from(r, clamp(x, -HX + 0.4, HX - 0.4), clamp(z, -HZ + 0.4, HZ - 0.35))
}
export function useIn(r, d) { const [x, z] = local(r, d); if (!r.open && Math.abs(x) < 0.9 && z > HZ - 1) return { id: 'out', label: 'Go outside', short: 'Out' }; return r.def.use.find((u) => Math.hypot(u.x - x, u.z - z) < u.r) }
export { from as roomPoint }

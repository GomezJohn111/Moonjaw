// What the town builds from everyone's fish: lanterns over the quay, a fountain, fireworks and a golden boat.
import * as THREE from 'three'
import { Builder, R, T, V, angle, offset, place, rng } from './geo.js'
import { P, scene } from './core.js'
import { plain } from './render.js'
import { addCollider, ground, lamps, region, spots } from './world.js'
import { one } from './assets.js'
import { boats } from './boats.js'
import { drip } from './splash.js'
import { sfx } from './audio.js'

const H = (x, z) => offset(region.harbor.dir, x, z), FOUNT = H(0.4, 5.2), ROCK = H(-8.8, 9.4)
let all, level = 0
const put = (name, d, yaw, r, s = 1) => { const m = one(name); m.applyMatrix4(place(d, ground(d).h - 0.04, yaw, s)); all.add(m); if (r) addCollider({ d, r }); return m }
export function buildTown(group) { all = group }
export function unlock(n) { // everything up to level n is there
  if (n > 0 && level < 1) { const [x, z, yaw] = [-0.9, 9.7, 0.05]; const d = H(x, z); put('lights', d, yaw, 0, 1.4); // high enough for the camera to pass under
    for (const s of [-1, 1]) { const c = Math.cos(yaw), k = Math.sin(yaw); addCollider({ d: offset(d, s * 5.6 * c, -s * 5.6 * k), r: 0.2 }) } for (const s of [-3, 3]) lamps.push({ p: offset(d, s * Math.cos(yaw), -s * Math.sin(yaw)).multiplyScalar(R + ground(d).h + 3.2), reach: 6 }) }
  if (n > 1 && level < 2) put('fountain', FOUNT, 0.6, 1.55)
  if (n > 2 && level < 3) { put('rockets', ROCK, 0.3, 0.6); spots.push({ d: ROCK, r: 1.9, id: 'boom', label: 'Set off the fireworks', short: 'Light it' }) }
  if (n > 3 && level < 4) for (const b of boats) b.off = false
  level = Math.max(level, n)
}
// ---------- fireworks ----------
const COL = [0xffd27a, 0xff7a5c, 0x7ae0d0, 0xc89aff, 0xfff4d8], MAX = 260, M4 = new THREE.Matrix4(), sparks = COL.map(() => []), rockets = []; let pools = null, wet = 0
const pool = () => (pools ??= COL.map((c) => { const m = new THREE.InstancedMesh(new Builder().add('ball', c, T(0, 0, 0, 0, 0, 0, 0.17), { glow: true }).build(), plain, MAX); m.frustumCulled = false; m.layers.set(1); scene.add(m); return m }))
export function boom(seed, from = ROCK) { // everybody sees the same show
  if (angle(from, P.dir) * R > 90) return; pool(); const r = rng(seed); for (let i = 0; i < 7; i++) rockets.push({ d: offset(from, (r() - 0.5) * 9, (r() - 0.5) * 9), wait: 0.3 + i * 0.62 + r() * 0.3, h: ground(from).h + 0.8, top: 9 + r() * 6, c: Math.floor(r() * COL.length), c2: Math.floor(r() * COL.length), kind: Math.floor(r() * 3), t: 0 })
}
export function updateTown(dt) {
  if (level > 1 && !P.room && angle(FOUNT, P.dir) * R < 32 && (wet += dt) > 0.035) { wet = 0; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, d = offset(FOUNT, Math.cos(a) * 0.32, Math.sin(a) * 0.32), out = d.clone().sub(FOUNT).normalize(); drip(FOUNT.clone().multiplyScalar(R + ground(FOUNT).h + 1.25).addScaledVector(out, 0.2), out.multiplyScalar(1.2 + Math.random() * 0.5).addScaledVector(FOUNT, 2.3 + Math.random()), FOUNT, 0.72) } }
  if (!pools) return
  for (let i = rockets.length - 1; i >= 0; i--) {
    const k = rockets[i]; if ((k.wait -= dt) > 0) continue; if (!k.t) sfx.fizz(); k.t += dt; k.h += (k.top + 4 - k.h) * 1.9 * dt; if (Math.random() < 0.6 && sparks[0].length < MAX) sparks[0].push({ p: k.d.clone().multiplyScalar(R + k.h), v: V(), up: k.d, l: 0.35, s: 0.5 })
    if (k.h < k.top) continue; rockets.splice(i, 1); sfx.pop(); const o = k.d.clone().multiplyScalar(R + k.h), n = 74
    for (let j = 0; j < n; j++) { const y = 1 - (j + 0.5) / n * 2, a = j * 2.39996, q = Math.sqrt(1 - y * y), v = V(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(k.kind === 1 && j % 2 ? 3.4 : 6.6), l = sparks[k.kind && j % 2 ? k.c2 : k.c]; if (l.length < MAX) l.push({ p: o.clone(), v, up: k.d, l: 1.25 + Math.random() * 0.5, s: k.kind === 2 ? 1.25 : 1 }) }
  }
  sparks.forEach((l, i) => { for (let j = l.length - 1; j >= 0; j--) { const s = l[j]; s.l -= dt; s.v.multiplyScalar(Math.exp(-1.5 * dt)).addScaledVector(s.up, -2.4 * dt); s.p.addScaledVector(s.v, dt); if (s.l <= 0) l.splice(j, 1) } const m = pools[i]; m.count = l.length; m.visible = l.length > 0; l.forEach((s, j) => { const k = Math.min(1, s.l * 1.3) * s.s; m.setMatrixAt(j, M4.makeScale(k, k, k).setPosition(s.p)) }); m.instanceMatrix.needsUpdate = true })
}

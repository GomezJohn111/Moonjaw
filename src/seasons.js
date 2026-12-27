// What the season changes: petals, leaves or snow in the air, flags over the square, and a few things left out for it.
import * as THREE from 'three'
import { Builder, T, V, frame, offset, place } from './geo.js'
import { P, at } from './core.js'
import { plain } from './render.js'
import { one } from './assets.js'
import { MADE, pot } from './made.js'
import { addCollider, blocked, height, region } from './world.js'
import { PEOPLE, seasonAt } from './data.js'
import { puff } from './fx.js'

const PETAL = { spring: [[0xf8c0d4, 0xfbd8e4, 0xf2a4c0], 7], summer: [[0xfff2b0, 0xffe27a], 3.5], autumn: [[0xe08a3a, 0xc85a2c, 0xe8b84a], 6], winter: [[0xffffff, 0xf0f6ff], 13] }
const THING = { spring: () => pot(one('leafy0', { 6: 0xf6b4cc }), 1.5), summer: () => { const g = new THREE.Group(), u = one('umbrella'), b = one('surfboard'); u.scale.setScalar(0.7); b.scale.setScalar(0.8); b.position.set(1, 0.1, 0.3); b.rotation.z = -0.12; g.add(u, b); return g }, autumn: () => { const g = new THREE.Group(); for (const [x, z, s] of [[0, 0, 1], [0.62, 0.3, 0.7], [-0.5, 0.35, 0.55]]) { const m = MADE.jack(); m.scale.setScalar(s); m.position.set(x, 0, z); m.rotation.y = x; g.add(m) } return g }, winter: () => { const m = one('snowman'); m.scale.setScalar(0.62); return m } }
const AT = { harbor: [[4.6, 7.6, 0.4], [-4.8, 5.4, 0.7], [-6.4, 13, 0.2], [9.4, 9, -0.6]], town: [[-3.2, 7.6, 0.3], [5.2, 8, -0.4], [-6.6, -6.6, 0.4], [6.8, -6.4, -0.4]] }
const now = seasonAt(); let acc = 0
function flags(all, d, yaw, w) { // two posts and a row of little flags between them
  const B = new Builder(), M = place(d, height(d), yaw), add = (k, c, t, o) => B.add(k, c, M.clone().multiply(t), o), tall = 3.5, cols = [now.col, 0xfdf6e6, 0x3f8ea0, 0xcf4a38]; for (const s of [-1, 1]) { add('cyl', 0x8a5a34, T(s * w / 2, tall / 2, 0, 0, 0, 0, 0.07, tall + 0.4, 0.07)); add('ball', 0xe8b43c, T(s * w / 2, tall + 0.2, 0, 0, 0, 0, 0.12)); addCollider({ d: offset(d, s * w / 2 * Math.cos(yaw), -s * w / 2 * Math.sin(yaw)), r: 0.18 }) }
  const n = Math.round(w / 0.55), y = (u) => tall + 0.05 - Math.sin(u * Math.PI) * 0.55; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = (u - 0.5) * w, lean = Math.atan2(y((i + 1) / n) - y(i / n), w / n); add('cyl', 0xf4ead6, T(x, y(u), 0, 0, 0, Math.PI / 2 + lean, 0.015, w / n + 0.03, 0.015)); add('cone4', cols[i % 4], T(x, y(u) - 0.22, 0, Math.PI, 0, 0, 0.26, 0.4, 0.02), { sway: 0.6 }) } all.add(new THREE.Mesh(B.build(), plain))
}
export function buildSeason(all) {
  flags(all, offset(region.harbor.dir, -5.6, 7), 0.5, 5.4); flags(all, offset(region.town.dir, 0, 14.4), 0, 6.6)
  for (const id in AT) for (const [x, z, y] of AT[id]) { const d = offset(region[id].dir, x, z); if (height(d) < 0.5 || blocked(d, V(0, 0, 0), 0.7) || PEOPLE.some((q) => q.region === id && Math.hypot(q.at[0] - x, q.at[1] - z) < 2.4)) continue; const m = THING[now.id](), g = new THREE.Group(); g.add(m); g.applyMatrix4(place(d, height(d) - 0.03, y)); all.add(g); addCollider({ d, r: now.id === 'summer' ? 0.3 : 0.45 }) }
}
export function updateSeason(dt) {
  if (P.room || P.under || P.h > 60) return; const [cols, n] = PETAL[now.id]; for (acc = Math.min(3, acc + dt * n); acc > 1; acc--) { const a = Math.random() * 6.283, m = 2 + Math.sqrt(Math.random()) * 15, d = offset(P.dir, Math.cos(a) * m, Math.sin(a) * m), h = Math.max(height(d), 0, P.h - 2); if (h > 14 && P.h < 14) continue; const f = frame(d); puff(at(d, h + (now.id === 'summer' ? 0.4 + Math.random() * 2 : 2.4 + Math.random() * 3.4)), f.X.clone().multiplyScalar(0.7 + Math.random() * 0.7).addScaledVector(f.Z, Math.random() - 0.5).addScaledVector(d, now.id === 'summer' ? 0.25 : -0.5), d, { l: 4, s: now.id === 'winter' ? 0.05 : 0.065, g: now.id === 'summer' ? 0 : 0.25, drag: 0.15, c: cols[Math.floor(Math.random() * cols.length)], glow: now.id === 'summer' }) }
}

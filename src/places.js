// Three places off the usual paths: a cave under the sea, an island in the sky, and an island that comes and goes.
import * as THREE from 'three'
import { Builder, R, T, V, angle, frame, lerp, ll, offset, place, rng, smooth } from './geo.js'
import { G, P, at, persist, save } from './core.js'
import { ITEMS } from './data.js'
import { plain } from './render.js'
import { dye, one } from './assets.js'
import { shape } from './made.js'
import { addCollider, drifting, height, pools, raft, spots } from './world.js'
import { ROOMS, floor, roomPoint } from './rooms.js'
import { give } from './forage.js'
import { bubbles, splash } from './splash.js'
import { flare, puff } from './fx.js'
import { today } from './daily.js'
import { net } from './net.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'

const far = (a, b) => angle(a, b) * R, blue = (m, k = 1) => { dye(m.geometry, [[0.34 * k, 0.5 * k, 0.78 * k], [0.24 * k, 0.38 * k, 0.66 * k]]); return m }
const crystals = (B, x, y, z, s, r) => { for (let i = 0; i < 5; i++) { const a = r() * 6.28, t = 0.15 + r() * 0.5, h = s * (0.5 + r() * 0.8); B.add('cone4', [0x5ff0ff, 0x9a8cff, 0x7affd0][i % 3], T(x + Math.cos(a) * s * 0.25, y + h * 0.35, z + Math.sin(a) * s * 0.25, Math.sin(a) * t, a, -Math.cos(a) * t, h * 0.17, h, h * 0.17), { glow: true }) } }

// ---------- the Glow Grotto ----------
const MOUTH = offset(ll(-20, -24), 12, 0), mouth = { room: 'grotto', d: MOUTH, at: MOUTH, out: V() }
const hollow = new THREE.Group()
ROOMS.grotto = { name: 'The Glow Grotto', cave: true, h: 4, put: [[hollow, 0, -1.6, 0, 0, 1.3, 0.95]], use: [{ x: 2.5, z: -0.2, r: 1.1, id: 'moss', label: 'Gather some glowing moss', short: 'Gather' }],
  make(g, swim) {
    const r = rng(5), B = new Builder(); for (const s of [-1, 1]) B.add('box', 0x18243c, T(s * 5, 2, 0, 0, 0, 0, 0.1, 5, 10)).add('box', 0x18243c, T(0, 2, s * 4.6, 0, 0, 0, 10, 5, 0.1)); B.add('box', 0x10192c, T(0, 4.3, 0, 0, 0, 0, 10, 0.1, 10)).add('box', 0x2c3c54, T(0, -0.06, 0, 0, 0, 0, 10, 0.12, 10)).add('ball', 0x1f8aa8, T(0, 1.2, 4.5, 0, 0, 0, 1.3, 1.5, 0.2), { glow: true }).add('ball', 0x5ff0ff, T(0, 1.1, 4.4, 0, 0, 0, 0.7, 0.9, 0.2), { glow: true })
    for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 6.6, z = (r() - 0.5) * 5.8, h = 0.35 + r() * 1.1; B.add('cone', i % 2 ? 0x24344e : 0x2c4060, T(x, 4.3 - h / 2, z, Math.PI, 0, 0, 0.12 + r() * 0.16, h, 0.12 + r() * 0.16)) }
    B.add('cyl', 0x1fb8c0, T(0, 0.012, -1.6, 0, 0, 0, 1.6, 0.03, 1.25), { glow: true }).add('cyl', 0x38dcd8, T(0, 0.03, -1.6, 0, 0, 0, 1.2, 0.02, 0.92), { glow: true }).add('cyl', 0x7af4ea, T(0.1, 0.045, -1.65, 0, 0, 0, 0.6, 0.015, 0.45), { glow: true })
    crystals(B, -2.7, 0, -2.3, 1.5, r); crystals(B, 2.6, 0, -2.4, 1.2, r); crystals(B, -3.1, 0, 0.9, 0.8, r); crystals(B, 3.1, 0, 1.9, 0.7, r); for (let i = 0; i < 16; i++) B.add('ball', [0x8affc0, 0x5ff0d8][i % 2], T(2.5 + (r() - 0.5) * 1.1, 0.05, -0.2 + (r() - 0.5) * 1, 0, 0, 0, 0.05 + r() * 0.08, 0.04 + r() * 0.05, 0.05 + r() * 0.08), { glow: true })
    const m = new THREE.Mesh(B.build(), plain); m.layers.set(1); g.add(m)
    const put = (n, x, y, z, s, t) => { const q = blue(one(n)); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.set(t * 0.3, t, 0); g.add(q) }; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) / 4.5, Math.abs(s) / 4); if (Math.abs(c) < 0.32 && s > 0) continue; put(`rock${i % 3}`, c * k, 0.5 + (i % 2) * 1.5, s * k, 1.15 + r() * 0.3, r() * 6); put(`rock${(i + 1) % 3}`, c * k, 3.3 - (i % 2) * 0.6, s * k, 1.15 + r() * 0.3, r() * 6) }
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; put(`rock${i % 3}`, Math.cos(a) * 1.68, 0.02, -1.6 + Math.sin(a) * 1.3, 0.16 + r() * 0.08, r() * 6) } const sh = one('mushrooms'); dye(sh.geometry, [[0.5, 1.5, 1.8], [0.7, 0.9, 1.9]]); sh.position.set(-2.6, 0, 1.7); g.add(sh)
    const motes = new THREE.Group(); for (let i = 0; i < 14; i++) { const q = shape((b) => b.add('ball', 0xaaffe8, T(0, 0, 0, 0, 0, 0, 0.022), { glow: true })); q.layers.set(1); q.userData = [(r() - 0.5) * 5, r() * 3, (r() - 0.5) * 4.6, r() * 6]; motes.add(q) } g.add(motes); swim.push({ tick(t) { for (const q of motes.children) { const [x, y, z, k] = q.userData; q.position.set(x + Math.sin(t * 0.4 + k) * 0.3, 0.2 + (y + t * 0.13) % 2.7, z + Math.cos(t * 0.33 + k) * 0.3) } } })
  } }
pools.push({ id: 'grotto', r: 1.75, on: () => P.room?.id === 'grotto', get d() { return roomPoint(P.room, 0, -1.6) }, get h() { return floor(P.room, this.d) + 0.05 } })
function cave() {
  mouth.out.copy(frame(MOUTH).X); const g = new THREE.Group(), r = rng(8), put = (n, x, y, z, s, t) => { const q = blue(one(n), 1.5); q.position.set(x, y, z); q.scale.setScalar(s); q.rotation.y = t; g.add(q) } // here z looks out of the cave
  for (const [x, y, z, s] of [[-2.3, 0.5, 0, 1.4], [2.4, 0.4, 0.1, 1.5], [-1.7, 2.3, -0.3, 1.2], [1.7, 2.4, -0.2, 1.25], [0, 3.2, -0.3, 1.45], [-2.9, 0, -1.4, 1.9], [2.9, 0, -1.4, 2], [0, 2.4, -2, 2.4]]) put(`rock${Math.floor(r() * 3)}`, x, y, z, s, r() * 6)
  const m = shape((B) => { B.add('ball', 0x0f4a68, T(0, 1.25, -0.5, 0, 0, 0, 1.5, 1.6, 0.5), { glow: true }).add('ball', 0x1f8aa8, T(0, 1.15, -0.3, 0, 0, 0, 1.1, 1.2, 0.4), { glow: true }).add('ball', 0x5ff0ff, T(0, 1.05, -0.12, 0, 0, 0, 0.6, 0.7, 0.3), { glow: true }); crystals(B, -2.2, 0, 1.4, 1.1, r); crystals(B, 2.4, 0, 1.3, 0.9, r); crystals(B, -3.6, 0, 0.2, 0.8, r) }); g.add(m)
  g.applyMatrix4(place(MOUTH, height(MOUTH) - 0.1, Math.PI / 2)); all.add(g); for (const z of [-2.4, 2.4]) addCollider({ d: offset(MOUTH, 0, z), r: 1.25, y: height(MOUTH) + 2, tall: 2, under: true }); addCollider({ d: offset(MOUTH, -1.6, 0), r: 1.2, y: height(MOUTH) + 4, tall: 4, under: true })
}
export const caveNear = () => (P.swim && P.h < -2.5 && far(P.dir, MOUTH) < 3.4 ? mouth : null)

// ---------- Cloud Pond ----------
const WIND = ll(48, 5), SKY = offset(WIND, 0, -11.6), TOP = 18, POND = offset(SKY, 1.4, -1.8)
pools.push({ id: 'sky', d: POND, r: 2.8, h: TOP + 0.06, on: () => !P.room && P.h > 15 })
function sheet(rings, n, mat, cols) { // a round piece of land from rings of [radius, height], bumpy at the edge. It follows the curve of the planet
  const p = [], c = [], r = rng(12), col = new THREE.Color(), rows = rings.map(([m, h, rough = 0]) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, w = 1 + (r() - 0.5) * rough; return offset(mat, Math.cos(a) * m * w, Math.sin(a) * m * w).multiplyScalar(R + h + (r() - 0.5) * rough * 1.2) }))
  const tri = (a, b, d, h) => { for (const v of [a, b, d]) { p.push(v.x, v.y, v.z); col.setHex(h); c.push(((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255) } }
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = rows[i][j], b = rows[i][(j + 1) % n], d = rows[i + 1][j], e = rows[i + 1][(j + 1) % n], h = cols[i][Math.floor(r() * cols[i].length)]; tri(a, b, d, h); tri(b, e, d, h) }
  const g = new THREE.BufferGeometry(), N = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(new Float32Array(N * 2), 2)); g.computeVertexNormals(); return new THREE.Mesh(g, plain)
}
const GREEN = [0x9cc85a, 0x8fbc52, 0xa8d066], ROCKY = [0x9a8a78, 0x8a7c6c, 0xa89884]
const tufts = (B, c, n, m, h, r, skip = () => false) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * m, d = offset(c, Math.cos(a) * q, Math.sin(a) * q); if (skip(d)) continue; const M = place(d, h, r() * 6), f = r() < 0.12; for (let j = 0; j < 4; j++) B.add('cone', j % 2 ? 0x7cb044 : 0x98c858, M.clone().multiply(T((r() - 0.5) * 0.3, 0.13, (r() - 0.5) * 0.3, (r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7, 0.03, 0.36 + r() * 0.2, 0.03)), { sway: 0.5 }); if (f) B.add('ball', [0xffffff, 0xf6d860, 0xf0a8c4][i % 3], M.clone().multiply(T(0, 0.38, 0, 0, 0, 0, 0.06, 0.04, 0.06)), { sway: 0.5 }) } }
function aloft() {
  const top = sheet([[0.01, TOP + 0.02], [2.6, TOP + 0.02], [5.4, TOP + 0.02], [8.1, TOP], [8.8, TOP - 0.5, 0.05], [8.2, TOP - 1.6, 0.1], [5.6, TOP - 3.6, 0.22], [3, TOP - 5.4, 0.3], [0.9, TOP - 7.4, 0.4], [0.01, TOP - 8]], 26, SKY, [GREEN, GREEN, GREEN, GREEN, ROCKY, ROCKY, ROCKY, ROCKY, ROCKY]); all.add(top); addCollider({ d: SKY, r: 8.5, y: TOP, tall: 1, sky: 14.5 })
  const r = rng(77), B = new Builder(), pond = (d) => far(d, POND) < 3; tufts(B, SKY, 210, 7.9, TOP, r, pond); const PM = place(POND, TOP), add = (k, c, t, o) => B.add(k, c, PM.clone().multiply(t), o); add('cyl', 0x2f8fb0, T(0, 0.03, 0, 0, 0, 0, 2.75, 0.04, 2.75)); add('cyl', 0x58b8cc, T(0.2, 0.052, 0.1, 0, 0, 0, 2.1, 0.02, 2)); add('cyl', 0x8cd8e0, T(0.4, 0.066, 0.2, 0, 0, 0, 1.1, 0.015, 1))
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, m = 9 + r() * 2.5, d = offset(SKY, Math.cos(a) * m, Math.sin(a) * m); for (let j = 0; j < 4; j++) B.add('ball', 0xffffff, place(d, TOP - 1.4 - r() * 1.6).multiply(T((r() - 0.5) * 2.4, (r() - 0.5) * 0.5, (r() - 0.5) * 2, 0, 0, 0, 0.8 + r() * 0.7, 0.5 + r() * 0.3, 0.7 + r() * 0.6))) } // clouds round its edge
  const bell = offset(SKY, -4.6, 1.6), BM = place(bell, TOP, 0.5), b2 = (k, c, t) => B.add(k, c, BM.clone().multiply(t)); for (const s of [-1, 1]) b2('cyl', 0x8a5a34, T(s * 0.7, 1, 0, 0, 0, s * 0.08, 0.06, 2, 0.06)); b2('cyl', 0x8a5a34, T(0, 2, 0, 0, 0, 1.571, 0.06, 1.8, 0.06)); b2('dome', 0xe8b43c, T(0, 1.4, 0, 0, 0, 0, 0.3, 0.42, 0.3)); b2('tor', 0xd89a2c, T(0, 1.42, 0, 1.571, 0, 0, 0.3)); b2('ball', 0x8a5a34, T(0, 1.32, 0, 0, 0, 0, 0.08)); addCollider({ d: bell, r: 0.5, sky: 15 }); spots.push({ d: bell, r: 1.8, id: 'bell', on: () => P.h > 15, label: 'Ring the wind bell', short: 'Ring' })
  all.add(new THREE.Mesh(B.build(), plain)); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = one(`rock${i % 3}`); q.applyMatrix4(place(offset(POND, Math.cos(a) * 2.85, Math.sin(a) * 2.85), TOP + 0.02, a * 3, 0.24 + (i % 3) * 0.05)); all.add(q) } addCollider({ d: POND, r: 2.62, sky: 15 })
  for (const [n, x, z, s, t] of [['leafy0', -4.4, -4, 0.9, { 6: 0xf6b8d0 }], ['leafy1', 5.6, 2.4, 0.8, { 6: 0xf2a8c4 }], ['leafy0', 2, 5.4, 0.6, { 6: 0xf8c8dc }]]) { const d = offset(SKY, x, z), q = one(n, t); q.applyMatrix4(place(d, TOP - 0.05, x, s)); all.add(q); addCollider({ d, r: 0.35, sky: 15 }) }
  const G2 = new Builder(); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, d = offset(WIND, Math.cos(a) * 2.1, Math.sin(a) * 2.1); G2.add('ball', i % 2 ? 0xd8ccb2 : 0xc8bca2, place(d, height(d) + 0.05).multiply(T(0, 0, 0, 0, a, 0, 0.24, 0.17, 0.2))) } for (const s of [-1, 1]) { const d = offset(WIND, s * 2.5, 0.6), M = place(d, height(d)); G2.add('cyl', 0x8a5a34, M.clone().multiply(T(0, 1.3, 0, 0, 0, 0, 0.05, 2.6, 0.05))); for (let i = 0; i < 4; i++) G2.add('cone4', [0xcf4a38, 0xf6c453][i % 2], M.clone().multiply(T(Math.cos(i * 1.571) * 0.24, 2.5 + Math.sin(i * 1.571) * 0.24, 0.07, 0, 0, i * 1.571 - 0.8, 0.11, 0.42, 0.03))); addCollider({ d, r: 0.15 }) } all.add(new THREE.Mesh(G2.build(), plain))
}
let gust = 0
function wind(dt) { // it carries you up and holds you there until you steer away
  const m = far(P.dir, WIND); if (m > 40 || P.room) return; for (gust += dt * 26; gust > 1; gust--) { const a = Math.random() * 6.283, q = 0.5 + Math.random() * 1.4, d = offset(WIND, Math.cos(a) * q, Math.sin(a) * q), f = frame(d); puff(at(d, height(d) + Math.random() * 15), d.clone().multiplyScalar(5 + Math.random() * 4).addScaledVector(f.X, -Math.sin(a) * 2).addScaledVector(f.Z, Math.cos(a) * 2), d, { l: 0.9, s: 0.05 + Math.random() * 0.05, drag: 0.2, c: 0xf4ffff }) }
  if (m > 1.9 || P.boat || P.h > 20.6 || G.mode !== 'walk') return; if (!P.lifted) { P.lifted = true; sfx.magic(); if (!save.flown) { save.flown = 1; ui.toast('Up you go! When you are above the island, steer north on to it', 5000) } }
  P.swim = P.under = false; P.air = P.leapt = P.sure = true; P.vy = P.h > 19.6 ? 0.9 : 8.4
}

// ---------- the Wandering Isle ----------
export const ISLE = { every: 780, up: 300, down: 570, d: ll(-14, 60) }, isle = { k: 0, on: false, n: -1, got: () => Math.abs((save.isle || 0) - isle.n) < 60 } // k: how far out of the water
let body = null, decks = [], trunks = [], saidDown = false
export const isleIn = (t = net.now()) => { const m = ((t % ISLE.every) + ISLE.every) % ISLE.every; return m > ISLE.down ? ISLE.every - m + ISLE.up : m < ISLE.up ? ISLE.up - m : 0 } // seconds until it comes, 0 while it is here
function wanderer() {
  body = new THREE.Group(); const c = ISLE.d, land = sheet([[0.01, 1], [3, 0.98], [5.6, 0.95], [6.5, 0.72, 0.04], [7.1, -0.3, 0.06], [7.8, -1.6, 0.1]], 24, c, [GREEN, GREEN, [0xe8d8a8, 0xdcc894], [0xdcc894, 0xc8b88a], ROCKY]); body.add(land)
  const t = one('turtle'); t.applyMatrix4(place(c, -6.4, 0.4, 25)); body.add(t); const B = new Builder(), r = rng(3); tufts(B, c, 100, 5.4, 0.95, r); body.add(new THREE.Mesh(B.build(), plain))
  for (const [n, x, z, s, tint] of [['willow', -3, -2.2, 0.95, { 6: 0x8ab090 }], ['willow', 2.8, 2.6, 0.75, { 6: 0x9cc0a0 }], ['mushrooms', 3.4, -2.6, 1.2], ['rock1', -3.8, 2.4, 0.6], ['boglantern', 0.4, -4.4, 1]]) { const d = offset(c, x, z), q = one(n, tint); q.applyMatrix4(place(d, 0.95, x, s)); body.add(q); if (n !== 'mushrooms') trunks.push(addCollider({ d, r: 0.4 * s, sky: 99 })) }
  const box = offset(c, 0.3, 0.4), g = new THREE.Group(); g.add(one('chest'), one('chestlid')); g.applyMatrix4(place(box, 0.97, 0.3, 1.1)); body.add(g); trunks.push(addCollider({ d: box, r: 0.55, sky: 99 })); spots.push({ d: box, r: 1.8, id: 'driftchest', on: () => isle.on, label: () => (isle.got() ? 'Empty. It will be full again next time' : 'Open the driftwood chest'), short: 'Open' }); all.add(body)
}
function drift(dt) {
  const t = net.now(), m = ((t % ISLE.every) + ISLE.every) % ISLE.every, k = smooth(ISLE.up, ISLE.up + 14, m) * (1 - smooth(ISLE.down - 12, ISLE.down, m)), here = far(P.dir, ISLE.d), on = k > 0.97; isle.k = k;  body.visible = k > 0.001 && !P.room; if (body.visible) body.position.copy(ISLE.d).multiplyScalar(lerp(-9, 0, k) + (on ? Math.sin(t * 0.6) * 0.03 : 0))
  if (on !== isle.on) { isle.on = on; if (on) isle.n = Math.round(Date.now() / 1000 - (m - ISLE.up)); // when it came up, by the clock on the wall
    drifting.d = on ? ISLE.d : null; for (const c of trunks) c.sky = on ? 0 : 99; for (const q of decks) q(); decks = on ? [[6.4, 2.9], [2.9, 6.4], [5, 5]].map(([x, z]) => raft(ISLE.d, x, z, 0.95)) : []; saidDown = false }
  const rising = m > ISLE.up && m < ISLE.up + 14; const turn = Math.floor(t / ISLE.every); if (rising && isle.told !== turn && G.t > 6) { isle.told = turn; ui.line('', 'Fog is rolling in between Pelican Quay and the marsh. The Wandering Isle has come up', 'news'); if (here < 90) sfx.rumble?.(0.4) }
  if (on && !saidDown && m > ISLE.down - 32) { saidDown = true; if (here < 24) ui.toast('The isle is getting restless. It goes under in 20 seconds', 4600) }
  if (k > 0 && here < 80 && !P.room) { if (Math.random() < dt * 4) { const a = Math.random() * 6.283, q = 8 + Math.random() * 10, d = offset(ISLE.d, Math.cos(a) * q, Math.sin(a) * q); flare(at(d, 0.6 + Math.random()), 3 + Math.random() * 2.5, 4, 0xaebcc4, 0.2) } if (k < 0.97 && Math.random() < dt * 30) { const a = Math.random() * 6.283; splash(offset(ISLE.d, Math.cos(a) * 8, Math.sin(a) * 8), 8, 1.2) } }
}
// ---------- what you can do there ----------
export function usePlace(id) {
  if (id === 'bell') { sfx.win(false); for (let i = 0; i < 30; i++) puff(at(offset(SKY, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12), TOP + 0.5 + Math.random() * 3), P.dir.clone().multiplyScalar(0.6), P.dir, { l: 2.4, s: 0.06, drag: 0.3, c: 0xffe9a0 }); if (save.bell === today()) return ui.toast('It rings, clear as water. The wind has nothing more for you today', 3200); save.bell = today(); give('starpiece', 2); return ui.toast('The wind drops two star pieces at your feet. It does that once a day', 4200) }
  if (id === 'moss') { if (save.moss === today()) return ui.toast('Leave some to grow. There is more tomorrow'); save.moss = today(); give('glowbait', 4); sfx.pick(); return ui.toast('Four pinches of glow bait. The moss grows back by tomorrow', 3600) }
  if (id === 'driftchest') { if (isle.got()) return ui.toast('Empty. It fills up while the isle is under water', 3000); save.isle = isle.n; const l = ['pearl', 'starpiece', 'honey', 'goldbait', 'icecrystal', 'coconut'].filter((k) => ITEMS[k]), a = l[Math.floor(Math.random() * l.length)], b = l[Math.floor(Math.random() * l.length)], n = 60 + Math.floor(Math.random() * 60); give(a); give(b); save.coins += n; sfx.win(true); persist(); return ui.toast(`Inside: ${n} coins, ${ITEMS[a].name.toLowerCase()} and ${ITEMS[b].name.toLowerCase()}`, 4600) }
}
let all = null, blub = 0
export function buildPlaces(group) { all = group; cave(); aloft(); wanderer() }
export function updatePlaces(dt) {
  drift(dt); wind(dt); if (P.lifted && !P.air) P.lifted = false
  if (!P.room && far(P.dir, MOUTH) < 55 && (blub += dt) > 0.22) { blub = 0; const d = offset(MOUTH, 1 + Math.random(), (Math.random() - 0.5) * 2); if (P.under) bubbles(d, height(d) + 1, 2); else puff(at(d, 0.05), d.clone().multiplyScalar(0.5), d, { l: 1.6, s: 0.09, drag: 0.4, c: 0x7af4ff }) }
}

// The planet: one height function drives the mesh, the water depth, the physics and the props. All distances are in metres.
import * as THREE from 'three'
import { R, V, T, Builder, angle, clamp, frame, lerp, ll, noise, offset, place, rng, smooth } from './geo.js'
import { GRASS_REACH, U, cloud, flame, flower, grass, terrain as terrainMat, water, sky, weed } from './render.js'
import { fx, mats, paint, parts } from './assets.js'
import { OPEN, REGIONS, WATERS, seasonAt } from './data.js'
import { P as me } from './core.js'

for (const r of REGIONS) r.dir = ll(r.lat, r.lon)
export const region = Object.fromEntries(REGIONS.map((r) => [r.id, r]))
const { harbor, lake, frost, tropic, fen, ember, town } = region
const H = (x, z) => offset(harbor.dir, x, z), L = (x, z) => offset(lake.dir, x, z), F = (x, z) => offset(frost.dir, x, z), P = (x, z) => offset(tropic.dir, x, z), E = (x, z) => offset(fen.dir, x, z), I = (x, z) => offset(ember.dir, x, z), W = (x, z) => offset(town.dir, x, z)

const mid = (a, b, t) => a.clone().multiplyScalar(Math.sin((1 - t) * angle(a, b))).addScaledVector(b, Math.sin(t * angle(a, b))).normalize()
const chain = (a, b, ts, r) => ts.map((t) => [mid(a, b, t), r])
const bram = L(5.4, 9.8), yuki = F(-9.6, 3.2), tavi = P(6.6, -3.4)
export const WAY = H(-42, 2) // the land route from the quay to the beach goes round the bay by here
const EAST = H(44, -8), ISLE = ll(5, 168), PALMS = ll(-25, -150), REEF = ll(22, -34), ROCKS = ll(-30, 5), FAR = ll(60, -40)
// land: [centre, radius]. Chains lie on the straight lines the guide arrow follows.
const BLOBS = [
  [H(0, -24), 40], [H(-24, -6), 21], [WAY, 22], [EAST, 24], [L(0, -4), 48], [L(-28, -26), 30], [F(10, -12), 54], [F(34, -34), 34], [P(0, -20), 36], [P(-26, -16), 24], [E(0, 0), 46], [E(24, 22), 26], [ember.dir, 38],
  ...chain(harbor.dir, bram, [0.28, 0.5, 0.74], 25), ...chain(bram, yuki, [0.2, 0.38, 0.56, 0.74, 0.9], 25), ...chain(WAY, tavi, [0.22, 0.42, 0.62, 0.82], 23), ...chain(EAST, fen.dir, [0.25, 0.5, 0.75], 21),
  [ISLE, 17], [PALMS, 15], [ROCKS, 7], [offset(ROCKS, 11, 6), 5], [FAR, 20], [offset(FAR, 20, -9), 12], [REEF, 12, 0.7], [ll(-2, -78), 13], [ll(48, 5), 14], [town.dir, 28],
].map(([d, r, top = 1]) => ({ d, r, top, c: Math.cos((r * 1.12 + 16) / R) }))
const PEAK = F(28, -26), POND = F(-4.2, 4.2), HILL = H(-7.5, -6), LAKE2 = L(-6, -14)
const CALM = [H(0, 6), harbor.dir, H(-2, -6), L(3, 6), F(-2, 5), P(0, 4), tropic.dir, town.dir].map((d) => ({ d, c: Math.cos(30 / R) }))
const HOLES = [[ll(...WATERS.find((w) => w.id === 'trench').ll), 25, 15], [ll(-8, -118), 34, 6], [ll(-32, 104), 28, 4]] // the Long Drop, Serpent Deep, the Grey Water
const far = (a, b) => Math.acos(clamp(a.dot(b), -1, 1)) * R
const N3 = (d, s, o) => noise(d.x * R / s + o, d.y * R / s + o, d.z * R / s + o) - 0.5
const cLava = Math.cos(3.3 / R), c60 = Math.cos(60 / R), c12 = Math.cos(12 / R)

export function height(d) {
  const n = N3(d, 6, 40), n2 = N3(d, 2.3, 80), n0 = N3(d, 26, 10), n1 = N3(d, 11, 60)
  let calm = 1; for (const c of CALM) if (d.dot(c.d) > c.c) calm = Math.min(calm, smooth(14, 30, far(d, c.d)))
  const shift = n * 3 + n2 + (n0 * 22 + n1 * 8) * calm
  let m = 0, k = 0
  for (const b of BLOBS) { const q = d.dot(b.d); if (q < b.c) continue; const a = Math.acos(Math.min(1, q)) * R + shift; if (a < b.r * 1.12) { m = Math.max(m, (1 - smooth(b.r * 0.74, b.r * 1.12, a)) * b.top); if (b.r > 18) k = Math.max(k, 1 - smooth(b.r * 0.3, b.r * 0.85, a)) } }
  let h = -3 + m * 4 + (n * 1.5 + n2 * 0.55) * m + k * calm * (Math.max(0, n0 + 0.04) * 15 + Math.max(0, n1) * 3)
  if (d.dot(harbor.dir) > c12) h = lerp(h, 0.95, 1 - smooth(6, 10, far(d, harbor.dir)))
  if (d.dot(town.dir) > c60) h = lerp(h, 0.95, 1 - smooth(13, 20, far(d, town.dir)))
  if (d.dot(HILL) > c12) h += 2.1 * (1 - smooth(1.5, 6, far(d, HILL)))
  if (d.dot(frost.dir) > c60) {
    h += 24 * Math.pow(1 - smooth(0, 34, far(d, PEAK) + n1 * 9 + n * 2), 1.3)
    h = lerp(h, -1.6, 1 - smooth(2.7, 5.7, far(d, POND) + n2 * 1.2))
  }
  if (d.dot(lake.dir) > c60) { h = lerp(h, -1.7, 1 - smooth(4.5, 8.1, far(d, lake.dir) + n * 2.7)); h = lerp(h, -2.4, 1 - smooth(8, 16, far(d, LAKE2) + n * 4)) }
  if (d.dot(tropic.dir) > c60) h = lerp(h, -1.4, 1 - smooth(2.4, 5.7, far(d, tropic.dir) + n * 2.4))
  if (d.dot(fen.dir) > c60) h = lerp(h, -0.3 + n * 1.5 + n2 * 0.5 + n1 * 1.5, 1 - smooth(20, 40, far(d, fen.dir) + n0 * 14))
  if (d.dot(ember.dir) > c60) { const a = far(d, ember.dir); h += 15 * Math.pow(1 - smooth(4, 32, a + n1 * 6), 1.25); h = lerp(h, 12.2, 1 - smooth(3.2, 6.4, a)) }
  if (h < -1.1) h = -1.1 + (h + 1.1) * 3 // the sea floor falls away: deep enough to dive
  if (h < -6) for (const [c, r, deep] of HOLES) { const q = d.dot(c); if (q > 0.9) h -= deep * (1 - smooth(r * 0.3, r, Math.acos(Math.min(1, q)) * R + n * 5)) } // and in a few places it keeps falling
  return h
}
const nearest = (d, list, f) => { let b, bd = 9e9; for (const r of list) { const k = f(r); if (k < bd) { bd = k; b = r } } return [b, bd] }
export const regionAt = (d) => nearest(d, REGIONS, (r) => -d.dot(r.dir))[0]
// which fish live here: past a region's reach it is open water
const REACH = { harbor: 62, lake: 58, frost: 66, tropic: 56, fen: 54, ember: 58, town: 36 }
export function watersAt(d) { const [r] = nearest(d, REGIONS, (r) => far(d, r.dir) - REACH[r.id]); return far(d, r.dir) < REACH[r.id] || height(d) > -4.4 ? r : OPEN }

// the small stretches with fish of their own, and the one you are standing at, if any
export const waters = WATERS.map((w) => ({ ...w, d: w.ll ? ll(...w.ll) : offset(region[w.on[0]].dir, w.on[1], w.on[2]) }))
// ponds that are not at sea level: in the cave, on the island in the sky. on: whether you are where you could reach it, h: how high the water stands
export const pools = [], pool = (d) => pools.find((p) => p.on() && far(d, p.d) < p.r) || null
export const drifting = { d: null } // the Wandering Isle, while it is here (places.js)
export const specialAt = (d) => { const p = pool(d); return p ? waters.find((w) => w.id === p.id) : me.room ? null : waters.find((w) => (w.pool ? w.id === 'mist' && drifting.d && far(d, drifting.d) < w.r : far(d, w.d) < w.r)) || null }

const platforms = []
// things you bump into, kept in 12 m cells so only the nearby ones are looked at
export const colliders = [], cells = new Map()
const cell = (x, y, z) => `${x},${y},${z}`, cq = (v) => Math.floor(v * R / 12)
function collide(c) { colliders.push(c); const k = cell(cq(c.d.x), cq(c.d.y), cq(c.d.z)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(c); return c }
let aroundKey = '', aroundList = []
export function around(d) { const x = cq(d.x), y = cq(d.y), z = cq(d.z), k = cell(x, y, z); if (k !== aroundKey) { aroundKey = k; aroundList = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = cells.get(cell(x + a, y + b, z + c)); if (q) aroundList.push(...q) } } return aroundList }
export const addCollider = (c) => { aroundKey = ''; return collide(c) }
// A collider with a top (y, metres above the sea) can be jumped over or stood on. round: its top is a dome, like a boulder's
const topOf = (c, q) => (c.round ? c.y - c.tall * (1 - Math.sqrt(Math.max(0, 1 - (q / c.r) ** 2))) : c.y)
export const STEP = 0.42 // what your feet simply step over
// solid things that move: boats, animals, people. The game fills this in again every frame. lo and hi: from where to where they reach, deck: a height you can stand at
export const bodies = []
// h: how high your feet are. Without it everything blocks, however low
export const blocked = (nd, from, pad = 0.25, h = null, lift = STEP, on = null) => around(nd).some((c) => { if (c.sky && (h == null || h < c.sky)) return false; if (c.under && h == null) return false; const a = c.d.dot(nd); if (a < 0.99 || a <= c.d.dot(from)) return false; const q = Math.acos(Math.min(1, a)) * R; return q < c.r + pad && !(h != null && c.y != null && h + lift > (lift > STEP || on === c ? topOf(c, Math.min(q, c.r)) : c.y)) })
  || (h != null && bodies.some((c) => { const a = c.d.dot(nd); return a > 0.99 && a > c.d.dot(from) && Math.acos(Math.min(1, a)) * R < c.r + pad * 0.7 && h + 1.45 > c.lo && (c.deck != null ? h + lift < c.deck : h + 0.06 < c.hi) }))
// what is under your feet when they are h metres up: the ground, a dock, or the top of something you climbed on
export function footing(d, h, lift = STEP) {
  const g = ground(d); for (const c of around(d)) { if (c.y == null || c.y <= g.h) continue; const q = far(c.d, d); if (q >= c.r) continue; const y = topOf(c, q); if (y > g.h && h + lift > y) { g.h = y; g.wood = !!c.wood; g.stone = !c.wood; g.on = c } }
  for (const c of bodies) if (c.deck != null && c.deck > g.h && h + lift > c.deck && far(c.d, d) < c.r) { g.h = c.deck; g.wood = true; g.on = c } return g
}
export const LAVA = 12.24, molten = (d) => d.dot(ember.dir) > cLava // the pool in the crater
export const level = (d) => pool(d)?.h ?? (molten(d) ? LAVA : 0) // how high the surface of the water (or the lava) is here
export function raft(d, hx, hz, h) { platform(d, hx, hz, h); const p = platforms[platforms.length - 1]; return () => { const i = platforms.indexOf(p); if (i >= 0) platforms.splice(i, 1) } } // a deck that can be taken away again
function platform(d, hx, hz, h) { const f = frame(d); platforms.push({ d, X: f.X, Z: f.Z, hx, hz, h }) }
export function platformAt(d) {
  let best = null
  for (const p of platforms) {
    if (d.dot(p.d) < 0.98) continue
    const dx = d.x * R - p.d.x * R, dy = d.y * R - p.d.y * R, dz = d.z * R - p.d.z * R
    if (Math.abs(dx * p.X.x + dy * p.X.y + dz * p.X.z) < p.hx && Math.abs(dx * p.Z.x + dy * p.Z.y + dz * p.Z.z) < p.hz && (!best || p.h > best.h)) best = p
  }
  return best
}
export function ground(d) { const p = platformAt(d), h = height(d); return p && p.h > h ? { h: p.h, wood: true } : { h, wood: false } }
export const fishable = (d) => !!pool(d) || (!me.room && me.h < 17 && ((height(d) < -0.35 && !platformAt(d)) || molten(d)))
// which way the ground leans at d: straight up on the flat
export function slope(d) { if (platformAt(d)) return d.clone(); const f = frame(d), m = 0.35, x = height(step(d, f.X, m)) - height(step(d, f.X, -m)), z = height(step(d, f.Z, m)) - height(step(d, f.Z, -m)); return d.clone().addScaledVector(f.X, -x / (2 * m)).addScaledVector(f.Z, -z / (2 * m)).normalize() }
const at3 = (d, up) => d.clone().multiplyScalar(R + height(d) + up)
const step = (d, v, m) => d.clone().multiplyScalar(R).addScaledVector(v, m).normalize()
// what you walk on, for the sound of it and for footprints
export function soil(d, h = height(d)) {
  const g = regionAt(d).id; if (molten(d)) return 'lava'; if (g === 'frost') return h > 0.1 ? 'snow' : 'sand'; if (g === 'fen' && h < 0.75) return 'mud'; if (g === 'ember') return h < 0.85 ? 'sand' : 'stone'
  if (h > 7) return 'stone'; return h < (g === 'tropic' ? 1.05 : 0.5) ? 'sand' : 'grass'
}

// ---------- planet mesh (cube-sphere, shared by land and sea) ----------
const AXES = [[V(1, 0, 0), V(0, 1, 0)], [V(-1, 0, 0), V(0, 1, 0)], [V(0, 1, 0), V(0, 0, 1)], [V(0, -1, 0), V(0, 0, 1)], [V(0, 0, 1), V(0, 1, 0)], [V(0, 0, -1), V(0, 1, 0)]].map(([n, u]) => [n, u, n.clone().cross(u)])
const onFace = (f, a, b, o) => { const [n, u, w] = AXES[f]; return o.copy(n).addScaledVector(u, Math.tan((a - 0.5) * Math.PI / 2)).addScaledVector(w, Math.tan((b - 0.5) * Math.PI / 2)).normalize() }
const GRID = [] // the heights of all six faces, kept for the map
const GN = 288
export function quick(d) { // a fast, slightly rough height for the map
  let f = 0, z = -9; for (let i = 0; i < 6; i++) { const q = d.dot(AXES[i][0]); if (q > z) { z = q; f = i } } const u = Math.atan(d.dot(AXES[f][1]) / z) / (Math.PI / 2) + 0.5, w = Math.atan(d.dot(AXES[f][2]) / z) / (Math.PI / 2) + 0.5
  return GRID[f][(Math.round(w * GN) + 1) * (GN + 3) + Math.round(u * GN) + 1]
}
function planetGeometry(N = GN, S = 6) {
  const M = N + 3, parts = [], tile = N / S, d = V(), p1 = V(), p2 = V(), q1 = V(), q2 = V()
  for (let f = 0; f < 6; f++) {
    // one ring of extra points round each face, so the slopes match where faces meet
    const G = new Float32Array(M * M * 3), hs = (GRID[f] = new Float32Array(M * M)), D = new Float32Array(M * M * 3)
    for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) { onFace(f, (i - 1) / N, (j - 1) / N, d); const h = (hs[k] = height(d)); d.toArray(D, k * 3); G[k * 3] = d.x * (R + h); G[k * 3 + 1] = d.y * (R + h); G[k * 3 + 2] = d.z * (R + h) }
    const nor = new Float32Array(M * M * 3)
    for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) { const k = j * M + i; p1.fromArray(G, (k + 1) * 3).sub(q1.fromArray(G, (k - 1) * 3)); p2.fromArray(G, (k + M) * 3).sub(q2.fromArray(G, (k - M) * 3)); p1.cross(p2).normalize(); if (p1.dot(d.fromArray(D, k * 3)) < 0) p1.negate(); p1.toArray(nor, k * 3) }
    // every tile gets its own small vertex buffers; far tiles are skipped whole
    const W = tile + 1
    for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) {
      const P = new Float32Array(W * W * 3), Q = new Int16Array(W * W * 4), SP = new Float32Array(W * W * 3), SN = new Int16Array(W * W * 4), SF = new Float32Array(W * W * 2), land = [], sea = []; let lo = 99, hi = -99
      for (let j = 0, o = 0; j < W; j++) for (let i = 0; i < W; i++, o++) {
        const k = ((a * tile + j + 1) * M + b * tile + i + 1), h = hs[k]; lo = Math.min(lo, h); hi = Math.max(hi, h)
        for (let c = 0; c < 3; c++) { P[o * 3 + c] = G[k * 3 + c]; Q[o * 4 + c] = nor[k * 3 + c] * 32767; SP[o * 3 + c] = D[k * 3 + c] * R; SN[o * 4 + c] = D[k * 3 + c] * 32767 } SF[o * 2] = h / 8
        if (i < tile && j < tile) { const m = Math.min(h, hs[k + 1], hs[k + M], hs[k + M + 1]), q = [o, o + 1, o + W, o + 1, o + W + 1, o + W]; land.push(...q); if (m < 0.35) sea.push(...q) }
      }
      const dir = onFace(f, (b + 0.5) / S, (a + 0.5) / S, V()).clone(), mk = (p, n, x, list) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); if (x) g.setAttribute('aFx', new THREE.BufferAttribute(x, 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(list), 1)); g.computeBoundingSphere(); return g }
      parts.push({ dir, land: mk(P, Q, null, land), sea: sea.length ? mk(SP, SN, SF, sea) : null })
    }
  }
  return parts
}
// collects copies of the models into one mesh per tile and texture sheet, so whole tiles can be skipped
class Tiled {
  constructor() { this.b = new Map() }
  add(name, m, tint = {}) {
    const p = parts[name], e = m.elements, x = e[12], y = e[13], z = e[14], a = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), q = (v) => Math.round((v / a) * 2.49), k = `${p.sheet}|${q(x)},${q(y)},${q(z)}`
    if (!this.b.has(k)) this.b.set(k, []); this.b.get(k).push({ p, m, tint }); return this
  }
  meshes() {
    const v = V(), nm = new THREE.Matrix3()
    return [...this.b].map(([k, list]) => {
      const n = list.reduce((s, q) => s + q.p.geo.attributes.position.count, 0), ni = list.reduce((s, q) => s + q.p.geo.index.count, 0)
      const P = new Float32Array(n * 3), N = new Int8Array(n * 4), W = new Float32Array(n * 2), C = new Uint8Array(n * 3), F = new Uint8Array(n * 2), I = new Uint32Array(ni); let o = 0, oi = 0
      for (const { p, m, tint } of list) {
        const g = p.geo, a = g.attributes, c = a.position.count, flip = m.determinant() < 0; nm.getNormalMatrix(m)
        for (let i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(P, (o + i) * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N[(o + i) * 4] = v.x * 127; N[(o + i) * 4 + 1] = v.y * 127; N[(o + i) * 4 + 2] = v.z * 127 }
        W.set(a.uv.array, o * 2); paint(C, F, o, p.cls, tint)
        for (let i = 0; i < g.index.count; i += 3) { I[oi++] = g.index.getX(i) + o; I[oi++] = g.index.getX(i + (flip ? 2 : 1)) + o; I[oi++] = g.index.getX(i + (flip ? 1 : 2)) + o }
        o += c
      }
      const g = new THREE.BufferGeometry(), set = (n, a, s, u) => g.setAttribute(n, new THREE.BufferAttribute(a, s, u)); set('position', P, 3); set('normal', N, 4, true); set('uv', W, 2); set('aTint', C, 3, true); set('aFx', F, 2, true); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere()
      return new THREE.Mesh(g, mats[k.split('|')[0]])
    })
  }
}

// trees, rocks and reeds: many copies of one model, drawn together tile by tile
class Scatter {
  constructor() { this.b = new Map(); this.c = new THREE.Color() }
  add(name, m, leaf = 0xffffff) { const e = m.elements, a = Math.max(Math.abs(e[12]), Math.abs(e[13]), Math.abs(e[14])), q = (v) => Math.round((v / a) * 2.99), k = `${name}|${q(e[12])},${q(e[13])},${q(e[14])}`; if (!this.b.has(k)) this.b.set(k, []); this.b.get(k).push([m, leaf]) }
  meshes() {
    const geo = {}, c = this.c
    return [...this.b].map(([k, list]) => {
      const n = k.split('|')[0], p = parts[n]; if (!geo[n]) { const g = (geo[n] = fx(p.geo.clone())); g.deleteAttribute('color'); paint(g.attributes.aTint.array, g.attributes.aFx.array, 0, p.cls, {}) }
      const m = new THREE.InstancedMesh(geo[n], mats[p.sheet + '*'] || mats[p.sheet], list.length)
      list.forEach(([q, h], i) => { m.setMatrixAt(i, q); m.setColorAt(i, c.setRGB((h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255, THREE.LinearSRGBColorSpace)) }); m.computeBoundingSphere(); return m
    })
  }
}

// ---------- props ----------
const on = (d, yaw = 0, sink = 0, s = 1) => place(d, height(d) - sink, yaw, s)
const mul = (M, ...t) => M.clone().multiply(T(...t))
// top/cr describe a rough sphere the camera should not enter (canopies, houses)
// tall: how high it is, for things low enough to jump over; more: round, wood
const solid = (d, r, top = 0, cr = 0, tall = 0, more) => collide({ d: d.clone(), r, c: cr ? d.clone().multiplyScalar(R + height(d) + top) : null, cr, ...(tall && { y: height(d) + tall, tall, ...more }) }), high = (n) => parts[n].box.max.y
export const lamps = [] // { p, reach }: lights that come on at night
export const buoys = [], fragile = [] // things that are pushed aside or that break. adrift.js draws them

export const tower = { up: 0 }, doors = [], spots = [] // doors lead to a room; spots are things you can use
function house(B, d, yaw, w, l, wall, roof, door, { room, shop = false, snow = false, trim = 0xfaf2e2 } = {}) {
  const k = w / 1.44, M = on(d, yaw, 0.12).multiply(T(0, 0, 0, 0, 0, 0, k, k * 0.92, l / 1.32)), c = { 1: wall, 2: roof, 3: trim, 4: door }
  B.add('house', M, c); if (shop) B.add('shopfront', M); if (snow) B.add('snowroof', M)
  solid(d, Math.max(w, l) * 0.6, 1.8, Math.max(w, l) * 0.72); lamps.push({ p: V(0, 1.1, 1).applyMatrix4(M), reach: 4 })
  if (room) entry(room, M, w, l)
}
function entry(room, M, w, l, z = 1.5) { const p = V(0, 0, z).applyMatrix4(M).normalize(), c = V().setFromMatrixPosition(M).normalize(); doors.push({ room, d: p, out: p.clone().sub(c).normalize(), at: c }) }
function dock(B, d, hx, hz, h) {
  platform(d, hx + 0.12, hz + 0.12, h)
  const r = rng(Math.round(hz * 100 + d.x * 999)), n = Math.round(hz * 2 / 0.5)
  for (let i = 0; i < n; i++) {
    const z = -hz + (i + 0.5) * (hz * 2 / n), p = offset(d, 0, z)
    B.add('plank' + Math.floor(r() * 3), place(p, h - (r() < 0.15 ? 0.015 : 0), (r() - 0.5) * 0.05).multiply(T((r() - 0.5) * 0.08, 0, 0, 0, r() < 0.5 ? Math.PI : 0, 0, hx + r() * 0.05, 1, 1.02)))
    if (i % 5 === 2) for (const s of [-1, 1]) B.add((i + s) % 4 ? 'pile' : 'pilerope', place(offset(d, s * (hx + 0.05), z), h, r() * 6))
  }
}
function lamp(B, d, yaw = 0) { const p = platformAt(d), M = place(d, p ? p.h : height(d) - 0.05, yaw); const q = { p: V(0, 2.7, 0).applyMatrix4(M), reach: 8 }; lamps.push(q); fragile.push({ n: 'lamp', M, d, lamp: q, c: solid(d, 0.25) }) }
function crate(B, d, yaw, s = 0.7, full = true) { const n = full ? 'crate' : 'crateshut'; fragile.push({ n, M: on(d, yaw, 0.04, s / 0.4), d, c: solid(d, s * 0.62, 0, 0, high(n) * s / 0.4 - 0.04, { wood: true }) }) }
function barrel(B, d) { fragile.push({ n: 'barrel', M: on(d, d.x * 40, 0.04, 2.1), d, c: solid(d, 0.45, 0, 0, high('barrel') * 2.1 - 0.04, { wood: true }) }) }
function sign(B, d, yaw, c) { B.add('sign', on(d, yaw), { 4: c }); solid(d, 0.25) }
function rock(B, d, s, snow) { const y = s * 7 % 6, M = on(d, y, s * 0.12, s * 0.92); const n = 'rock' + Math.floor(s * 31 % 3); B.add(n, M); if (snow) B.add('drift', M); if (s > 0.5) solid(d, s * 0.95, 0, 0, high(n) * s * 0.92 - s * 0.12, { round: true }) }
function broadleaf(B, d, s, cols, r) { const M = on(d, r() * 6, 0.05, s); r(); const n = r() < 0.55 ? 'leafy0' : 'leafy1', q = r(), own = regionAt(d).id !== 'lake' && seasonAt().leaves || cols; B.add(n, M, own[Math.floor(q * own.length)]); solid(d, 0.35 * s) }
function pine(B, d, s, c, r) { B.add('pine', on(d, r() * 6, 0.05, s), c); solid(d, 0.4 * s) }
function palm(B, d, s, r) { B.add('palm', on(d, r() * 6, 0.1, s), r() < 0.5 ? 0x7fb04a : 0x6aa552); solid(d, 0.3 * s) }

export function buildWorld(scene) {
  const all = new THREE.Group(); scene.add(all) // hidden as one while you are indoors
  const hide = [], cull = (m, dir, deg = 60) => { hide.push({ m, dir, cos: Math.cos(deg * Math.PI / 180) }); all.add(m) } // drawn only while above the horizon
  const tm = terrainMat(REGIONS.map((r) => r.dir), REGIONS.map((r) => V(...new THREE.Color(r.grass).toArray())), REGIONS.map((r) => V(...new THREE.Color(r.grass2).toArray())), R)
  for (const p of planetGeometry()) { cull(new THREE.Mesh(p.land, tm), p.dir, 58); if (p.sea) { const w = new THREE.Mesh(p.sea, water); w.layers.set(1); w.renderOrder = 5; cull(w, p.dir, 44) } }
  const sk = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), sky); sk.layers.set(1); sk.frustumCulled = false; sk.renderOrder = 1; all.add(sk)

  const B = new Tiled(), S = new Scatter(), r = rng(7)

  // --- Pelican Quay ---
  dock(B, H(1.5, 16.5), 1.15, 6.6, 0.8); dock(B, H(1.5, 23.6), 3, 1.1, 0.87)
  house(B, H(-1, -4.5), 0.1, 4, 4.4, 0xf2dcae, 0xc4563a, 0x3f7f96, { shop: true, room: 'shop' })
  house(B, H(5.6, -2.6), -0.35, 3.4, 3.8, 0xe08a70, 0x4c6480, 0xe0b04a, { room: 'home' })
  house(B, H(8.6, 3.2), -1.2, 3, 3.4, 0x8fc0b4, 0xb8703c, 0xb84a38, { room: 'ines' })
  house(B, H(-14, 0.5), 0.9, 3.4, 3.6, 0xd8c8e0, 0x7a5a80, 0x3f7f96, { room: 'library' }); house(B, H(-12.5, -9), 0.5, 3.2, 3.6, 0xf0c8a0, 0x4c6480, 0xb84a38, { room: 'bakery' }); house(B, H(13.5, -7), -0.7, 3.6, 4, 0xc0d0a0, 0xb8703c, 0xe0b04a, { room: 'aquarium' })
  { const M = on(HILL, 0.5, 0.35); B.add('lighthouse', M); solid(HILL, 1.7, 2, 2.2); lamps.push({ p: V(0, 8.2, 0).applyMatrix4(M), reach: 14 }); entry('light', M, 0, 0, 2.5)
    // the lookout: a timber balcony hung on the front of the tower. From inside, the stairs lead up to it
    const Y = 7.62, box = (x, y, z, a, b, c, rx = 0) => B.add('plank1', M.clone().multiply(T(x, y, z, rx, 0, 0, a, b, c)))
    for (let i = 0; i < 5; i++) B.add('plank' + i % 3, M.clone().multiply(T(0, Y, 1.42 + i * 0.47, 0, i % 2 ? Math.PI : 0, 0, 1.4, 1, 1.02)))
    for (const s of [-1, 1]) { box(s * 1, Y - 0.72, 2.05, 0.055, 1, 4.6, -0.7); for (const z of [1.5, 2.5, 3.46]) box(s * 1.32, Y + 0.88, z, 0.045, 7, 0.2); box(s * 1.32, Y + 0.92, 2.48, 0.07, 0.7, 4.6); box(s * 1.32, Y + 0.48, 2.48, 0.035, 0.7, 4.4) }
    box(0, Y + 0.92, 3.46, 1.4, 0.7, 0.3); box(0, Y + 0.48, 3.46, 1.36, 0.7, 0.16); box(0, Y + 0.88, 3.46, 0.045, 7, 0.2); tower.up = Y - 0.35 }
  { const d = H(-4.4, 2.6), M = on(d, 0.5, 0.05); B.add('stall', M); solid(d, 1.35); lamps.push({ p: V(0, 2, 0).applyMatrix4(M), reach: 5 }) } // Marlow's stall
  lamp(B, H(3.4, 8.8), 2.6); lamp(B, H(-1.3, 23.6)); lamp(B, H(-2.2, 1.2), 0.5); lamp(B, H(-10.5, 3.4), 1)
  crate(B, H(5.6, 9), 0.3); crate(B, H(6.4, 8.4), 0.8, 0.9, false); crate(B, H(-2, 6.6), 0.4, 0.55); barrel(B, H(-6.6, 3.2)); barrel(B, H(3, -5.4))
  B.add('coil', place(H(3.6, 23.1), 0.87, 1)); B.add('coil', place(H(0.7, 20.6), 0.8, 2, 0.8))
  sign(B, H(4.8, -7.2), 0.9, 0xe0a850); sign(B, H(-9.2, 5.2), 2.6, 0x7fb878); sign(B, H(16, -1), 0.9, 0x8a9a5a)
  { const d = H(3.6, 4.9), b = H(-6.6, 6.9); B.add('board', on(d, -0.5, 0.02)); solid(d, 0.8); spots.push({ d, r: 2.1, id: 'board', label: 'Read the notice board', short: 'Read' }); B.add('postbox', on(b, 0.6, 0.02)); solid(b, 0.35); spots.push({ d: b, r: 1.7, id: 'post', label: 'Post a bug or an idea', short: 'Post' }) }

  // --- Maple Mirror ---
  dock(B, L(0.5, 6.4), 0.9, 2.6, 0.55)
  const fires = []
  { // tent + campfire
    const d = L(7.6, 9.2); B.add('tent', on(d, 2.5, 0.02)); solid(d, 1.5, 0.8, 1.8); entry('tent', on(d, 2.5, 0.02), 0, 0, 2.1)
    const c = L(4.2, 11.4), K = on(c); B.add('firepit', K); fires.push(K); lamps.push({ p: V(0, 0.7, 0).applyMatrix4(K), reach: 9 }); solid(c, 0.6, 0, 0, 0.34, { fire: true })
    const s = L(2.8, 12.2); B.add('seat', on(s, 1, 0.02)); solid(s, 0.6, 0, 0, 0.46, { wood: true })
  }
  sign(B, L(14, 4), 0, 0xa8d0e0); house(B, L(-13, 12), 0.6, 3.6, 3.8, 0xe8c890, 0x8a4a30, 0x4a7a5a, { room: 'cabin' })

  // --- Frostcap ---
  {
    house(B, F(1.4, 9), 2.4, 3, 3.2, 0x9a5c44, 0x8a94a8, 0xe0b04a, { snow: true, room: 'yuki' })
    const d = F(-7.4, -3); B.add('snowman', on(d, 1.2, 0.04)); solid(d, 0.65, 1.1, 1.1); const w = F(3.9, 7.2); B.add('woodpile', on(w, 2.4, 0.02, 1.2)); solid(w, 0.6, 0, 0, 0.82, { wood: true })
    for (let i = 0; i < 6; i++) { const q = offset(POND, Math.cos(i * 1.9) * (1 + i * 0.35), Math.sin(i * 1.9) * (1 + i * 0.35)); B.add('floe', place(q, 0.0, i).multiply(T(0, 0, 0, 0, 0, 0, 0.6 + r() * 0.35, 1, 0.5 + r() * 0.3))) }
  }
  // --- Coral Shallows ---
  { // beach hut on stilts, umbrella, giant shells
    const h = P(-8, -2.4), M0 = on(h, 1.2, -0.3, 2); B.add('hut', M0); solid(h, 1.8, 1.8, 2.16); lamps.push({ p: V(0.3, 0.9, 1).applyMatrix4(M0), reach: 5 }); entry('tavi', M0, 0, 0, 1.25)
    const d = P(5.8, 4.6); B.add('umbrella', on(d, 0.4, 0.05)); solid(d, 0.25); B.add('surfboard', on(P(-6.2, -4.6), 0.6, 0.15, 1.05))
    for (let i = 0; i < 5; i++) { const q = P(Math.cos(i * 1.4) * 6.6, Math.sin(i * 1.4) * 6.6 + 0.5); B.add(['shell', 'star', 'shell', 'star', 'clam'][i], on(q, i, 0, i === 4 ? 0.8 : 0.9)) }
    dock(B, P(2, 12.2), 0.9, 2.8, 0.6)
    for (let i = 0; i < 9; i++) { const a = r() * 6.3, k = 1 + r() * 2, q = P(Math.cos(a) * k, Math.sin(a) * k); B.add('coral' + i % 2, place(q, -0.62, a, 0.62)) }
  }
  // --- Willow Fen, Ember Isle and the small islands ---
  { const pot = E(-2.9, 6.15), iron = I(21.8, 12.3); B.add('cauldron', on(pot, 0.4, 0.03, 1.1)); solid(pot, 0.42, 0, 0, 0.55); lamps.push({ p: at3(pot, 0.5), reach: 4 }); B.add('anvil', on(iron, 0.3, 0.04, 1.05)); solid(iron, 0.36, 0, 0, 0.72) } // Opal's pot, Cole's anvil
  { dock(B, E(2, 0), 0.8, 3.6, 0.42); lamp(B, E(2, 4.6)); sign(B, offset(EAST, 0, 0), 0.4, 0x6a8a4a); for (const [x, z, s] of [[-7, 3, 1], [9, -8, 0.8], [-12, -10, 1.2]]) { const d = E(x, z); B.add('mushrooms', on(d, x, 0.05, s * 1.6)); solid(d, 0.62 * s, 0, 0, s * 1.2, { spring: true }) } }
  { for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.94, d = I(Math.cos(a) * 4.5, Math.sin(a) * 4.5), M = on(d, i, 0.25, 1 + (i % 2) * 0.3); B.add('vent', M); solid(d, 1.05, 0, 0, high('vent') * (1 + (i % 2) * 0.3) - 0.25, { round: true }); lamps.push({ p: V(0, 0.8, 0).applyMatrix4(M), reach: 7 }) } }
  // --- Little Haven: the cottages, the workshop, the café and the jetty. haven.js adds what changes ---
  { dock(B, W(0, 28.5), 1.15, 9, 0.8); dock(B, W(0, 38), 3, 1.1, 0.87); const H4 = [[-10.8, -9.4, 0.35, 0xe8b48c, 0x4c6480, 0xb84a38], [-3.7, -11.4, 0.1, 0xa8c4dc, 0xb8503c, 0xe0b04a], [3.7, -11.4, -0.1, 0xe8d8a0, 0x4a7a5a, 0x3f7f96], [10.8, -9.4, -0.35, 0xd8b4c8, 0x7a5a80, 0xe0b04a]]
    for (const [x, z, y, a, b, c] of H4) { const d = W(x, z); house(B, d, y, 3.5, 3.8, a, b, c, { room: 'cottage' }); lamp(B, W(x + 2.9, z + 3.2)) }
    house(B, W(-13.2, 2.4), 1.45, 3.8, 4.2, 0x8fc0b4, 0xb8703c, 0xe0b04a, { shop: true, room: 'nell' }); house(B, W(13.2, 2.4), -1.45, 3.8, 4.2, 0xf0c8a0, 0xb84a38, 0x3f7f96, { shop: true, room: 'cafe' })
    for (const [x, z] of [[-1.9, 19], [2.6, 38], [-7.4, 6.6], [7.4, 6.6]]) lamp(B, W(x, z)); sign(B, W(2.6, 17.6), 0.3, 0x8fc0b4); crate(B, W(-9.6, -0.6), 0.4); crate(B, W(-10.3, 0.2), 0.9, 0.6, false); barrel(B, W(9.4, -0.4)); barrel(B, W(10.2, 0.3)); for (const [x, z, y] of [[-4.6, 3.4, 0.9], [4.6, 3.4, -0.9], [0, -5.4, 0]]) { const d = W(x, z); B.add('seat', on(d, y, 0.02)); solid(d, 0.6, 0, 0, 0.46, { wood: true }) }
    { const d = W(5.4, 11.6); B.add('board', on(d, -0.4, 0.02)); solid(d, 0.8); spots.push({ d, r: 2.1, id: 'board', label: 'Read the notice board', short: 'Read' }) } B.add('coil', place(W(-2.2, 37.6), 0.87, 1)) }
  dock(B, I(0, 6.5), 0.9, 2.7, height(I(0, 8.2)) + 0.12); sign(B, I(1.7, 9.4), 0.3, 0xc8502a) // a gangway over the crater, for fishing in the lava
  { const M = place(REEF, -0.5, 0.7).multiply(T(0, 0, 0, 0.12, 0, 0.3, 1.5, 1.5, 1.5)); B.add('wreck', M); solid(REEF, 2.4) }
  for (const [d, n] of [[ll(-14, -20), 1], [ll(30, -62), 2], [ll(-8, -120), 3], [ll(-16, 80), 4], [ll(-55, -10), 5], [ll(0, -40), 6], [ll(-30, 150), 7], [ll(28, 150), 8]]) if (height(d) < -2) buoys.push([d, n])

  // --- scattered plants and rocks ---
  const keep = [[H(0, 2), 7], [H(1.5, 9), 5], [H(-1, -4.5), 4.6], [H(5.6, -2.6), 4], [H(8.6, 3.2), 3.6], [H(-9, 4), 4], [HILL, 3], [L(5.4, 9.8), 5], [L(0.5, 9.5), 2.6], [F(1.4, 9), 4], [F(-9.6, 1.5), 5.2], [P(-8, -2.4), 4], [P(6.2, 0), 5.5], [P(2, 8), 3], [L(14, 4), 2], [E(2, 0), 5], [ember.dir, 7.4], [I(0, 8.4), 3], [town.dir, 7], [W(0, 12), 7], [W(-8.5, 10), 6.5], [W(0, -9), 5], ...doors.map((q) => [q.d, 2.4])]
  const free = (d, gap) => keep.every(([k, m]) => d.dot(k) < 0.98 || far(d, k) > m) && around(d).every((c) => far(d, c.d) > c.r + gap)
  const slope = (d) => { const h = height(d); return Math.max(Math.abs(height(offset(d, 0.5, 0)) - h), Math.abs(height(offset(d, 0, 0.5)) - h)) * 2 }
  const spot = () => { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); return V(s * Math.cos(a), u, s * Math.sin(a)) }
  const isle = [ISLE, PALMS, FAR, ll(-2, -78)]
  for (let i = 0, trees = 0; i < 52000; i++) {
    const d = spot(), h = height(d); if (h < -0.95 || far(d, town.dir) < 40) continue // the town plants its own, below
    const g = regionAt(d), id = g.id === 'town' ? 'harbor' : g.id, near = far(d, g.dir)
    if (h < 0.5) { // the water's edge
      if (id === 'fen' && near < 50 && !platformAt(d) && i % 2 === 0) { if (h > -0.6 && h < 0.12 && r() < 0.5) S.add('reeds', place(d, 0, r() * 6, 0.7 + r() * 0.5)); else if (h < -0.35 && r() < 0.5) S.add('lily', place(d, 0.01, r() * 6, 0.9 + r() * 0.9)) }
      else if (id === 'lake' && h < -0.05 && h > -0.5 && far(d, lake.dir) > 9 && r() < 0.35) S.add('reeds', place(d, 0, r() * 6, 0.6 + r() * 0.4))
      continue
    }
    const sl = slope(d)
    if (trees < 1150 && i % 3 === 0 && sl < 0.62 && h < 13 && free(d, id === 'tropic' ? 1.9 : 1.5)) {
      const s = 0.85 + r() * 0.6, wood = N3(d, 16, 5) // woods and clearings
      if (wood < -0.12 && r() < 0.85) continue
      const palms = id === 'tropic' || far(d, PALMS) < 20 || far(d, isle[3]) < 20
      if (palms) palm(S, d, s, r)
      else if (id === 'harbor') { if (r() < 0.62) broadleaf(S, d, s * 0.95, [0x7a9c44, 0x93ac4c, 0x688c46], r) }
      else if (id === 'lake') broadleaf(S, d, s * 1.1, [0xd8582c, 0xe8923a, 0xc4402c, 0xeab244], r)
      else if (id === 'frost') { if (r() < 0.75) pine(S, d, s, 0x5a8a80, r) }
      else if (id === 'fen') { if (r() < 0.7) { S.add('willow', on(d, r() * 6, 0.05, s * 1.15), [0x9ab058, 0x82a050, 0xb0b860][Math.floor(r() * 3)]); solid(d, 0.4 * s) } }
      else if (r() < 0.55) { S.add('charred', on(d, r() * 6, 0.05, s * 1.1)); solid(d, 0.3 * s) }
      trees++
    } else if (i % 23 === 0 && free(d, 0.5)) { const s = 0.3 + r() * r() * 1.9; if (id === 'ember') { S.add('lavarock', on(d, r() * 6, s * 0.2, s * 1.2)); if (s > 0.45) solid(d, s, 0, 0, s * 1.2, { round: true }) } else rock(S, d, s, id === 'frost') }
  }
  { const rt = rng(31); let n = 0; for (let i = 0; i < 900 && n < 46; i++) { const a = rt() * 6.283, m = 9 + Math.sqrt(rt()) * 20, d = W(Math.cos(a) * m, Math.sin(a) * m), h = height(d); if (h < 0.55 || slope(d) > 0.6) continue
    if (i % 4 === 0) { if (free(d, 0.6)) { rock(S, d, 0.3 + rt() * rt() * 1.1); n++ } } else if (free(d, 2.1)) { broadleaf(S, d, 0.8 + rt() * 0.45, [0x86a848, 0x9ab850, 0xe0a848, 0xe89ab0], rt); n++ } } }
  // --- the sea floor: coral, stones, weed and shells to find when you dive ---
  { const P = [], N = [], I = [], r3 = rng(5) // weed: a clump of long wavy ribbons
    for (let b = 0; b < 7; b++) { const a = b * 2.4, x = Math.cos(a) * 0.06 * b ** 0.6, z = Math.sin(a) * 0.06 * b ** 0.6, h = 0.55 + r3() * 0.45, ca = Math.cos(a * 1.9), sa = Math.sin(a * 1.9), at = P.length / 3; for (let j = 0; j <= 7; j++) { const u = j / 7, w = 0.035 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.16)) + 0.004, l = Math.sin(u * 5 + b) * 0.07 * u + u * u * 0.12; for (const e of [-1, 1]) { P.push(x + ca * l - sa * w * e, u * h, z + sa * l + ca * w * e); N.push(ca * 0.6, 0.7, sa * 0.6) } if (j < 7) { const q = at + j * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeBoundingBox(); parts.weed = { geo: g, cls: Uint8Array.from({ length: P.length / 3 }, (_, i) => (P[i * 3 + 1] > 0.12 ? 6 : 0)), sheet: 'weed', box: g.boundingBox }; mats.weed = weed }
  { const rs = rng(23); for (let i = 0, n = 0; i < 30000 && n < 1500; i++) {
    const u = rs() * 2 - 1, a = rs() * 6.283, s = Math.sqrt(1 - u * u), d = V(s * Math.cos(a), u, s * Math.sin(a)), h = height(d); if (h > -1.5 || h < -5.6 || platformAt(d) || rs() > (N3(d, 7, 21) + 0.5) * 1.5 - 0.25) continue; n++
    const id = regionAt(d).id, warm = id === 'tropic' || id === 'harbor' || id === 'fen', k = rs(), c = [0xf0806a, 0xe8a04a, 0xc878b8, 0x68b8a8, 0xf0c858][Math.floor(rs() * 5)], room = -h - 0.7
    if (k < 0.34) S.add('weed', place(d, h - 0.08, rs() * 6, Math.min(room, 0.9 + rs() * 2.1)), [0x4f8a4a, 0x6a9a40, 0x3a7a5a, 0x9a7a3a][Math.floor(rs() * 4)])
    else if (k < (warm ? 0.66 : 0.42)) S.add('coral' + n % 2, place(d, h - 0.06, rs() * 6, Math.min(room, 0.8 + rs() * 1.5)), c)
    else if (k < 0.8) S.add('rock' + n % 3, place(d, h - 0.2, rs() * 6, 0.4 + rs() * rs() * 1.5))
    else S.add(['shell', 'star', 'clam'][n % 3], place(d, h - 0.02, rs() * 6, 0.8 + rs() * 0.7))
  } }
  for (const q of B.meshes()) cull(q, q.geometry.boundingSphere.center.clone().normalize())
  for (const q of S.meshes()) cull(q, q.boundingSphere.center.clone().normalize())

  // --- grass and flowers: patches are planted as you come near and forgotten when you leave ---
  const tuft = (() => {
    const P = [], N = [], I = []
    for (let b = 0; b < 6; b++) { const a = b * 1.257 + 0.4, h = b ? 0.6 + (b * 0.37 % 0.32) : 1, r0 = b ? 0.075 : 0, x = Math.cos(a) * r0, z = Math.sin(a) * r0, ca = Math.cos(a), sa = Math.sin(a), at = P.length / 3; // six broad leaves with round shoulders, opening out from one point
      for (const [u, w] of [[0, 0.034], [0.5, 0.056], [0.88, 0.04], [1, 0]]) { const l = u * u * (b ? 0.27 : 0.08) * h; for (const e of w ? [-1, 1] : [0]) { P.push(x + ca * l - sa * w * e, u * h, z + sa * l + ca * w * e); N.push(ca * 0.4, 0.9, sa * 0.4) } } I.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4, at + 3, at + 5, at + 4, at + 4, at + 5, at + 6) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I); return g
  })()
  const bloom = new Builder().add('stalk', 0x5c8a3c, T(0, 0.15, 0, 0, 0, 0, 0.011, 0.32, 0.011)).add('bead', 0xe8a030, T(0, 0.325, 0, 0, 0, 0, 0.024, 0.02, 0.024))
  for (let i = 0; i < 6; i++) bloom.add('bead', 0xffffff, T(Math.cos(i * 1.047) * 0.047, 0.32, Math.sin(i * 1.047) * 0.047, 0, -i * 1.047, 0.35, 0.036, 0.008, 0.022))
  const bg = bloom.build(), nearKeep = keep.map(([k, m]) => [k, Math.cos(m * 0.42 / R)]), gc = new THREE.Color(), g2 = new THREE.Color(), NG = 21, beds = new Map(); let lush = 1, turn = 0
  function plant(f, a, b) {
    const rg = rng(f * 9176 + a * 331 + b), gl = [], fl = [], c = onFace(f, (a + 0.5) / NG, (b + 0.5) / NG, V()).clone(), near = nearKeep.filter(([k]) => k.dot(c) > 0.985), posts = colliders.filter((q) => q.d.dot(c) > 0.99).map((q) => [q.d, Math.cos(q.r * 0.95 / R)]), d = V()
    for (let i = 0; i < 360; i++) {
      onFace(f, (a + rg()) / NG, (b + rg()) / NG, d); const g = regionAt(d); if (g.id === 'frost' || (g.id === 'ember' && rg() < 0.9)) continue
      const h = height(d), beach = g.id === 'tropic' ? 1.12 : g.id === 'fen' ? 0.2 : 0.62; if (h < beach || h > 9) continue
      const n = N3(d, 1.9, 9) + 0.5; if (n < 0.3 || rg() > (h - beach) * 2.2 + 0.25 || near.some(([k, q]) => d.dot(k) > q && rg() < 0.75) || posts.some(([k, q]) => d.dot(k) > q) || platformAt(d) || slope(d) > 0.7) continue
      gc.set(g.grass).lerp(g2.set(g.grass2), rg()).multiplyScalar(0.86 + rg() * 0.16); const k = 0.26 + n * 0.24 + rg() * 0.1 + (g.id === 'fen' ? 0.15 : 0)
      gl.push([place(d, h - 0.02, rg() * 6).multiply(T(0, 0, 0, 0, 0, 0, 1.1, k, 1.1)), gc.getHex()])
      if (i % 31 === 0 && g.id !== 'ember') { const col = [0xf0705c, 0xfff6e8, 0xf0b838, 0xb48cd0][Math.floor(rg() * 4)]; for (let j = 0; j < 4; j++) { const q = offset(d, (rg() - 0.5) * 0.9, (rg() - 0.5) * 0.9), hq = height(q); if (hq > 0.6) fl.push([place(q, hq - 0.03, rg() * 6, 0.75 + rg() * 0.5), col]) } }
    }
    const make = (list, geo, mt) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rg() * (i + 1)); [list[i], list[j]] = [list[j], list[i]] } // any part of the list is then spread evenly
      const m = new THREE.InstancedMesh(geo, mt, list.length); list.forEach(([q, h], i) => { m.setMatrixAt(i, q); m.setColorAt(i, gc.setRGB((h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255, THREE.LinearSRGBColorSpace)) }); m.computeBoundingSphere(); m.layers.set(1); m.userData.n = list.length; m.count = Math.round(list.length * lush); all.add(m); return m }
    return { c, m: [gl.length && make(gl, tuft, grass), fl.length && make(fl, bg, flower)].filter(Boolean) }
  }
  const want = V(), RG = GRASS_REACH + 7
  function garden(from, budget) { // plant up to `budget` patches this frame, nearest first
    if (budget === 1 && ++turn % 4) return // four times a second would do; every fourth picture is plenty
    const list = []
    for (let f = 0; f < 6; f++) { const [n, u, w] = AXES[f], z = from.dot(n); if (z < 0.4) continue; const x = Math.atan(from.dot(u) / z) / (Math.PI / 2) + 0.5, y = Math.atan(from.dot(w) / z) / (Math.PI / 2) + 0.5, a = Math.floor(x * NG), b = Math.floor(y * NG); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const p = a + i, q = b + j; if (p < 0 || q < 0 || p >= NG || q >= NG) continue; const dist = far(from, onFace(f, (p + 0.5) / NG, (q + 0.5) / NG, want)); if (dist < RG) list.push([dist, f, p, q]) } }
    list.sort((p, q) => p[0] - q[0]); for (const [, f, p, q] of list) { const k = f * 10000 + p * 100 + q; if (!beds.has(k)) { if (budget-- <= 0) break; beds.set(k, plant(f, p, q)) } }
    for (const [k, b] of beds) { const dist = far(from, b.c); for (const m of b.m) m.visible = dist < RG; if (dist > RG * 2.2) { for (const m of b.m) { all.remove(m); m.dispose() } beds.delete(k) } }
  }

  const flames = fires.map((K) => { const g = new THREE.Group(); g.applyMatrix4(K); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.15 - i * 0.012, 0.75 - i * 0.07, 9, 5, true).translate(0, 0.3, 0), flame); for (const [n, s] of [['aTint', 3], ['aFx', 2]]) m.geometry.setAttribute(n, new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * s), s)); m.position.set(Math.cos(i * 1.6) * 0.1 * (i > 0), 0.12, Math.sin(i * 1.6) * 0.1 * (i > 0)); m.layers.set(1); g.add(m) } all.add(g); return g })

  // --- clouds ---
  const puffs = [], q4 = V()
  for (let i = 0; i < 54; i++) { const s = 3.6 + r() * 5.4, n = 9 + Math.floor(r() * 7), M = place(spot(), 72 + r() * 58, r() * 6); for (let j = 0; j < n; j++) { const u = (j / (n - 1) - 0.5) * 2; q4.set(u * 3.4 * s, (r() * 0.9) * s * (1 - u * u), (r() - 0.5) * 1.8 * s).applyMatrix4(M); puffs.push(q4.x, q4.y, q4.z, (1.25 + r() * 0.9) * s * (1.1 - Math.abs(u) * 0.45)) } }
  const pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); pg.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs), 4)); pg.instanceCount = puffs.length / 4
  const clouds = new THREE.Mesh(pg, cloud); clouds.frustumCulled = false; clouds.layers.set(1); clouds.renderOrder = 20; all.add(clouds)
  const seat = V()
  return {
    all, garden, lush(k) { lush = k; for (const b of beds.values()) for (const m of b.m) m.count = Math.round(m.userData.n * k) },
    cull(from) { for (const h of hide) h.m.visible = h.dir.dot(from) > h.cos }, // `from` is the direction the viewer stands in
    update(dt, t) {
      clouds.rotation.y += dt * 0.0022 * (1 + U.uWx.value.w * 2)
      flames.forEach((g, i) => g.children.forEach((m, j) => { m.scale.set(1 + Math.sin(t * 9 + j * 2) * 0.1, 0.85 + Math.sin(t * 7.3 + j * 1.9 + i) * 0.2, 1 + Math.cos(t * 8 + j) * 0.1); m.rotation.z = Math.sin(t * 5 + j * 2.4) * 0.12 }))
      const u = U.uPlayer.value; seat.set(u.x, u.y, u.z); lamps.forEach((l) => (l.k = l.p.distanceTo(seat) - l.reach)); lamps.sort((a, b) => a.k - b.k)
      U.uLamps.value.forEach((v, i) => { const l = lamps[i]; v.set(l.p.x, l.p.y, l.p.z, l.reach * (0.96 + Math.sin(t * 6 + l.p.x) * 0.03)) })
    },
  }
}

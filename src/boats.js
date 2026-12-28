// Boats anyone can take: the first aboard steers, a second person can ride along.
import * as THREE from 'three'
import { Builder, R, T, V, angle, clamp, lerp, offset, smooth } from './geo.js'
import { P, at, flat, save, scene, step } from './core.js'
import { BOATS, PAINTS, RIGS } from './data.js'
import { one, paint, parts } from './assets.js'
import { U, plain, swell } from './render.js'
import { blocked, ground, height, platformAt, region } from './world.js'
import { stand } from './actors.js'
import { ring, splash } from './splash.js'
import { net } from './net.js'
import { crowd } from './crowd.js'
import { sfx } from './audio.js'

export const boats = []; const LONG = 3.5
// the houseboat: a cabin with a roof, a stove pipe, a window with a light in it and a box of flowers. In metres, sitting behind the rower's back
let cabinG; export function cabin() {
  cabinG ??= (() => { const B = new Builder(), z = 0.98; B.add('box', 0xf4e6cc, T(0, 0.62, z, 0, 0, 0, 0.98, 0.74, 0.86)).add('box', 0x8a5a38, T(0, 0.28, z, 0, 0, 0, 1.04, 0.07, 0.92)); for (const s of [-1, 1]) { B.add('box', 0xcf4a38, T(s * 0.3, 1.13, z, 0, 0, -s * 0.62, 0.78, 0.06, 1.06)).add('box', 0x6b4329, T(s * 0.5, 0.63, z, 0, 0, 0, 0.02, 0.36, 0.4)).add('box', 0xffe08a, T(s * 0.508, 0.65, z, 0, 0, 0, 0.02, 0.26, 0.3), { glow: true }).add('box', 0x8a5a38, T(s * 0.55, 0.42, z, 0, 0, 0, 0.1, 0.09, 0.42)); for (const i of [-1, 0, 1]) B.add('ball', [0xf07a8a, 0xffd166, 0xf4f0ea][i + 1], T(s * 0.56, 0.5, z + i * 0.13, 0, 0, 0, 0.06)) }
    for (const f of [-1, 1]) B.add('cone4', 0xf4e6cc, T(0, 1.13, z + f * 0.415, 0, 0, 0, 0.6, 0.32, 0.02)); B.add('box', 0x3f7f96, T(0, 0.55, z - 0.44, 0, 0, 0, 0.32, 0.56, 0.03)).add('ball', 0xffd166, T(0.1, 0.55, z - 0.465, 0, 0, 0, 0.025)).add('cyl', 0x4a4650, T(0.26, 1.36, z + 0.22, 0, 0, 0, 0.055, 0.44, 0.055)).add('cyl', 0x4a4650, T(0.26, 1.59, z + 0.22, 0, 0, 0, 0.08, 0.04, 0.08)); return B.build() })()
  return new THREE.Mesh(cabinG.clone(), plain)
}
// the boat was modelled with its oars lying in it; take them out, so real ones can move
function bare(geo) {
  const P = geo.attributes.position, I = geo.index, ids = new Map(), id = []; for (let i = 0; i < P.count; i++) { const k = `${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`; if (!ids.has(k)) ids.set(k, ids.size); id.push(ids.get(k)) }
  const up = [...Array(ids.size).keys()], f = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x }; for (let i = 0; i < I.count; i += 3) { const a = f(id[I.getX(i)]); up[f(id[I.getX(i + 1)])] = a; up[f(id[I.getX(i + 2)])] = f(a) }
  const box = new Map(); for (let i = 0; i < P.count; i++) { const k = f(id[i]), b = box.get(k) || box.set(k, [9, -9, 9, -9]).get(k); b[0] = Math.min(b[0], P.getX(i)); b[1] = Math.max(b[1], P.getX(i)); b[2] = Math.min(b[2], P.getZ(i)); b[3] = Math.max(b[3], P.getZ(i)) }
  const loose = (k) => { const b = box.get(k); return Math.abs(b[2] + b[3]) / 2 > 0.12 && (b[0] + b[1]) / 2 > 0.2 }, keep = []; for (let i = 0; i < I.count; i += 3) if (!loose(f(id[I.getX(i)]))) keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2))
  const g = geo.clone(); g.setIndex(keep); return g
}
// oars: they turn about a pin on each side. a: swept forward or back, e: raised or dipped
const PIN = [0.74, 0.42, 0.0], AWAY = 1.32, SWEEP = 0.56, m4 = new THREE.Matrix4(), ox = V(), oy = V(), oz = V()
function oar(b, i) { // where oar i is in its stroke
  const k = b.pull[i], c = Math.cos(b.beat), s = Math.sin(b.beat) * Math.sign(k || 1), w = Math.min(1, Math.abs(k)), dip = smooth(-0.15, 0.45, s) * w
  return { a: lerp(1.28, c * SWEEP * w, b.work), e: lerp(-0.13, -0.17 - dip * 0.36, b.work), roll: lerp(0, (1 - dip) * 1.1, b.work), dip }
}
const outward = (i, { a, e }, o) => o.set((i ? 1 : -1) * Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e))
export function grips(b) { return [0, 1].map((i) => { const d = outward(i, oar(b, i), V()); return V((i ? 1 : -1) * PIN[0], PIN[1] - 0.2, PIN[2] + 0.45).addScaledVector(d, -0.47) }) } // in the rower's own space
function row(b, dt) {
  const on = b.seats[0] ? 1 : 0, mine = P.boat === b && P.seat === 0, th = mine ? b.thrust : Math.abs(b.v) > 0.5 ? Math.sign(b.v) : 0, st = mine ? b.steer : 0, want = [clamp(th + st * 0.9, -1, 1), clamp(th - st * 0.9, -1, 1)]
  const busy = Math.max(Math.abs(want[0]), Math.abs(want[1])) > 0.15, was = Math.sin(b.beat); b.work = lerp(b.work, on, 1 - Math.exp(-5 * dt)); for (const i of [0, 1]) b.pull[i] = lerp(b.pull[i], want[i], 1 - Math.exp(-4 * dt))
  if (busy) b.beat += dt * (Math.sin(b.beat) > 0 ? 4.6 : 6.4); else if (Math.abs(Math.sin(b.beat)) > 0.1 || Math.cos(b.beat) < 0) b.beat += dt * 4
  const now = Math.sin(b.beat), near = b.g.visible && angle(b.dir, P.dir) * R < 45
  b.oars.forEach((m, i) => { const q = oar(b, i), s = i ? 1 : -1; outward(i, q, oy); oz.set(0, 0, 1).addScaledVector(oy, -oy.z).normalize(); ox.crossVectors(oy, oz); m.quaternion.setFromRotationMatrix(m4.makeBasis(ox, oy, oz)); m.rotateY(q.roll * s); m.position.set(s * PIN[0], PIN[1], PIN[2])
    if (busy && near && q.dip > 0.5 && b.dipped[i] < 0.5) { const t = m.localToWorld(V(0, AWAY, 0)).normalize(); splash(t, 4, 0.45); if (i === (b.pull[0] > b.pull[1] ? 0 : 1) || !i) sfx.row() } if (near && b.dipped[i] > 0.5 && q.dip < 0.5) ring(m.localToWorld(V(0, AWAY, 0)).normalize(), 0.3); b.dipped[i] = q.dip }); void was; void now
}
export function coast(c) { // the nearest place on this shore with open water in front of it
  let best = null; const o = V(); for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283, p = (m) => offset(c, Math.cos(a) * m, Math.sin(a) * m); for (let m = 14; m < 75; m += 1) if (height(p(m)) < -1) { if (height(p(m + 8)) < -1.2 && height(p(m + 18)) < -1.5 && (!best || m < best.m)) best = { m, d: p(m), o: p(m + 6) }; break } } void o; return best
}
export function buildBoats() {
  // boards and two benches, which also keep the sea out of the hull
  const inside = new Builder().add('cyl', 0x8a5a38, T(0, 0, 0, 0, 0, 0, 0.54, 0.03, 1.08)); for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) inside.add('box', 0x6b4329, T(x, 0.018, 0, 0, 0, 0, 0.018, 0.012, 2 * 1.06 * Math.sqrt(1 - (x / 0.54) ** 2)))
  for (const z of [-0.5, 0.8]) inside.add('box', 0xb67d4c, T(0, 0.19, z, 0, 0, 0, z > 0 ? 0.9 : 1.14, 0.06, 0.28)); for (const s of [-1, 1]) inside.add('cyl', 0x3a3440, T(s * PIN[0], 0.30, PIN[2], 0, 0, 0, 0.022, 0.26, 0.022)).add('tor', 0x3a3440, T(s * PIN[0], PIN[1], PIN[2], 0, Math.PI / 2, 0, 0.045)); const hull = bare(parts.boat.geo), floorG = inside.build()
  BOATS.forEach((b, i) => {
    const g = new THREE.Group(), m = one('boat', { 4: b.col }), oars = [one('oar'), one('oar')], q = parts.boat.box, w = q.max.x - q.min.x, l = q.max.z - q.min.z, k = LONG / Math.max(w, l); m.scale.setScalar(k); if (w > l) m.rotation.y = -Math.PI / 2; m.position.y = 0.17; m.geometry.setIndex(hull.index); g.add(m, ...oars, new THREE.Mesh(floorG, plain)); scene.add(g)
    let dir, face; const c = region[b.region].dir; if (b.coast) { const s = coast(c); dir = s.d; face = flat(s.o.clone().sub(s.d), s.d) } else { dir = offset(c, ...b.at); face = flat(offset(dir, Math.sin(b.yaw), Math.cos(b.yaw)).sub(dir), dir) }
    boats.push({ i, g, hull: m, own: b.col, col: b.col, rig0: b.rig || 0, rig: 0, k, wide: w > l, fast: b.fast || 1, off: !!b.town, home: [dir, face], dir: dir.clone(), face: face.clone(), to: null, v: 0, turn: 0, seats: [0, 0], wake: 0, bob: i * 1.7, oars, beat: 0, work: 0, pull: [0, 0], dipped: [0, 0], thrust: 0, steer: 0 })
  })
}
export function setBoat(i, [d, f, s], jump) { const b = boats[i]; b.seats = s; const dir = d ? V(...d) : b.home[0].clone(), face = f ? V(...f) : b.home[1].clone(); if (P.boat === b && P.seat === 0 && s[0] === net.id) return; b.to = { dir, face }; if (jump || angle(dir, b.dir) * R > 12) { b.dir.copy(dir); b.face.copy(face) } }
export const boatNear = (d, max = 4) => boats.reduce((a, b) => { const q = angle(b.dir, d) * R; return !b.off && q < max && (!a || q < a.q) && b.seats.includes(0) ? { b, q } : a }, null)?.b
const wet = (d) => height(d) < -0.12 && !platformAt(d)
const free = (b, d, f) => [1.6, 0.8, 0, -0.8, -1.5].every((m) => wet(step(d, f, m))) && !blocked(step(d, f, 1), b.dir, 0.7) && !blocked(d, b.dir, 0.9) && boats.every((o) => o === b || o.off || angle(o.dir, d) * R > 1.9 || angle(o.dir, d) > angle(o.dir, b.dir))
function slide(b, dt) { // scrape along whatever is in the way instead of stopping dead
  for (const a of [0.7, -0.7, 1.35, -1.35]) { const nd = step(b.dir, b.face.clone().applyAxisAngle(b.dir, a), b.v * Math.cos(a) * dt); if (free(b, nd, b.face)) { b.dir.copy(nd); b.v *= 1 - 0.6 * dt; const nf = b.face.clone().applyAxisAngle(b.dir, a * 0.5 * dt); if (free(b, b.dir, nf)) b.face.copy(nf); return true } } return false
}
export function sail(b, thrust, steer, dt) { // called by whoever is steering
  b.thrust = thrust; b.steer = steer; const top = (save.gear.oars ? 10.5 : 7.5) * b.fast * (thrust < 0 ? 0.45 : 1), drive = Math.sin(b.beat) > 0 ? 1.45 : 0.45 // the boat surges while the blades are in the water
  b.v = lerp(b.v, thrust * top, 1 - Math.exp(-(thrust ? 0.95 * drive : 0.55) * dt)); if (!thrust && Math.abs(b.v) < 0.03) b.v = 0
  b.turn = lerp(b.turn, steer * clamp(0.35 + Math.abs(b.v) * 0.14, 0, 1.15) * (b.v < -0.2 ? -1 : 1), 1 - Math.exp(-4 * dt)); const nf = b.face.clone().applyAxisAngle(b.dir, -b.turn * dt); if (free(b, b.dir, nf)) b.face.copy(nf); else b.turn *= 0.3
  if (b.v) { const nd = step(b.dir, b.face, b.v * dt); if (free(b, nd, b.face)) b.dir.copy(nd); else if (!slide(b, dt)) { if (Math.abs(b.v) > 1.2) { sfx.thud(); splash(step(b.dir, b.face, Math.sign(b.v) * 1.6), 10, 0.8) } b.v *= -0.3 } } flat(b.face, b.dir); b.to = null
}
export function landing(b) { // the closest spot beside the boat where you can stand
  let best = null; for (const m of [1.6, 2.2, 2.9, 3.7]) for (let i = 0; i < 20; i++) { const d = offset(b.dir, Math.cos(i / 20 * 6.283) * m, Math.sin(i / 20 * 6.283) * m), g = ground(d); if (g.h > -0.75 && g.h < 1.7 && !blocked(d, b.dir, 0.1)) { const c = m + (g.h < 0 ? 0.8 : 0); if (!best || c < best.c) best = { d, c } } if (best && m < 3) continue } return best?.d
}
const seat = V(), tilt = new THREE.Quaternion(), ax = V()
export function seatOf(b, s) { const f = b.face, d = step(b.dir, f, s ? 0.85 : -0.45); return { dir: d, face: f, h: 0.32 + ride(b) } }
const ride = (b) => Math.sin(b.bob) * (0.03 + U.uWx.value.w * 0.03) + swell(b.dir, -height(b.dir)) // how high the sea lifts it
function dye(b) { // whoever steers brings their own colour
  const id = b.seats[0], look = id && (id === net.id ? save.look : crowd.get(id)?.look), want = (look && look.rig) || b.rig0
  if (want !== b.rig) { b.rig = want; if (b.fit) { b.g.remove(b.fit); b.fit.geometry.dispose(); b.fit = null } const n = RIGS[want]?.model; if (n === 'b_house') { b.fit = cabin(); b.fit.position.y = 0.06; b.g.add(b.fit) } else if (n) { b.fit = one(n); b.fit.scale.setScalar(b.k); if (b.wide) b.fit.rotation.y = -Math.PI / 2; b.fit.position.y = 0.17; b.g.add(b.fit) } }
  if (!look) return; const col = PAINTS[look.boat || 0]?.col ?? b.own; if (col === b.col) return; b.col = col; const g = b.hull.geometry.attributes; paint(g.aTint.array, g.aFx.array, 0, parts.boat.cls, { 4: col }); g.aTint.needsUpdate = true
}
export function updateBoats(dt, t) {
  for (const b of boats) {
    b.bob += dt * 1.6; if (b.shove) { const l = b.shove.length(), d = step(b.dir, b.shove.clone().divideScalar(l), l * dt); if (height(d) < -0.5) b.dir.copy(d); b.shove.multiplyScalar(Math.exp(-3 * dt)); if (l < 0.2) b.shove = null } // knocked aside
    if (b.to) { const k = 1 - Math.exp(-7 * dt), d = angle(b.dir, b.to.dir) * R; if (!b.seats[0]) b.v = 0; else b.v = lerp(b.v, d * 7, 0.2); b.dir.lerp(b.to.dir, k).normalize(); b.face.lerp(b.to.face, k); flat(b.face, b.dir) }
    b.g.visible = !b.off && angle(b.dir, P.dir) * R < 95; if (!b.g.visible) continue; dye(b)
    const sea = U.uWx.value.w; stand(b.g, b.dir, R + ride(b) + 0.12, b.face); b.g.quaternion.multiply(tilt.setFromAxisAngle(ax.set(0, 0, 1), Math.sin(b.bob * 0.7 + b.i) * (0.03 + sea * 0.1) + b.turn * 0.09)).multiply(tilt.setFromAxisAngle(ax.set(1, 0, 0), -clamp(b.v, -4, 9) * 0.012 + Math.sin(b.bob * 0.9) * (0.012 + sea * 0.07) - (b.work * Math.sin(b.beat) * Math.min(1, Math.abs(b.v)) * 0.018)))
    b.g.updateMatrixWorld(true); row(b, dt)
    const v = Math.abs(b.v); b.wake -= dt * (0.4 + v * 0.5); if (v > 0.8 && b.wake <= 0) { b.wake = 0.5; ring(step(b.dir, b.face, -1.5 * Math.sign(b.v)), 0.16 + v * 0.05); if (v > 4) splash(step(b.dir, b.face, 2.25), 3, 0.38) }
  }
}
export { seat, at }

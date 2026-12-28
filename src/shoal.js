// The fish you can see: real ones, at their own depth, that shy away from swimmers and throw a shadow on the sea floor.
import * as THREE from 'three'
import { R, V, angle, clamp, frame, lerp, offset } from './geo.js'
import { P, scene, step } from './core.js'
import { FISH, OPEN, RARITY } from './data.js'
import { bitesNow } from './weather.js'
import { dye, mats, parts } from './assets.js'
import { model, murk, own } from './render.js'
import { stand } from './actors.js'
import { fishable, height, specialAt, watersAt } from './world.js'
import { splash } from './splash.js'

const geos = {}, skins = {}
function body(f) { // one metre long, head towards +z, with the tail marked for the swimming bend
  if (geos[f.id]) return geos[f.id]; const p = parts[f.id], b = p.box, L = b.max.x - b.min.x, g = p.geo.clone()
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1 / L, 1 / L, 1 / L)).multiply(new THREE.Matrix4().makeTranslation(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2)))
  const q = g.attributes.position, n = q.count, fx = new Float32Array(n * 2); for (let i = 0; i < n; i++) { fx[i * 2 + 1] = clamp(0.5 - q.getZ(i)); fx[i * 2] = p.cls[i] === 5 ? 1 : 0 } g.setAttribute('aFx', new THREE.BufferAttribute(fx, 2)); g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(n * 3).fill(255), 3, true)); if (p.hue) dye(g, p.hue); g.deleteAttribute('color'); g.computeBoundingBox(); { const z = g.boundingBox.max.z, m = V(0, 0, 0); let k = 0; for (let i = 0; i < n; i++) if (q.getZ(i) > z - 0.05) { m.x += q.getX(i); m.y += q.getY(i); k++ } g.userData.mouth = m.divideScalar(k || 1).setZ(z - 0.02) } return (geos[f.id] = g) // mouth: where a hook sits
}
const skin = (s) => (skins[s] ??= model(mats[s].uniforms.tMap.value, mats[s].uniforms.tNrm.value, { double: true, soft: 0.2, swim: 7 }))
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); for (const [n, k] of [['aTint', 3], ['aFx', 2]]) flat.setAttribute(n, new THREE.BufferAttribute(new Float32Array(4 * k), k))
export function swimmer() {
  const g = new THREE.Group(), beat = { value: V(Math.random() * 6, 1, 0) }, mine = {}, dressed = (n) => (mine[n] ??= own(skin(n), { uBeat: beat })), s = new THREE.Mesh(flat, murk.clone()); for (const u in murk.uniforms) if (u !== 'uK') s.material.uniforms[u] = murk.uniforms[u]; s.material.uniforms.uK = { value: 1 }
  s.layers.set(1); s.renderOrder = 2; scene.add(g, s); const q = { g, s, m: null, f: null, len: 0.5, dir: null, face: V(), v: 0.4, t: Math.random() * 9, wait: 0, h: -1, run: 0, tilt: 0, kid: 1 }
  q.be = (f, len) => { q.f = f; q.len = len; if (!q.m) { q.m = new THREE.Mesh(body(f), dressed(parts[f.id].sheet)); g.add(q.m) } else { q.m.geometry = body(f); q.m.material = dressed(parts[f.id].sheet) } g.scale.setScalar(len) }
  // the tail beats harder the faster it goes, and the body bends into a turn. kick: how hard it is trying (1 cruising, 3 fleeing)
  const last = V(), side = V(); let turn = 0
  q.beat = (dt, kick = 1) => { side.crossVectors(q.dir, q.face); const w = last.lengthSq() ? clamp(-last.dot(side) / Math.max(dt, 0.004), -5, 5) : 0; last.copy(q.face); turn = lerp(turn, w * 0.22, 1 - Math.exp(-7 * dt)); beat.value.x += dt * (4.2 + kick * 4.6) * (1.25 - Math.min(q.len, 2) * 0.28); beat.value.y = lerp(beat.value.y, 0.55 + kick * 0.42 + Math.abs(turn) * 0.4, 1 - Math.exp(-6 * dt)); beat.value.z = turn; g.rotateZ(-turn * 0.45) }
  q.show = (v) => { g.visible = s.visible = v }
  q.place = (light) => { // the body, and below it the shadow, pushed away from the light
    stand(g, q.dir, R + q.h, q.face); g.rotateX(q.tilt); const floor = Math.max(height(q.dir) + 0.06, q.h - 1.5), drop = q.h - floor, up = Math.max(0.35, light.dot(q.dir)); const d = step(q.dir, light, -drop / up * 0.8)
    s.visible = g.visible && drop > 0.1; if (s.visible) { stand(s, d, R + floor, q.face); const k = q.len * (1 + drop * 0.35); s.scale.set(k * 0.62, 1, k * 1.25); s.material.uniforms.uK.value = 1 / (1 + drop * 0.35) }
  }
  q.mouth = (out) => { g.updateWorldMatrix(true, false); return out.copy(q.m.geometry.userData.mouth).applyMatrix4(g.matrixWorld) }
  q.hang = (d) => { q.dir = d.clone().addScaledVector(q.face, -(q.len * 0.48 * Math.cos(q.tilt)) / R).normalize() } // the mouth stays over d and the body trails behind it
  q.show(false); return q
}
export const looks = (f, cm) => clamp(0.34 + cm / 105, 0.42, f.at === 'open' || f.at === 'trench' || f.at === 'wreck' ? 4.2 : 2.9) // drawn a little larger than life, so small ones can still be seen
export const shoal = []
export const near = (d, m) => shoal.some((s) => s.dir && angle(s.dir, d) * R < m)
export function fillShoal(n = 26) { for (let i = 0; i < n; i++) shoal.push(swimmer()) }
export function hideShoal() { for (const s of [...shoal, ...mad]) s.show(false) }
function choose(d) { const at = watersAt(d).id, s = specialAt(d)?.id, l = FISH.filter((f) => (f.at === at || f.at === s) && !f.legend && bitesNow(f, d)); let k = Math.random() * l.reduce((a, f) => a + RARITY[f.rare].w, 0); for (const f of l) if ((k -= RARITY[f.rare].w) <= 0) return f; return l[0] }
export function updateShoal(dt, light, reach = 40) {
  for (let i = 0; i < shoal.length; i++) {
    const s = shoal[i]
    if (!s.dir || angle(s.dir, P.dir) * R > reach) {
      s.show(false); if ((s.wait -= dt) > 0) continue; s.wait = 0.25; const q = Math.random() * 6.28, k = (s.dir ? 20 : 6) + Math.random() * 18, d = offset(P.dir, Math.cos(q) * k, Math.sin(q) * k), hd = height(d); if (hd > -0.95 || !fishable(d)) continue
      const mate = i % 3 && shoal[i - (i % 3)]; s.dir = d; const f = frame(d); s.face.copy(f.X).multiplyScalar(Math.cos(q)).addScaledVector(f.Z, Math.sin(q))
      if (mate?.dir && mate.f && angle(mate.dir, P.dir) * R < reach && RARITY.indexOf(RARITY[mate.f.rare]) < 2 && mate.f.at !== OPEN.id) { const m = offset(mate.dir, Math.cos(q) * 1.1, Math.sin(q) * 1.1); if (height(m) < -0.95) { s.dir = m; s.face.copy(mate.face); s.lead = mate } } else s.lead = null // small fish keep company
      const kind = s.lead ? s.lead.f : choose(s.dir); if (!kind) { s.dir = null; continue } s.be(kind, looks(kind, lerp(kind.cm[0], kind.cm[1], Math.random() ** 1.6))); s.v = 0.35 + Math.random() * 0.45; s.deep = 0.12 + Math.random() * 0.75; s.h = Math.max(height(s.dir) + 0.35, -0.5 - s.deep * 1.6)
    }
    s.g.visible = true; s.t += dt; const hd = height(s.dir), me = angle(s.dir, P.dir) * R, scared = P.swim && me < 3.4 + (P.speed > 2.5 ? 1.6 : 0)
    if (scared) { s.run = 1.2; const a = s.dir.clone().sub(P.dir).normalize().applyAxisAngle(s.dir, Math.sin(s.t * 6 + i) * 0.5); s.face.lerp(a, 1 - Math.exp(-9 * dt)) } s.run = Math.max(0, s.run - dt)
    s.face.applyAxisAngle(s.dir, Math.sin(s.t * 0.7 + i) * dt * 0.75); if (s.lead?.dir && !s.run) s.face.lerp(s.lead.face, 1 - Math.exp(-1.5 * dt)); s.face.addScaledVector(s.dir, -s.face.dot(s.dir)).normalize()
    const v = s.v * (s.run ? 6 : 1), on = step(s.dir, s.face, 0.5 + s.len * 0.7); if (height(on) < -0.8) s.dir.copy(step(s.dir, s.face, v * dt)); else s.face.applyAxisAngle(s.dir, dt * (s.run ? 7 : 2.8))
    const top = -0.24 - s.len * 0.13, bed = hd + 0.12 + s.len * 0.16, want = clamp(lerp(top - 0.15, Math.max(bed, top - 2.8), s.deep + Math.sin(s.t * 0.23 + i) * 0.18), Math.min(bed, top), top), old = s.h; s.h = lerp(s.h, want, 1 - Math.exp(-1.2 * dt)); s.tilt = lerp(s.tilt, clamp(-(s.h - old) / Math.max(dt, 0.001) * 0.5, -0.5, 0.5), 0.1)
    s.place(light); s.beat(dt, s.run ? 3.2 : 0.75 + s.v * 0.8 + Math.max(0, Math.sin(s.t * 0.9 + i * 2)) * 0.5)
  }
}
// a feeding frenzy: a crowd of fish going round and round just under the surface, leaping out of the water one after another. c: where, or null when it is over
const mad = []; let pond = null
export function frenzy(dt, light, c) {
  if (!c && !mad.some((s) => s.g.visible)) return; if (!mad.length) for (let i = 0; i < 16; i++) mad.push(Object.assign(swimmer(), { a: i * 2.4, r: 0.9 + (i % 5) * 0.95, turn: i % 4 ? 1 : -1 }))
  if (c && c !== pond) { // a new place: two or three kinds that live there, the rarer the better
    pond = c; const at = watersAt(c).id, l = FISH.filter((f) => f.at === at && !f.legend && bitesNow(f, c)).sort((a, b) => b.rare - a.rare || Math.random() - 0.5), kinds = [l[0], l[1], l[l.length - 1]].filter(Boolean)
    for (const [i, s] of mad.entries()) { const f = kinds[i % 5 ? i % 2 ? 1 : 2 : 0] || kinds[0]; s.dir = null; s.show(false); if (!f) continue; s.be(f, clamp(looks(f, lerp(f.cm[0], f.cm[1], 0.35 + Math.random() * 0.4)), 0.6, 1.25)); s.dir = c; s.h = -1.6; s.deep = 0.3 + Math.random() * 0.5; s.v = 1.5 + Math.random() * 1.1; s.leap = -1; s.rest = 0.6 + i * 0.35 }
  }
  for (const s of mad) {
    if (!s.dir || (!c && s.h < -1.4)) { s.show(false); continue } let r = s.r; for (let k = 0; k < 3; k++) { s.dir = offset(pond, Math.cos(s.a) * r, Math.sin(s.a) * r); if (height(s.dir) < -0.7) break; r *= 0.55 } // keep off the shore
    const v = s.leap >= 0 ? 3.4 : s.v; s.a += s.turn * v * dt / Math.max(r, 0.8); const on = offset(pond, Math.cos(s.a + s.turn * 0.12) * r, Math.sin(s.a + s.turn * 0.12) * r); s.face.copy(on).sub(s.dir); s.face.addScaledVector(s.dir, -s.face.dot(s.dir)).normalize(); const old = s.h
    if (s.leap >= 0) { const was = s.leap; s.leap += dt / 0.95; const k = s.leap; s.h = lerp(-0.45, 0.35 + s.high, 4 * k * (1 - k)); if ((was < 0.14 && k >= 0.14) || (was < 0.86 && k >= 0.86)) splash(s.dir, 10, 1.1); if (k >= 1) { s.leap = -1; s.rest = 1.2 + Math.random() * 2.6 } } else { s.h = lerp(s.h, c ? Math.max(-s.deep, height(s.dir) + 0.3) : -1.7, 1 - Math.exp(-2.4 * dt)); if (c && (s.rest -= dt) < 0) { s.leap = 0; s.high = 0.5 + Math.random() * 0.8 } }
    s.g.visible = true; s.tilt = lerp(s.tilt, clamp(-Math.atan2((s.h - old) / Math.max(dt, 0.001), v), -1.1, 1.1), 1 - Math.exp(-16 * dt)); s.place(light); s.beat(dt, 2.6)
  }
  if (!c && !mad.some((s) => s.g.visible)) pond = null
}
// where the crowd gathers when the whole island goes mad: open water close to you
let spot = null
export function wild() { if (spot && angle(spot, P.dir) * R < 26) return spot; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, m = 6 + Math.random() * 11, d = offset(P.dir, Math.cos(a) * m, Math.sin(a) * m); if (height(d) < -1.1 && fishable(d)) return (spot = d) } return (spot = null) }

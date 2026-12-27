// Places that bite back: sharks, jellyfish, a serpent and something with arms. Red flags float round each one.
import * as THREE from 'three'
import { Builder, R, T, V, angle, clamp, frame, lerp, ll, offset } from './geo.js'
import { G, P, at, cam, flat, scene, step } from './core.js'
import { DANGERS, FOES } from './data.js'
import { fx, mats, one, paint, parts } from './assets.js'
import { floatAt, haul } from './adrift.js'
import { wounded } from './foe.js'
import { gum, lurk, own, plain, scaly } from './render.js'
import { height } from './world.js'
import { stand } from './actors.js'
import { bubbles, ring, splash } from './splash.js'
import { arc, flare, hitstop, nudge, puff, punch, warn } from './fx.js'
import { jolt, strike } from './events.js'
import { flash } from './weather.js'
import { net } from './net.js'
import { ui } from './ui.js'
import { dread, sfx } from './audio.js'

export const zones = DANGERS.map((z) => ({ ...z, d: ll(...z.ll), live: null, warned: -99 }))
export const WHO = { shark: 'A shark', jelly: 'A jellyfish', serpent: 'The sea serpent', kraken: 'Something with too many arms', deep: 'The thing at the bottom of the Long Drop', lava: 'The volcano', bolt: 'Lightning', rock: 'A falling rock' }
let sore = 0
export function hurt(n, what, from = null) { G.blow = from; if (P.safe || G.t < sore || ['down', 'drown', 'ashore', 'title', 'style'].includes(G.mode) || P.room) return false; sore = G.t + 0.7; net.send({ t: 'ouch', d: n, w: what }); return true } // the shared world takes the health away
const put = (g, d, h, f) => stand(g, d, R + h, f), body = (n, s = 1) => { const g = new THREE.Group(), m = one(n); m.scale.setScalar(s); g.add(m); g.m = m; if (KIND[n]) limber(g, m, n); scene.add(g); return g }
// Bodies that bend. kind: how the thing is built. bend: 0 swims / 1 stands up, side to side, phase, curl. jaw: hinge height, hinge depth, how far open, how far down the jaw reaches
const KIND = { shark2: { bend: [0, 0.3, 0, 0], jaw: [-9, 0.62, 0, 0] }, sharkjaw: { bend: [0, 0.3, 0, 0], jaw: [-0.055, 0.67, 0, 0] }, serpent: { bend: [1, 0.25, 0, 0], jaw: [2.62, 0.62, 0, 0] }, serpentjaw: { bend: [1, 0.25, 0, 0], jaw: [2.66, 0.66, 0, 0] }, tentacle: { bend: [1, 0.5, 0, 0], jaw: [99, 99, 0, 0] } }
export function limber(g, m, n) { const k = KIND[n], u = { uBend: { value: new THREE.Vector4(...k.bend) }, uJaw: { value: new THREE.Vector4(...k.jaw) }, uHinge: { value: 0 } }; m.material = own(m.material, u, { BEND: 1 }); g.bend = u.uBend.value; g.jaw = u.uJaw.value; g.hinge = u.uHinge; m.frustumCulled = false; return g }
const foam = (d, n, w, v = 3) => { for (let i = 0; i < n * 1.6; i++) puff(at(offset(d, (Math.random() - 0.5) * w, (Math.random() - 0.5) * w), 0.05), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(v).addScaledVector(d, v * 0.8), d, { l: 0.4 + Math.random() * 0.3, s: 0.03 + Math.random() * 0.035, grow: 0, g: 8, c: 0xeefaff, glow: false }) }
const ram = (k, from) => { const b = P.boat; if (!b) return; b.bob += k * 3; b.v *= 1 - 0.6 * k; b.shove = flat(b.dir.clone().sub(from), b.dir).multiplyScalar(5 * k); jolt(0.35 * k); sfx.thud() } // the boat is knocked aside
// a shark is two models: the body, and the lower jaw that swings down from it
export function sharkBody(s) { const g = body('shark2', s), j = one('sharkjaw'); g.m.add(j); const k = limber({}, j, 'sharkjaw'); j.material.uniforms.uBend.value = g.bend; g.open = (v) => { g.jaw.z = v * 0.34; k.hinge.value = 0.0001 + v * 0.72 }; g.jawm = j; return g }
// The serpent's mouth: the lower jaw is a loose piece of the model. It gets a hinge, and behind it a dark throat, a tongue and teeth from below
let chop = null
function mouthParts() {
  if (chop) return chop; const p = parts.serpent, P3 = p.geo.attributes.position, I = p.geo.index, n = P3.count, key = new Map(), up = Int32Array.from({ length: n }, (_, i) => i), f = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x }
  for (let i = 0; i < n; i++) { const k = `${P3.getX(i).toFixed(3)},${P3.getY(i).toFixed(3)},${P3.getZ(i).toFixed(3)}`; if (key.has(k)) up[f(i)] = f(key.get(k)); else key.set(k, i) } for (let i = 0; i < I.count; i += 3) { const a = f(I.getX(i)); up[f(I.getX(i + 1))] = a; up[f(I.getX(i + 2))] = f(a) }
  const box = new Map(); for (let i = 0; i < n; i++) { const r = f(i), b = box.get(r) || box.set(r, [9, -9, 9, -9, 9]).get(r); b[0] = Math.min(b[0], P3.getX(i)); b[1] = Math.max(b[1], P3.getX(i)); b[2] = Math.min(b[2], P3.getY(i)); b[3] = Math.max(b[3], P3.getY(i)); b[4] = Math.min(b[4], P3.getZ(i)) }
  const low = (i) => { const b = box.get(f(i)); return b[1] - b[0] > 0.4 && b[3] < 2.8 && b[4] > 0.5 }, head = [], jaw = []; for (let i = 0; i < I.count; i += 3) (low(I.getX(i)) ? jaw : head).push(I.getX(i), I.getX(i + 1), I.getX(i + 2)); return (chop = { head, jaw })
}
const bits = (list) => { const B = new Builder(); for (const q of list) B.add(...q); return B.build() }
let gumG, toothG; function serpentHead(s) {
  const c = mouthParts(), g = body('serpent', s), j = one('serpent'); g.m.geometry.setIndex(c.head); j.geometry.setIndex(c.jaw); g.m.add(j); const k = limber({}, j, 'serpentjaw'); j.material.uniforms.uBend.value = g.bend
  const red = 0x5a1220, deep = 0x24060c, pink = 0xd8687a, bone = 0xf6eedc; gumG ??= bits([['ball', red, T(0, 2.705, 1.02, 0.02, 0, 0, 0.215, 0.045, 0.5)], ['ball', deep, T(0, 2.7, 0.74, 0, 0, 0, 0.19, 0.085, 0.26)]])
  toothG ??= bits([['ball', red, T(0, 2.63, 0.66, 0, 0, 0, 0.2, 0.09, 0.2)], ['ball', red, T(0, 2.655, 1.03, 0, 0, 0, 0.238, 0.075, 0.5)], ['ball', pink, T(0, 2.715, 1.02, 0.05, 0, 0, 0.09, 0.035, 0.4)], ...[-1, 1].flatMap((e) => [0.92, 1.05, 1.18, 1.3].map((z, i) => ['cone', bone, T(e * (0.215 - i * 0.022 - (i > 2 ? 0.03 : 0)), 2.755, z, 0, 0, 0, 0.032, 0.14 + (i === 2 ? 0.05 : 0), 0.032)])), ['cone', bone, T(0.07, 2.76, 1.43, 0, 0, 0, 0.034, 0.18, 0.034)], ['cone', bone, T(-0.07, 2.76, 1.43, 0, 0, 0, 0.034, 0.18, 0.034)]])
  const flesh = (geo, of) => { const m = new THREE.Mesh(geo, own(gum, { uBend: of.uBend, uJaw: of.uJaw, uHinge: of.uHinge }, { BEND: 1 })); m.frustumCulled = false; g.m.add(m); return m }
  const a = flesh(gumG, { ...g.m.material.uniforms }), b = flesh(toothG, { ...j.material.uniforms }); b.material.uniforms.uBend.value = g.bend; b.material.uniforms.uHinge = k.hinge; g.flesh = [a, b]
  g.open = (v) => { g.jaw.z = v * 0.3; k.hinge.value = 0.0001 + v * 0.66 }; g.jawm = j; return g
}
let flagG; function flags(z) {
  flagG ??= new Builder().add('cyl', 0x3a3440, T(0, 1.75, 0, 0, 0, 0, 0.03, 1.1, 0.03)).add('box', 0xd8392a, T(0.36, 2.05, 0, 0, 0, 0, 0.66, 0.42, 0.03), { sway: 0.6 }).build(); const n = Math.round(z.r / 3)
  return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, d = offset(z.d, Math.cos(a) * z.r, Math.sin(a) * z.r); if (height(d) > -1) return null; const g = body('buoy', 1.15); g.add(new THREE.Mesh(flagG, plain)); const q = floatAt(g, d, { o: i * 1.3, r: 0.55, tall: 2 }); q.g0 = g; return q }).filter(Boolean)
}
function wake(z) {
  z.live = { flags: flags(z), t: 0, busy: 0 }; const L = z.live; z.away ??= {} // who has been beaten here, and until when
  if (z.kind === 'shark') L.all = Array.from({ length: z.n }, (_, i) => ({ g: sharkBody(1.05 + (i % 3) * 0.22), i, a: i / z.n * 6.283, r: z.r * (0.25 + 0.6 * i / z.n), d: null, f: V(0, 1, 0), h: -0.55, v: 2, rest: i * 0.4, mode: 'roam', t: 0, ph: i * 2, open: 0, way: i % 2 ? 1 : -1 }))
  if (z.kind === 'jelly') L.all = Array.from({ length: z.n }, (_, i) => { const a = i * 2.4, m = z.r * Math.sqrt((i + 0.5) / z.n) * 0.92, d = offset(z.d, Math.cos(a) * m, Math.sin(a) * m); return { g: body('jelly', 1.1 + (i % 4) * 0.35), d, home: d.clone(), deep: -0.7 - (i % 4) * 1.0, h: -1, o: i * 1.7, v: V() } })
  if (z.kind === 'serpent') { L.head = serpentHead(1.85); L.body = snake(); L.a = 0; L.d = offset(z.d, z.r * 0.5, 0); L.f = frame(z.d).Z.clone(); L.next = 1.5; L.v = 2; L.n = 0; L.way = 1; L.reach = 0 }
  if (z.kind === 'kraken') L.all = Array.from({ length: z.n }, (_, i) => ({ g: body('tentacle', 1.9 + (i % 3) * 0.35), i, d: offset(z.d, Math.cos(i * 2.4) * (4 + i * 1.6), Math.sin(i * 2.4) * (4 + i * 1.6)), f: null, up: 0, want: 0, next: 1 + i * 0.6, o: i * 2.1, curl: 0.4, wind: 0, down: 0, low: 0 }))
  if (z.kind === 'kraken') { L.deep = body('leviathan', 4.2); L.deep.m.material = own(L.deep.m.material, {}, { LURE: 1 }); L.stumps = trim(L.deep.m.geometry); for (const k of L.all) { const q = k.g.m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const f = 1 - 0.45 * smooth01((-0.15 - q.getY(i)) / 0.5); q.setX(i, q.getX(i) * f); q.setZ(i, -0.17 + (q.getZ(i) + 0.17) * f) } } // the flat ends are tucked inside
    L.trunk = trunks(L.all.length); scene.add(L.trunk); L.maw = one('levimaw'); L.deep.m.add(L.maw); L.look = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), lurk); L.look.layers.set(1); L.look.renderOrder = 6; L.look.frustumCulled = false; scene.add(L.look); L.d = z.d.clone(); L.f = frame(z.d).Z.clone(); L.h = -17; L.act = ''; L.t2 = 0; L.next = 3; L.wide = 0.5; L.o = 0 }
  const all = L.all || [L]; all.forEach((q, i) => { q.i ??= i; if ((z.away[i] || 0) > G.t) { q.gone = z.away[i]; q.fell = G.t - 99 } })
}
function sleep(z) { const L = z.live; for (const q of L.flags) haul(q); for (const g of [...L.flags.map((q) => q.g), ...(L.all || []).map((q) => q.g), L.head, L.deep]) if (g) { if (L.look) { scene.remove(L.look); L.look.geometry.dispose(); L.look = null; scene.remove(L.trunk); L.trunk.geometry.dispose(); L.deep.m.material.dispose() } L.maw?.geometry.dispose(); scene.remove(g); g.m.geometry.dispose(); if (g.jawm) { g.jawm.geometry.dispose(); g.jawm.material.dispose() } for (const m of g.flesh || []) m.material.dispose(); if (g.bend) g.m.material.dispose() } if (L.body) { scene.remove(L.body); L.body.geometry.dispose() } z.live = null }
const inWater = () => P.swim && !P.boat, LEASH = 18 // once something is after you, it follows this far past the flags
const chased = (z) => !P.fly && !P.safe && !P.room && (P.swim || P.boat) && !['down', 'drown', 'ashore', 'title', 'style'].includes(G.mode) && angle(z.d, P.dir) * R < z.r + (G.t - (z.seen ?? -99) < 6 ? LEASH : 0)
export function updateDangers(dt) {
  gloom(dt); const t = G.t; for (const z of zones) {
    const far = angle(z.d, P.dir) * R; if (P.room || far > z.r + 75) { if (z.live) sleep(z); continue } if (!z.live) wake(z); const L = z.live, inside = far < z.r; L.t += dt
    if (inside && t - z.warned > 45 && G.mode !== 'title' && !P.fly) { z.warned = t; ui.banner(z.name, z.warn, 'danger', 3600); sfx.warn() } if (inside) z.warned = Math.max(z.warned, t - 40)
    const hot = chased(z); if (hot && inside) z.seen = t
    if (z.kind === 'shark') { L.busy = L.all.filter((s) => s.mode === 'wind' || s.mode === 'charge').length; for (const s of L.all) shark(z, L, s, dt, hot) }
    if (z.kind === 'jelly') for (const j of L.all) jelly(j, dt, hot && inWater())
    if (z.kind === 'serpent') serpent(z, L, dt, hot)
    if (z.kind === 'kraken') { L.busy = L.all.filter((k) => k.wind > 0).length; for (const k of L.all) arm(z, L, k, dt, hot); leviathan(z, L, dt, hot) }
  }
}
// Sharks roam in wide loops. When you come in they close in and circle, pick a moment, coil up, and charge in a straight line you can dodge
function shark(z, L, s, dt, hot) {
  s.d ??= offset(z.d, Math.cos(s.a) * s.r, Math.sin(s.a) * s.r); if (down(z, s, dt)) { s.mode = 'roam'; s.leap = 0; const u = G.t - s.fell, roll = smooth01(u / 0.9); s.g.visible = u < 7; if (u < 7) { s.h = u < 3.4 ? lerp(s.h, -0.32, 0.05) : s.h - dt * 1.3; put(s.g, s.d, Math.max(s.h, height(s.d) + 0.4), s.f); s.g.bend.set(0, 0.12, s.ph += dt * 1.5, 0); s.g.open(0.5); s.g.m.rotation.set(0, 0, roll * 2.9); if (u > 3.4 && Math.random() < dt * 12) bubbles(s.d, s.h + 0.3, 2) } return }
  const swim = inWater(); s.d ??= offset(z.d, Math.cos(s.a) * s.r, Math.sin(s.a) * s.r); s.t += dt; s.rest -= dt; const m = angle(s.d, P.dir) * R, go = (k) => { s.mode = k; s.t = 0 }; let goal, v = 2.6, turn = 1.8, deep = -0.62, open = 0
  if (!hot && s.mode !== 'roam') go('roam')
  if (s.mode === 'roam') { s.a += dt * 3 / s.r * s.way; goal = offset(z.d, Math.cos(s.a) * s.r * (1 + 0.25 * Math.sin(s.a * 3 + s.i)), Math.sin(s.a) * s.r); v = clamp(angle(s.d, goal) * R * 0.9, 1.8, 5); deep = -0.6 + Math.sin(G.t * 0.4 + s.i * 2) * 0.5; if (hot && m < 34 && s.rest < 0) { go('circle'); s.o = Math.atan2(0, 1) + s.i * 1.256; s.wait = 1.2 + Math.random() * 1.8; if (G.t - (L.sung || -9) > 3.5) { L.sung = G.t; sfx.shark() } } }
  else if (s.mode === 'circle') { s.o += dt * (1.15 + s.i * 0.05) * s.way; const rad = Math.max(4.6, 9 - s.t * 1.6); goal = offset(P.dir, Math.cos(s.o) * rad, Math.sin(s.o) * rad); v = clamp(angle(s.d, goal) * R * 1.6, 3, 8.2); turn = 4; deep = -0.42; if (s.t > s.wait && m < 11 && L.busy < (swim ? 2 : 1) && G.t > (L.calm || 0)) { go('wind'); L.busy++; sfx.warn() } }
  else if (s.mode === 'wind') { goal = P.dir; v = 0.5; turn = 7; deep = P.under ? P.h + 0.6 : -0.12; open = clamp(s.t / 0.5); if (Math.random() < dt * 24) foam(s.d, 2, 1.4, 1.5); if (s.t > 0.62) { go('charge'); s.aim = step(P.dir, P.vel, P.boat ? 0 : 0.25); sfx.stroke(1.2) } }
  else if (s.mode === 'charge') { goal = s.t < 0.35 ? P.dir : null; v = 10.5; turn = 1.5; deep = P.under ? P.h + 0.5 : 0.02; open = 1; if (Math.random() < dt * 40) foam(step(s.d, s.f, 1), 2, 0.8, 2.6)
    if (m < (swim ? 1.75 : 2.1) && Math.abs(s.h - P.h) < 2.2) { s.leap = 1; go('spent'); s.rest = 0; L.calm = G.t + (swim ? 1.5 : 2.4); // after a hit the whole pack hangs back a moment
      foam(P.dir, 18, 1.6, 4.5); splash(P.dir, 26, 1.5); sfx.splash(); sfx.bitten(); if (swim) { if (hurt(22, 'shark', s.d.clone())) ui.toast('A shark bit you! Swim sideways when it charges, or get out') } else { ram(1, s.d); if (hurt(9, 'shark', s.d.clone())) ui.toast('A shark rammed your boat!') } }
    else if (s.t > 1.25) go('spent') }
  else { v = 5.5; turn = 0.8; deep = -0.9; if (s.t > 1.3) { go('circle'); s.wait = 0.8 + Math.random() * 1.6; const f = frame(P.dir), q = s.d.clone().sub(P.dir); s.o = Math.atan2(q.dot(f.Z), q.dot(f.X)) } }
  if (goal) { const to = goal.clone().sub(s.d); if (to.length() * R > 0.05) { flat(to, s.d); const old = s.f.clone(); s.f.lerp(to, 1 - Math.exp(-turn * dt)); flat(s.f, s.d); s.lean = lerp(s.lean || 0, clamp(old.cross(s.f).dot(s.d) / Math.max(dt, 0.004), -3, 3), 1 - Math.exp(-6 * dt)) } }
  s.v = lerp(s.v, v, 1 - Math.exp(-(s.mode === 'charge' ? 9 : 3) * dt)); const nd = step(s.d, s.f, s.v * dt); if (height(nd) < (s.mode === 'roam' ? -1.7 : -1.15)) s.d.copy(nd); else { s.f.applyAxisAngle(s.d, dt * 4); if (s.mode === 'charge') go('spent') }
  if (s.mode !== 'charge') for (const q of L.all) if (q !== s && q.d) { const m2 = angle(q.d, s.d) * R; if (m2 < 2.8 && m2 > 0.01) { const nd2 = step(s.d, flat(s.d.clone().sub(q.d), s.d), (2.8 - m2) * dt * 2.2); if (height(nd2) < -1.5) s.d.copy(nd2) } } // they keep out of each other's way
  s.leap = Math.max(0, (s.leap || 0) - dt * 1.5); const jump = Math.sin(s.leap * Math.PI) * 1.25; s.h = lerp(s.h, Math.max(deep, height(s.d) + 0.8), 1 - Math.exp(-4 * dt)); s.ph += dt * (2.2 + s.v * 1.25); s.open = lerp(s.open, open + (s.leap > 0.5 ? 1 : 0), 1 - Math.exp(-(open ? 14 : 22) * dt))
  s.rear = lerp(s.rear || 0, P.under ? 0.12 * open : s.mode === 'wind' ? 0.42 : s.mode === 'charge' ? 0.3 : 0, 1 - Math.exp(-9 * dt)) // it lifts its head out of the water to bite, so you see what is coming
  put(s.g, s.d, s.h + jump, s.f); s.g.bend.set(0, 0.3 + (s.mode === 'charge' ? 0.22 : 0) + Math.abs(s.lean || 0) * 0.05, s.ph, 0); s.g.open(0.05 + Math.min(1, s.open) * 0.95); s.g.m.rotation.set(-s.leap * Math.sin(s.leap * 5) * 0.5 - s.rear, Math.sin(s.ph) * 0.07, -(s.lean || 0) * 0.16)
  if (s.h > -0.8 && Math.random() < dt * s.v * 1.6) { ring(step(s.d, s.f, -0.6), 0.28); if (s.v > 4) foam(s.d, 1, 0.4, 1.2) }
}
// Jellyfish swim in pulses, and drift towards anybody in the water
function jelly(j, dt, hot) {
  if (down(jz, j, dt)) { const u = G.t - j.fell, k = 1 - clamp(u / 1.4); j.g.visible = k > 0; if (k > 0) { put(j.g, j.d, j.h - u * 0.5, frame(j.d).Z); j.g.scale.set(1 + (1 - k), 0.05 + 1.9 * k * k, 1 + (1 - k)) } return }
  const m = angle(j.d, P.dir) * R, beat = (G.t * 0.62 + j.o) % 1, push = beat < 0.35 ? Math.sin(beat / 0.35 * Math.PI) : 0, near = hot && m < 11, goal = near ? P.dir : j.home, to = goal.clone().sub(j.d); if (to.length() * R > 0.4) { flat(to, j.d); j.v.lerp(to.multiplyScalar(near ? 2.5 : 0.7), dt * (0.3 + push * 3)) } j.v.multiplyScalar(Math.exp(-0.7 * dt)); const l = j.v.length(); if (l > 0.02) { const nd = step(j.d, j.v.clone().divideScalar(l), l * dt * (0.35 + push * 1.6)); if (height(nd) < -1.6) j.d.copy(nd) }
  j.h = lerp(j.h, near ? clamp(P.h + 0.5, -4, -0.35) : j.deep + Math.sin(G.t * 0.5 + j.o) * 0.35, 1 - Math.exp(-(near ? 0.9 : 0.5) * dt)); const k = 1 - push * 0.24 + (beat > 0.35 ? Math.sin((beat - 0.35) / 0.65 * Math.PI) * 0.1 : 0); j.zap = Math.max(0, (j.zap || 0) - dt * 2)
  put(j.g, j.d, j.h + push * 0.1, frame(j.d).Z); j.g.m.rotation.set(clamp(l * 0.25, 0, 0.5), j.o, Math.sin(G.t * 1.1 + j.o) * 0.12); j.g.scale.set(k + j.zap * 0.3, (2 - k) * (1 + push * 0.12), k + j.zap * 0.3)
  if (m < 42) sparks(j, dt, m, near)
  if (hot && at(P.dir, P.h + 0.7).distanceTo(at(j.d, j.h)) < 1.35 && hurt(11, 'jelly', j.d.clone())) { j.zap = 1; ui.toast('A jellyfish gave you a shock!'); sfx.zap(); shocked(at(j.d, j.h)) }
}
const jz = zones.find((z) => z.kind === 'jelly')
const near3 = (p, r) => p.clone().add(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(r * 2)), WATT = [0xbfeaff, 0xe6d0ff, 0x8fd8ff]
// electricity plays over the bell, jumps to the next jellyfish, and feels for you when you come close
function sparks(j, dt, m, near) {
  j.watt = (j.watt ?? Math.random()) - dt * (near ? 3.2 : 1); if (j.watt > 0) return; j.watt = 0.35 + Math.random() * 0.75; const s = j.g.m.scale.x, c = WATT[Math.floor(Math.random() * 3)], mid = at(j.d, j.h), f = frame(j.d), rim = (a, y, r) => mid.clone().addScaledVector(f.X, Math.cos(a) * r * s).addScaledVector(f.Z, Math.sin(a) * r * s).addScaledVector(j.d, y * s)
  for (let i = near ? 3 : 2; i > 0; i--) { const a = Math.random() * 6.283; Math.random() < 0.5 ? arc(rim(a, 0.05, 0.31), rim(a + 0.9 + Math.random(), 0.2, 0.26), { c, w: 0.022 * s, n: 5, jag: 0.3 }) : arc(rim(a, 0, 0.28), rim(a + 0.5, -0.55 - Math.random() * 0.25, 0.26), { c, w: 0.02 * s, n: 6, jag: 0.24 }) }
  flare(rim(0, 0.05, 0), 0.95 * s, 0.24, c, 0.7); if (Math.random() < 0.3) puff(rim(Math.random() * 6, 0, 0.3), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2.4), j.d, { l: 0.4, s: 0.045, c })
  const other = Math.random() < 0.35 && zones.find((z) => z.kind === 'jelly')?.live?.all.find((q) => q !== j && angle(q.d, j.d) * R < 6 && Math.abs(q.h - j.h) < 3); if (other) { arc(mid, at(other.d, other.h), { c, w: 0.03, n: 10, jag: 0.12, l: 0.2 }); other.watt = 0 }
  if (near && m < 3.4) arc(mid, near3(at(P.dir, P.h + 0.7), 0.3), { c, w: 0.028, n: 8, jag: 0.16, l: 0.12 }); if (m < 14) sfx.crackle((1 - m / 14) * (near ? 1 : 0.55))
}
function shocked(from) { // it runs all over you
  flare(from, 2.6, 0.35, 0xbfe8ff, 1.6);  hitstop(0.09); nudge(0.8); punch(2); const me = () => at(P.dir, P.h + 0.2 + Math.random() * 1.2); for (let i = 0; i < 4; i++) arc(from, me(), { w: 0.05, n: 9, jag: 0.2, l: 0.22 + i * 0.05 }); for (let i = 0; i < 7; i++) setTimeout(() => arc(near3(me(), 0.35), near3(me(), 0.35), { w: 0.028, n: 5, jag: 0.35, l: 0.1 }), i * 70)
  for (let i = 0; i < 12; i++) puff(from, V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(6), P.dir, { l: 0.35, s: 0.07, c: 0xbfe8ff })
}
// The serpent chases, winds itself round you, and strikes from above, sometimes two or three times running. Or it rushes straight through, or dives and bursts up from below. A red ring always shows where, just before
const PLAN = ['rear', 'rush', 'rear3', 'dive', 'rear2', 'rush', 'dive']
function serpent(z, L, dt, hot) {
  if (down(z, L, dt)) { // it goes limp, falls over sideways and slides under
    const u = G.t - L.fell, seen = u < 6; L.head.visible = L.body.visible = seen; L.act = ''; L.reach = 0; if (!seen) return; const B = L.head.bend; B.y = 0.1; B.w = lerp(B.w, 1.9, 1 - Math.exp(-2.4 * dt)); L.head.open(Math.max(0, 1 - u * 0.5)); L.v *= Math.exp(-2 * dt); L.h = lerp(L.h, u < 1.2 ? -1 : -13, 1 - Math.exp(-0.9 * dt)); put(L.head, L.d, L.h, L.f); L.head.m.rotation.set(0, 0, smooth01(u / 1.6) * 0.9); coils(L, L.d, 0, dt); if (u > 0.9 && !L.flop) { L.flop = true; splash(step(L.d, L.f, 4), 60, 2.6); foam(step(L.d, L.f, 4), 30, 3, 6); sfx.splash(); jolt(0.4) } if (Math.random() < dt * 20) foam(offset(L.d, Math.random() * 6 - 3, Math.random() * 6 - 3), 1, 1, 2); return
  } L.flop = false; L.head.visible = L.body.visible = true
  const m = angle(L.d, P.dir) * R, glide = (k) => 1 - Math.exp(-k * dt); let goal, v = 3, curl = 0.25 + Math.sin(G.t * 1.3) * 0.16, open = 0, base = 0, turn = 1.9, sway = 0.24, quick = 7; L.act ??= ''; L.t2 = (L.t2 || 0) + dt
  if (hot && !L.hunting) { L.hunting = true; L.next = 0.6; sfx.roar(); jolt(0.25) } if (!hot) L.hunting = false
  const go = (k) => { L.act = k; L.t2 = 0 }, aim = (r, secs) => { const b = P.boat; L.mark = b ? step(P.dir, b.face, clamp(b.v * secs * 0.5, -3, 4)) : P.dir.clone(); warn(L.mark, 0, r, secs); sfx.warn() }, rest = (a, b) => { go(''); L.next = a + Math.random() * b }
  if (!hot) goal = offset(z.d, Math.cos((L.a += dt * 0.16)) * z.r * 0.6, Math.sin(L.a) * z.r * 0.6)
  else if (m > 13) { goal = P.dir; v = 9.4; turn = 2.6; curl = 0.55 }
  else { goal = step(P.dir, flat(L.d.clone().sub(P.dir), P.dir).applyAxisAngle(P.dir, L.way * 0.75), 7.6); v = 8.8; turn = 4.2; curl = 0.4 + Math.sin(G.t * 2.6) * 0.15 } // round and round, closing you in
  if (!L.act && hot && m < 12.5 && (L.next -= dt) < 0) { const k = P.h < -3 ? 'dive' : PLAN[L.n++ % PLAN.length]; L.more = +k[4] || 1; L.done = false; go(k.slice(0, 4)); if (k !== 'dive') sfx.roar(); if (k[0] === 'd') { splash(L.d, 40, 2.2); foam(L.d, 16, 2.4, 5); sfx.splash() } else if (k === 'rush') for (let i = 0; i < 3; i++) { const to = flat(P.dir.clone().sub(L.d), L.d); warn(step(L.d, to, m + (i - 1) * 3.6), 0, 1.9, 0.62 + i * 0.12) } else aim(2.1, 0.76) }
  if (L.act === 'rear') { goal = L.mark; v = 0; turn = 11; const u = smooth01(L.t2 / 0.42); curl = -0.8 * u; base = 1.5 * u; open = clamp(L.t2 / 0.35); sway = 0.08; quick = 13; if (L.t2 > 0.64) { go('strike'); L.done = false; sfx.stroke(1.2) } }
  else if (L.act === 'strike') { goal = L.mark; v = 0; turn = 3; quick = 30; const u = L.t2 / 0.12, back = smooth01((L.t2 - 0.24) / 0.3); curl = u < 1 ? lerp(-0.8, 1.75, u) : lerp(1.75, 0.2, back); base = lerp(1.5, -0.4, clamp(u)) + 0.4 * back; open = u < 1.1 ? 1 : 0; sway = 0.03; L.reach = u < 1 ? u : 1 - back; if (u >= 1 && !L.done) { L.done = true; bite(L, 2.2, 20, 'The serpent got you! Keep moving, or get out of here') } if (L.t2 > 0.5) { L.reach = 0; if (--L.more > 0 && hot && m < 14) { go('rear'); aim(2.1, 0.76) } else rest(0.7, 0.8) } }
  else if (L.act === 'rush') { v = 0; turn = 0; quick = 12; curl = 0.95; open = 1; if (L.t2 < 0.5) { goal = P.dir; turn = 9; curl = -0.45; base = 0.7; if (Math.random() < dt * 40) foam(step(L.d, L.f, -1), 2, 2.4, 2.5) } else { v = 17; base = -0.5; if (Math.random() < dt * 60) foam(step(L.d, L.f, 3), 3, 1.8, 4.5); if (!L.done && L.t2 > 0.55) { const nose = step(L.d, L.f, 3.2); if (Math.min(angle(nose, P.dir), angle(L.d, P.dir)) * R < 2.1) { L.done = true; L.mark = P.dir.clone(); bite(L, 9, 20, 'The serpent ran right through you!') } } if (L.t2 > 1.35) { L.done = false; L.way *= -1; rest(0.5, 0.7) } } }
  else if (L.act === 'dive') { v = 0; turn = 0; const u = L.t2; base = -8 * smooth01(u / 0.4); curl = 1.3; quick = 12; if (u > 0.35 && !L.told) { L.told = true; aim(2.7, 0.95); L.from = L.d.clone() } if (L.told) { const to = step(L.mark, L.f, -1.4); L.d.copy(L.from).lerp(to, smooth01((u - 0.35) / 0.8)).normalize(); foam(offset(L.mark, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3), 1, 1, 2) } if (u > 1.28) { L.told = false; go('burst'); sfx.roar(); bite(L, 2.8, 26, 'It came up right under you!') } }
  else if (L.act === 'burst') { v = 0; turn = 1; quick = 16; const u = L.t2; base = u < 0.16 ? lerp(-8, 2.9, u / 0.16) : lerp(2.9, 0, smooth01((u - 0.25) / 0.7)); curl = u < 0.3 ? -0.3 : lerp(-0.3, 1, smooth01((u - 0.3) / 0.5)); open = u < 0.5 ? 1 : 0; if (u > 0.8 && L.t3 !== L.n) { L.t3 = L.n; splash(step(L.d, L.f, 3), 30, 1.8); foam(step(L.d, L.f, 3), 14, 2.4, 4); sfx.splash() } if (u > 1.05) rest(0.5, 0.7) }
  if (turn && goal) { const to = goal.clone().sub(L.d); if (to.length() * R > 0.1) { flat(to, L.d); const old = L.f.clone(); L.f.lerp(to, glide(turn)); flat(L.f, L.d); L.lean = lerp(L.lean || 0, clamp(old.cross(L.f).dot(L.d) / Math.max(dt, 0.004), -3, 3), glide(5)) } }
  L.v = lerp(L.v, v, glide(L.act === 'rush' ? 9 : 3.2)); const nd = step(L.d, L.f, L.v * dt); if (height(nd) < -2) L.d.copy(nd); else { L.way *= -1; L.v *= 0.4; L.f.applyAxisAngle(L.d, 2.2 * dt * L.way); if (L.act === 'rush') { L.done = false; rest(0.4, 0.4) } }
  const B = L.head.bend; B.x = 1; B.y = lerp(B.y, sway, 0.1); B.z = G.t * 2.6; B.w = lerp(B.w, curl, glide(quick)); L.gape = lerp(L.gape || 0, Math.max(open, L.act ? 0 : 0.1 + Math.max(0, Math.sin(G.t * 0.9)) * 0.14), glide(18)); L.head.open(L.gape); L.h = lerp(L.h || 0, base + (L.act ? 0 : Math.sin(G.t * 1.7) * 0.3), glide(L.act === 'strike' || L.act === 'burst' ? 40 : 14))
  const r0 = L.act === 'strike' ? L.reach * clamp(angle(L.d, L.mark) * R - 6.2, -2.5, 6) : 0, tip = clamp(L.v * 0.018, -0.1, 0.24), here = r0 ? step(L.d, L.f, r0) : L.d; put(L.head, here, L.h, L.f); L.head.m.rotation.set(tip, 0, -(L.lean || 0) * 0.07); coils(L, here, tip, dt)
  if (Math.random() < dt * (4 + Math.abs(L.v) * 1.5)) { ring(L.d, 0.9); if (L.v > 4) foam(step(L.d, L.f, 0.8), 2, 1.4, 2 + L.v * 0.15) }
}
const smooth01 = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
function bite(L, r, n, words) { splash(L.mark, 50, 2.4); foam(L.mark, 28, 2.6, 6.5); sfx.splash(); sfx.boom(0.55); const m = angle(L.mark, P.dir) * R; jolt(clamp(0.7 - m * 0.03, 0, 0.6)); if (m < r && (P.h > -4 || L.act === 'burst') && !P.fly) { ram(1, L.d); if (hurt(P.boat ? Math.round(n * 0.6) : n, 'serpent', L.d.clone())) { hitstop(0.08); nudge(0.8); punch(2.5); sfx.bitten(); ui.toast(words) } } }
// Its body: thirty metres in one piece, from the end of the neck to a finned tail. It follows the way the head went, and a wave runs down it that lifts loops of it out of the sea
const LONG = 30, HOPS = 54, GAP = 0.62, PATH = 130, STEP = 0.3, CR = 84, CS = 14, SPINES = 36, NECK = [-1.4 * 1.85, -0.9 * 1.85]
const girth = (u) => (0.86 + 0.21 * Math.min(1, u * 80) - 0.09 * smooth01((u - 0.05) / 0.08) + 0.05 * Math.sin(Math.min(1, u * 3.2) * Math.PI)) * (u < 0.35 ? 1 : lerp(1, 0.1, ((u - 0.35) / 0.65) ** 1.25))
function snake() {
  const g = new THREE.BufferGeometry(), N = CR * CS + (SPINES + 2) * 9, li = [], tint = new Float32Array(N * 3), fx = new Float32Array(N * 2), uv = new Float32Array(N * 2), hex = (h) => [h >> 16, (h >> 8) & 255, h & 255].map((q) => q / 255), back = hex(0x2f7a6c), side = hex(0x58b090), belly = hex(0xe8dc9c), fin = hex(0xd8743c)
  for (let i = 0; i < CR; i++) for (let j = 0; j < CS; j++) { const o = i * CS + j, up = Math.cos(j / CS * 6.283), k = smooth01((up + 0.15) / 0.75), b0 = smooth01((-up - 0.25) / 0.4), s = i / (CR - 1) * LONG, b = b0 * smooth01((s - 2.4) / 3); for (let c = 0; c < 3; c++) tint[o * 3 + c] = lerp(lerp(side[c], back[c], k), belly[c], b); uv[o * 2] = Math.abs(j / CS * 2 - 1) * 13; uv[o * 2 + 1] = s * 4.6; if (i < CR - 1) { const p = i * CS + (j + 1) % CS; li.push(o, p, o + CS, p, p + CS, o + CS) } }
  for (let o = CR * CS; o < N; o++) { tint.set(fin, o * 3); fx[o * 2] = 0.4; li.push(o) } // 0.4: a fin, no scales on it
  for (const [n, a, k] of [['position', new Float32Array(N * 3), 3], ['normal', new Float32Array(N * 3), 3], ['aTint', tint, 3], ['aFx', fx, 2], ['uv', uv, 2]]) g.setAttribute(n, new THREE.BufferAttribute(a, k)); g.setIndex(li); const m = new THREE.Mesh(g, scaly); m.frustumCulled = false; scene.add(m); return m
}
const ring3 = Array.from({ length: CR }, () => ({ p: V(), t: V(), n: V(), s: V(), k: V() })), raw = Array.from({ length: HOPS + 9 }, () => V()), run = new Float32Array(HOPS + 9)
function coils(L, here, tip, dt) {
  const f = L.f, A = V(), B = V(), C = V(), c0 = Math.cos(tip), s0 = Math.sin(tip), y0 = NECK[0] * c0 - NECK[1] * s0, z0 = NECK[0] * s0 + NECK[1] * c0
  // it lies along the way the head swam, and sharp corners in that way slowly straighten out
  const W = L.trail ??= Array.from({ length: PATH }, (_, i) => step(L.d, f, -i * STEP)); L.rope ??= Array.from({ length: HOPS }, () => V()); L.sink ??= new Float32Array(HOPS); const first = !L.side; L.side ??= Array.from({ length: HOPS }, () => V())
  while (angle(W[0], L.d) * R > STEP) W.unshift(W.pop().copy(step(W[0], flat(A.copy(L.d).sub(W[0]), W[0]), STEP))); for (let i = 3; i < PATH - 1; i++) { A.copy(W[i - 1]).add(W[i + 1]).multiplyScalar(0.5); W[i].lerp(A, 1 - Math.exp(-9 * dt)).normalize() }
  { let k = -1, sum = 0, l = W[0].distanceTo(L.d) * R; for (let i = 0; i < HOPS; i++) { const want = i * GAP - z0; while (sum + l < want && k < PATH - 2) { sum += l; k++; l = W[k + 1].distanceTo(W[k]) * R } L.rope[i].lerpVectors(k < 0 ? L.d : W[k], W[k + 1], clamp((want - sum) / (l || 1))).normalize() } }
  L.wave = (L.wave || 0) + dt * (1.5 + Math.abs(L.v) * 0.42); L.sink[0] = Math.min(0, L.h); for (let n = 0; n < 2; n++) for (let i = 1; i < HOPS; i++) L.sink[i] += (L.sink[i - 1] - L.sink[i]) * (1 - Math.exp(-34 * dt)) // where the head goes down, the rest pours after it
  for (let i = 0; i < HOPS; i++) { const d = L.rope[i], q = L.side[i]; C.copy(L.rope[Math.max(0, i - 2)]).sub(L.rope[Math.min(HOPS - 1, i + 2)]); C.cross(d).multiplyScalar(-R / (4 * GAP)); q.lerp(C, first ? 1 : 1 - Math.exp(-7 * dt)) } // which way is sideways, eased so that a sharp turn never flicks the tail
  const lie = (i, o) => { const d = L.rope[i], u = i / HOPS, s = i * GAP, slip = Math.sin(s * 0.55 - L.wave * 0.8) * 0.75 * Math.min(1, s / 6), h = -0.6 + L.sink[i] + (1.75 - 0.75 * u) * Math.sin(s * 0.78 - L.wave - 0.6); return o.copy(d).multiplyScalar(R + Math.max(h, height(d) + 0.5)).addScaledVector(L.side[i], slip) }
  // out of the neck in the direction the neck points, then into the first loop
  const base = at(here, L.h + y0).addScaledVector(f, z0), J = 7, lead = Math.max(2.6, 2.4 + L.h); lie(J, B); lie(J + 1, A); const T1 = B.clone().sub(A).normalize(), a = V().copy(base).addScaledVector(here, 1.35 * c0 - 0.47 * s0).addScaledVector(f, 1.35 * s0 + 0.47 * c0), b = base.clone().addScaledVector(here, -lead * 0.94).addScaledVector(f, -lead * 0.36), c = B.clone().addScaledVector(T1, 2)
  let n = 0; raw[n++].copy(a); for (let i = 0; i <= 8; i++) { const u = i / 9, v = 1 - u; raw[n++].set(0, 0, 0).addScaledVector(base, v * v * v).addScaledVector(b, 3 * u * v * v).addScaledVector(c, 3 * u * u * v).addScaledVector(B, u * u * u) } const n0 = n; for (let i = J; i < HOPS && n < raw.length; i++) lie(i, raw[n++])
  run[0] = 0; for (let i = 1; i < n; i++) run[i] = run[i - 1] + raw[i].distanceTo(raw[i - 1]); const long = Math.min(LONG, run[n - 1])
  for (let i = 0, k = 0; i < CR; i++) { const s = i / (CR - 1) * long; while (k < n - 2 && run[k + 1] < s) k++; const u = clamp((s - run[k]) / (run[k + 1] - run[k] || 1)), side = (q) => L.side[clamp(q - n0 + J, J, HOPS - 1)]; ring3[i].p.lerpVectors(raw[k], raw[k + 1], u); ring3[i].s.lerpVectors(side(k), side(k + 1), u); if (k < n0) ring3[i].s.multiplyScalar(k / n0).addScaledVector(A.crossVectors(here, f), 1 - k / n0) }
  for (let q = 0; q < 4; q++) for (let i = 2; i < CR - 1; i++) ring3[i].p.multiplyScalar(0.5).addScaledVector(ring3[i - 1].p, 0.25).addScaledVector(ring3[i + 1].p, 0.25) // round off the corners
  for (let i = 0; i < CR; i++) { const o = ring3[i]; o.t.copy(ring3[Math.max(0, i - 1)].p).sub(ring3[Math.min(CR - 1, i + 1)].p).normalize(); if (first || !i) o.k.copy(o.s); A.copy(o.k).addScaledVector(o.t, -o.k.dot(o.t)); if (A.length() < 0.05) A.copy(ring3[i - 1].s).addScaledVector(o.t, -ring3[i - 1].s.dot(o.t)); A.normalize(); if (i) { C.crossVectors(o.t, A); const pull = o.s.dot(C) + 1.5 * ring3[i - 1].s.dot(C), over = o.s.dot(A) < -0.2 ? Math.sign(pull) || 1 : 0; A.addScaledVector(C, clamp(pull * 5 + over * 4, -8, 8) * dt).normalize() } o.s.copy(A); o.k.copy(A); o.n.crossVectors(o.t, o.s) } // each part keeps its own back up and rolls over gently when it has to, so the fins never flick
  const G3 = L.body.geometry.attributes, pos = G3.position, nor = G3.normal; for (let i = 0; i < CR; i++) { const o = ring3[i], r = girth(i / (CR - 1)); for (let j = 0; j < CS; j++) { const t = j / CS * 6.283, x = Math.sin(t), y = Math.cos(t), k = i * CS + j; A.set(0, 0, 0).addScaledVector(o.s, x).addScaledVector(o.n, y); nor.setXYZ(k, A.x, A.y, A.z); pos.setXYZ(k, o.p.x + A.x * r, o.p.y + A.y * r, o.p.z + A.z * r) } }
  let k = CR * CS; const tri = (a, b, c, s) => { for (const q of [a, b, c]) { pos.setXYZ(k, q.x, q.y, q.z); nor.setXYZ(k++, s.x, s.y, s.z) } }, wedge = (o, r, fore, aft, high, rake, w, up = 1) => { const a = o.p.clone().addScaledVector(o.n, r * 0.9 * up).addScaledVector(o.t, fore), l = o.p.clone().addScaledVector(o.n, r * 0.86 * up).addScaledVector(o.t, -aft), e = l.clone().addScaledVector(o.s, w), i = l.addScaledVector(o.s, -w), t = o.p.clone().addScaledVector(o.n, (r + high) * up).addScaledVector(o.t, -rake), S = o.s.clone().multiplyScalar(-1); tri(a, e, t, o.s); tri(i, a, t, S); tri(e, i, t, o.t) }
  for (let i = 0; i < SPINES; i++) { const u = 0.03 + i / SPINES * 0.93, o = ring3[Math.round(u * (CR - 1))], q = girth(u); wedge(o, q, 0.3 * q + 0.05, 0.3 * q, 0.62 * q + 0.08, 0.36 * q, 0.07 * q) } const e = ring3[CR - 2]; wedge(e, 0.1, 0.7, 0.35, 1.15, 1.25, 0.05); wedge(e, 0.1, 0.6, 0.35, 0.85, 1.1, 0.05, -1) // a fin at the very end
  pos.needsUpdate = nor.needsUpdate = true
  for (let i = 8; i < CR - 1; i++) { const h = ring3[i].p.length() - R, h2 = ring3[i + 1].p.length() - R; if (h * h2 < 0 && Math.random() < dt * 9) { C.copy(ring3[i].p).normalize(); ring(C, 0.55); if (Math.abs(L.v) > 3 || L.act) foam(C, 1, 1.2, 1.8) } if (inWater() && Math.abs(h - P.h - 0.7) < 1.6) { A.copy(P.dir).multiplyScalar(R + P.h + 0.7).sub(ring3[i].p); const l = A.length(), q = girth(i / (CR - 1)) + 0.45; if (l < q) P.vel.addScaledVector(flat(A, P.dir), (q - l) * 14 * dt * 6) } } // it pushes you aside
}
// Arms: they feel for you, come up close by, rear back and slam down
const REACH = 17 // how far from the middle of its body an arm can come up
function arm(z, L, k, dt, hot) {
  const m = angle(k.d, P.dir) * R; k.f ??= frame(k.d).Z.clone(); const lost = down(z, k, dt), body3 = angle(L.d, P.dir) * R; if (lost || L.beaten > G.t) { k.want = 0; k.wind = 0; k.down = 0 } else if (hot && k.i < (P.under ? 4 : 6) && m > 8.5 && k.wind <= 0) { k.want = 0; if (k.up < 0.1 && (k.move = (k.move || 0) + dt) > 0.25 + k.i * 0.22) { const root = V(...L.stumps[k.i]).multiplyScalar(4.2).applyQuaternion(L.deep.quaternion), w0 = flat(root, L.d); let d = null, bd = 9; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, q = offset(P.dir, Math.cos(a) * (3.9 + k.i * 0.45), Math.sin(a) * (3.9 + k.i * 0.45)), l = angle(q, L.d) * R, off = Math.acos(clamp(flat(q.clone().sub(L.d), L.d).dot(w0), -1, 1)); if (l < REACH && l > 5 && off < bd) { bd = off; d = q } } if (d && bd < 2 && height(d) < -2.6 && L.all.every((q) => q === k || angle(q.d, d) * R > 2.2)) { k.d.copy(d); k.want = 1; k.move = 0; k.next = 0.9 + Math.random() * 1.4; if (P.under) bubbles(d, P.h, 24); else { splash(d, 26, 1.5); foam(d, 14, 1.4, 4) } sfx.bubble() } } } else { if (!hot || body3 > REACH + 9) { const root = flat(V(...L.stumps[k.i]).applyQuaternion(L.deep.quaternion), L.d), rest = step(L.d, root, 10.5 + (k.i % 3)); if (k.up < 0.5) k.d.lerp(rest, 1 - Math.exp(-0.5 * dt)).normalize() } k.want = hot ? 1 : 0.42 }
  k.low = lerp(k.low, P.under && hot ? clamp(P.h + 0.2, -15, 0) : 0, 1 - Math.exp(-2.2 * dt)); if (lost && k.up < 0.05) { k.up = 0; k.d.copy(step(L.d, flat(V(...L.stumps[k.i]).applyQuaternion(L.deep.quaternion), L.d), 9.4)) } k.up = lerp(k.up, k.want, 1 - Math.exp(-(k.want > k.up ? 3.4 : 2.6) * dt)); if (m > 0.2) k.f.lerp(flat(P.dir.clone().sub(k.d), k.d), 1 - Math.exp(-(k.wind > 0 ? 6 : 2.2) * dt)); flat(k.f, k.d); let curl = 0.55 + Math.sin(G.t * 1.5 + k.o) * 0.5, rate = 3.5, sway = 0.5
  if (hot && m < 8.5 && k.up > 0.7 && k.wind <= 0 && k.down <= 0 && (k.next -= dt) < 0 && L.busy < 2 && G.t > (L.calm || 0)) { k.wind = 0.85; L.busy++; k.mark = P.dir.clone(); k.deep = P.under ? P.h : 0; warn(k.mark, k.deep, 2.1, 0.85); sfx.warn() }
  if (k.wind > 0) { curl = -0.85; rate = 6; sway = 0.15; if ((k.wind -= dt) <= 0) { k.down = 0.75; const l = angle(k.d, k.mark) * R; for (let i = 1; i <= 4; i++) { const d = step(k.d, k.f, l * i / 4); if (k.deep < -1.5) bubbles(d, k.deep + 0.5, 14); else { splash(d, 12, 1.4); foam(d, 7, 0.8, 4) } } if (k.deep >= -1.5) sfx.splash(); sfx.thud(); jolt(clamp(0.42 - m * 0.03, 0, 0.4)); if (angle(k.mark, P.dir) * R < 2.1 && Math.abs(P.h - k.deep) < 3) { ram(0.9, k.d); L.calm = G.t + 1.6; if (hurt(P.boat ? 11 : P.under ? 12 : 19, 'kraken', k.d.clone())) { sfx.bitten(); ui.toast('Slapped by a tentacle!') } } } }
  if (k.down > 0) { k.down -= dt; curl = k.down > 0.25 ? 1.9 : 0.8; rate = k.down > 0.25 ? 34 : 6; sway = 0.05; if (k.down <= 0) k.next = 1.4 + Math.random() * 2 }
  if (lost) { curl = 1.7; sway = 0.1 } const B = k.g.bend; B.x = 1; B.w = lerp(B.w, curl, 1 - Math.exp(-rate * dt)); B.y = lerp(B.y, sway, 0.12); B.z = G.t * 1.9 + k.o; put(k.g, k.d, -7 + k.up * 6.4 + k.low, k.f); k.g.m.rotation.y = Math.sin(G.t * 0.7 + k.o) * 0.25 * (k.wind > 0 || k.down > 0 ? 0 : 1); if (k.up > 0.3 && k.low > -2 && Math.random() < dt * 2.5) ring(k.d, 0.7)
}
// The model comes with eight short arms. They are cut back to stumps and the long arms grow out of those, so it has eight and never more
function trim(geo) {
  const P3 = geo.attributes.position, A0 = 1.46, sum = Array.from({ length: 8 }, () => [0, 0, 0, 0]), slot = (x, z) => ((Math.round((Math.atan2(x, z) - 0.35) / 0.7854) % 8) + 8) % 8
  for (let i = 0; i < P3.count; i++) { const x = P3.getX(i), y = P3.getY(i), z = P3.getZ(i), r = Math.hypot(x, z); if (r > A0 && r < A0 + 0.25 && y < 0.35) { const s = sum[slot(x, z)]; s[0] += x; s[1] += y; s[2] += z; s[3]++ } }
  const mid = sum.map((s, i) => { const n = s[3] || 1, a = i * 0.7854 + 0.35; return s[3] ? [s[0] / n, s[1] / n, s[2] / n] : [Math.sin(a) * 1.55, -0.45, Math.cos(a) * 1.55] })
  for (let i = 0; i < P3.count; i++) { const x = P3.getX(i), y = P3.getY(i), z = P3.getZ(i), r = Math.hypot(x, z); if (r > A0) { const s = mid[slot(x, z)], l = Math.hypot(s[0], s[2]), k = clamp((r - A0) / 0.35), q = 1 - k * k; P3.setXYZ(i, lerp(s[0] * 1.02, x * A0 / r, q * 0.92), lerp(s[1], y, q * 0.92), lerp(s[2] * 1.02, z * A0 / r, q * 0.92)); void l } }
  P3.needsUpdate = true; geo.computeVertexNormals(); return mid
}
// the long part of each arm, from the body up into the light
const RI = 14, SI = 9
function trunks(n) {
  const g = new THREE.BufferGeometry(), N = n * RI * SI, li = [], tint = new Float32Array(N * 3), a = [0.40, 0.11, 0.21], b = [0.56, 0.20, 0.28]
  for (let k = 0; k < n; k++) for (let i = 0; i < RI; i++) for (let j = 0; j < SI; j++) { const o = (k * RI + i) * SI + j, u = 0.5 + 0.5 * Math.cos(j / SI * 6.283), w = smooth01((i / (RI - 1) - 0.45) / 0.42); for (let c = 0; c < 3; c++) tint[o * 3 + c] = lerp(lerp(a[c], b[c], u * u), [0.79, 0.50, 0.47][c], w); if (i < RI - 1) { const p = (k * RI + i) * SI + (j + 1) % SI; li.push(o, p, o + SI, p, p + SI, o + SI) } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(tint, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); g.setIndex(li); const m = new THREE.Mesh(g, plain); m.frustumCulled = false; return m
}
function reach(L) {
  const p = L.trunk.geometry.attributes.position, q = L.trunk.geometry.attributes.normal,  S0 = L.deep.position, Q0 = L.deep.quaternion, A = V(), B = V(), C = V(), X = V(), Y = V(), O = V(), W = V()
  L.all.forEach((k, n) => { const s = k.g.m.scale.x, top = k.g.position.clone().addScaledVector(k.d, -0.1 * s).addScaledVector(k.f, -0.17 * s), out = flat(V(...L.stumps[k.i]).applyQuaternion(Q0), L.d); A.set(...L.stumps[k.i]).multiplyScalar(4.2 * 0.93).applyQuaternion(Q0).add(S0); B.copy(top).addScaledVector(k.d, -Math.max(2.5, top.distanceTo(A) * 0.55)).addScaledVector(out, 1.2 + Math.sin(G.t * 0.9 + k.o) * 0.9).lerp(V().copy(A).addScaledVector(out, 5).addScaledVector(k.d, -1.5), 0.2)
    for (let i = 0; i < RI; i++) { const u = i / (RI - 1), v = 1 - u, r = i > RI - 3 ? (i === RI - 2 ? 0.37 : 0.24) * s : lerp(1.32, 0.4 * s, (u / 0.86) ** 0.55); C.set(0, 0, 0).addScaledVector(A, v * v).addScaledVector(B, 2 * u * v).addScaledVector(top, u * u); W.set(0, 0, 0).addScaledVector(B, 2 * v).addScaledVector(A, -2 * v).addScaledVector(top, 2 * u).addScaledVector(B, -2 * u).normalize(); X.crossVectors(W, k.f).normalize(); Y.crossVectors(X, W)
      for (let j = 0; j < SI; j++) { const t = j / SI * 6.283; O.set(0, 0, 0).addScaledVector(Y, Math.cos(t)).addScaledVector(X, Math.sin(t)); const o = (n * RI + i) * SI + j; q.setXYZ(o, O.x, O.y, O.z); p.setXYZ(o, C.x + O.x * r, C.y + O.y * r, C.z + O.z * r) } } })
  p.needsUpdate = q.needsUpdate = true
}
// What the arms belong to. It lies in the pit and turns to follow you. Stay over it and it comes up to look; dive, and it opens its mouth, drags the water in and lunges
const MAW = 2.6 // how far its mouth is above its middle
function leviathan(z, L, dt, hot) {
  const out0 = (L.beaten || 0) > G.t; if (out0) hot = false; const m = angle(L.d, P.dir) * R, wet = hot && inWater(), mouth = L.h + MAW, gap = Math.hypot(m, P.h + 0.7 - mouth), glide = (k) => 1 - Math.exp(-k * dt); L.t2 += dt; L.o += dt
  const off = angle(z.d, P.dir) * R, spot = hot && L.act !== 'back' ? step(z.d, flat(P.dir.clone().sub(z.d), z.d), Math.min(off, inWater() ? 7 : 9)) : z.d
  if (L.act !== 'lunge' && L.act !== 'bitten') L.d.lerp(spot, glide(0.5)).normalize(); if (m > 0.5) L.f.lerp(flat(P.dir.clone().sub(L.d), L.d), glide(0.7)); flat(L.f, L.d)
  if (wet && m < 4.4 && L.act !== 'lunge' && P.h < mouth - 0.6 && P.h > L.h - 5) P.vy = Math.max(P.vy, 4) // nobody hides inside it
  let want = hot && off < 24 ? (P.under ? Math.min(-9.5, P.h - 6.5) : -9.4 + Math.sin(L.o * 0.23) * 2.2) : -17, wide = 0.55 + Math.sin(L.o * 1.3) * 0.06, rate = 0.55; want = Math.max(want, -17)
  if (hot && !L.act && off < 22 && G.t - (L.sang ?? -99) > 11) { L.sang = G.t + Math.random() * 6; sfx.groan(clamp(1.2 - gap / 30, 0.3, 1)); if (!P.under) for (let i = 0; i < 5; i++) ring(offset(L.d, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8), 1) }
  if (wet && off < 24) { L.beat = (L.beat || 0) - dt; if (L.beat < 0) { L.beat = clamp(gap / 14, 0.55, 1.5); sfx.heart() } }
  if (!L.act) { if (wet && gap < (P.under ? 15 : 10) && (L.next -= dt) < 0) { L.act = 'gape'; L.t2 = 0; sfx.gape(); sfx.warn(); nudge(0.35); ui.toast(P.under ? 'It is dragging you in! Swim away!' : 'The water is pulling you down!', 1900) } }
  else if (L.act === 'gape') { want = L.h; wide = 1.12 + Math.sin(L.o * 38) * 0.02; const k = clamp(L.t2 / 0.6), me = at(P.dir, P.h + 0.7), to = at(L.d, mouth).sub(me), l = to.length(); to.divideScalar(l || 1)
    if (wet && l < 17) { P.vel.addScaledVector(to, 5.4 * k * dt); P.vy += to.dot(P.dir) * 6.5 * k * dt; if (Math.random() < dt * 34) { const p = near3(me, 2.4); puff(p, to.clone().multiplyScalar(5 + Math.random() * 4), P.dir, { l: 0.9, s: 0.05 + Math.random() * 0.05, c: 0xcfeef4, glow: false, drag: 0 }) } }
    if (L.t2 > 1.45) { L.act = 'lunge'; L.t2 = 0; L.from = L.h; L.was = L.d.clone(); L.to = clamp(P.h - MAW + 0.5, -18.5, Math.min(L.h + 8.5, -2.9)); L.at = step(L.d, flat(P.dir.clone().sub(L.d), L.d), Math.min(m, 4.5)); sfx.roar() } }
  else if (L.act === 'lunge') { const u = clamp(L.t2 / 0.34), e = u * u * (3 - 2 * u); L.h = lerp(L.from, L.to, e); L.d.copy(L.was).lerp(L.at, e).normalize(); want = L.h; wide = u < 0.8 ? 1.2 : 0.42; if (Math.random() < 0.8) bubbles(offset(L.d, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6), L.h + MAW, 5)
    if (u >= 1) { L.act = 'bitten'; L.t2 = 0; const g2 = Math.hypot(angle(L.d, P.dir) * R, P.h + 0.7 - (L.h + MAW)); sfx.chomp2(); jolt(clamp(0.6 - g2 * 0.03, 0.1, 0.55)); bubbles(L.d, L.h + MAW + 0.5, 40); if (L.h > -4.5) { splash(L.d, 40, 2.1); foam(L.d, 20, 3, 5) } if (wet && g2 < 3.3 && hurt(30, 'deep', at(L.d, L.h))) { hitstop(0.13); nudge(1); punch(4); sfx.bitten(); ui.toast('It bit you! Get out of the water!', 2600); P.vy = 5; P.vel.addScaledVector(flat(P.dir.clone().sub(L.d), P.dir), 7) } } }
  else if (L.act === 'bitten') { want = L.h; wide = 0.4 + Math.max(0, Math.sin(L.t2 * 16)) * 0.16; if (L.t2 > 0.7) { L.act = 'back'; L.t2 = 0 } }
  else { want = -16; rate = 0.9; wide = 0.5; if (L.t2 > 2.6) { L.act = ''; L.next = 1.6 + Math.random() * 1.8 } }
  if (L.act !== 'lunge') L.h = lerp(L.h, want, glide(rate)); L.wide = lerp(L.wide, wide, glide(L.act === 'lunge' || L.act === 'bitten' ? 30 : 7)); L.maw.scale.set(L.wide, 0.85 + L.wide * 0.2, L.wide)
  { const e = at(L.d, 0.08).sub(cam.position).normalize(), low = -(L.h + MAW); L.look.visible = cam.position.length() > R + 0.1 && !P.room; if (L.look.visible) { stand(L.look, L.d, R + 0.08, L.f); lurk.uniforms.uIt.value.set(clamp(1.25 * Math.exp(-Math.max(0, low - 1) * 0.105)) * clamp(-e.dot(L.d) * 4 - 0.35), L.wide, 1, 0) } } // its eyes show on the water straight above its real ones, wherever you look from
  if (out0) want = -18; put(L.deep, L.d, L.h + Math.sin(L.o * 0.8) * 0.15, L.f); L.deep.m.rotation.set(Math.sin(L.o * 0.5) * 0.05, Math.sin(L.o * 0.31) * 0.12, Math.sin(L.o * 0.63) * 0.05); const b = 1 + Math.sin(L.o * 1.3) * 0.012; L.deep.m.scale.set(4.2 * b, 4.2 * (2 - b), 4.2 * b); reach(L); if (Math.random() < dt * 5) bubbles(offset(L.d, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7), L.h + 2, 2)
}
// ---------- hitting back ----------
const KEY = { shark: 'shark', jelly: 'jelly', serpent: 'serpent', kraken: 'arm' }
function down(z, q, dt) { if (!q.gone) return false; if (G.t < q.gone) return true; void dt; q.gone = 0; q.hp = null; delete z.away[q.i]; if (q.g) { q.g.visible = true; q.g.scale.setScalar(1) } if (z.kind === 'shark') { q.a = Math.random() * 6.283; q.d.copy(offset(z.d, Math.cos(q.a) * z.r * 0.9, Math.sin(q.a) * z.r * 0.9)); q.h = -3 } if (z.kind === 'serpent') { q.h = -9; q.next = 3 } if (z.kind === 'jelly') q.d.copy(q.home); return false }
function wound(z, q, n, from) {
  const F = FOES[KEY[z.kind]], where = () => (z.kind === 'serpent' ? jawAt(q) : z.kind === 'kraken' ? along(q, 0.75) : at(q.d, q.h + 1.1)); q.hp = (q.hp ?? F.hp) - n; z.seen = G.t; wounded(F.name, q.hp / F.hp, where); const p = where(); foam(q.d, 10, 1.2, 3.5)
  if (z.kind === 'shark' && from) { q.f.lerp(flat(q.d.clone().sub(from), q.d), 0.5); flat(q.f, q.d); if (q.mode !== 'charge') { q.mode = 'spent'; q.t = 0 } } if (z.kind === 'kraken') { q.wind = 0; q.next = Math.max(q.next, 1.2) } if (z.kind === 'serpent' && L0(q)) sfx.roar()
  if (q.hp > 0) return; q.fell = G.t; q.gone = z.away[q.i] = G.t + F.back; let pay = F.pay, done = F.done; splash(q.d, 40, 1.8); puffs(p, q.d)
  if (z.kind === 'kraken') { const L = z.live; L.lost = (L.lost || 0) + 1; if (L.lost >= FOES.deep.hp) { L.lost = 0; L.beaten = G.t + FOES.deep.back; L.act = 'back'; L.t2 = 0; pay += FOES.deep.pay; done = FOES.deep.done; sfx.groan(1); sfx.win(true); ui.banner('It has had enough', 'The thing goes back down. It will not be up again for a while', 'good', 4600) } }
  G.earn?.(pay, `${done}. ${pay} coins`)
}
const L0 = (q) => { const on = G.t - (q.cry || -9) > 2.5; if (on) q.cry = G.t; return on }
const puffs = (p, up) => { for (let i = 0; i < 16; i++) puff(p, V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5), up, { l: 0.9, s: 0.14, grow: 1, c: 0xf2f6fa, glow: false, drag: 3 }) }
const curve = (g, d, h, f, w, k, y1 = 0, z1 = 0) => { const s = g.m.scale.x, c = Math.abs(w) < 0.02 ? 0.02 : w, a = c * k, y = -0.5 + 3.3 * Math.sin(a) / c + y1, z = 3.3 * (1 - Math.cos(a)) / c + z1; return at(d, h).addScaledVector(d, y * s).addScaledVector(f, z * s) } // a point on something that bends
const along = (k, u) => curve(k.g, k.d, -7 + k.up * 6.4 + k.low, k.f, k.g.bend.w, u), jawAt = (L) => curve(L.head, L.d, L.h, L.f, L.head.bend.w, 1, 0.3 * Math.cos(L.head.bend.w), 0.7 * Math.cos(L.head.bend.w))
// everything here that a shot or a paddle can land on: where, how big, and what to do about it
export function quarry() {
  const out = []; for (const z of zones) { const L = z.live; if (!L) continue; const add = (q, p, r) => out.push({ p, r, hit: (n, from) => wound(z, q, n, from) })
    if (z.kind === 'shark') for (const s of L.all) if (s.d && !s.gone) add(s, at(s.d, s.h + 0.3), 1.35)
    if (z.kind === 'jelly') for (const j of L.all) if (!j.gone) add(j, at(j.d, j.h), 0.95)
    if (z.kind === 'serpent' && !L.gone) { add(L, jawAt(L), 1.4); add(L, curve(L.head, L.d, L.h, L.f, L.head.bend.w, 0.55), 1.15); if (L.rope) for (let i = 8; i < CR - 6; i += 5) if (ring3[i].p.length() > R - 0.8) add(L, ring3[i].p.clone(), girth(i / (CR - 1)) + 0.35) }
    if (z.kind === 'kraken' && !((L.beaten || 0) > G.t)) for (const k of L.all) if (!k.gone && k.up > 0.35) for (const u of [0.35, 0.65, 0.95]) add(k, along(k, u), 0.85)
  } return out
}
// Over the Long Drop the day goes out: a storm that never leaves, lightning close by, a hum from below
let next = 2
function gloom(dt) {
  const z = zones.find((q) => q.kind === 'kraken'), far = angle(z.d, P.dir) * R, want = P.room || G.mode === 'title' ? 0 : clamp((z.r + 24 - far) / 30); G.dread = Math.abs((G.dread || 0) - want) < 0.004 ? want : lerp(G.dread || 0, want, 1 - Math.exp(-0.9 * dt)); if (P.room) G.dread = 0; dread(G.dread); if (G.dread < 0.45) return
  if ((next -= dt) < 0) { next = 2.4 + Math.random() * 5; const a = Math.random() * 6.283, m = 24 + Math.random() * 38, d = offset(P.dir, Math.cos(a) * m, Math.sin(a) * m); strike({ d, h: 0, to: at(d, 0) }, true); flash(0.3 + (1 - m / 62) * 0.35, m / 34); if (m < 36) nudge(0.3) }
}

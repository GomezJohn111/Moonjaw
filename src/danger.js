// Places that bite back: sharks, jellyfish, a serpent and something with arms. Red flags float round each one.
import * as THREE from 'three'
import { Builder, R, T, V, angle, clamp, frame, lerp, ll, offset } from './geo.js'
import { G, P, at, cam, flat, scene, step } from './core.js'
import { DANGERS } from './data.js'
import { one } from './assets.js'
import { lurk, own, plain } from './render.js'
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
export const WHO = { shark: 'A shark', jelly: 'A jellyfish', serpent: 'The sea serpent', kraken: 'Something with too many arms', deep: 'The thing at the bottom of the Long Drop', lava: 'The volcano', bolt: 'Lightning', rock: 'A falling rock', monster: 'The sea monster' }
let sore = 0
export function hurt(n, what, from = null) { G.blow = from; if (P.safe || G.t < sore || ['down', 'drown', 'ashore', 'title', 'style'].includes(G.mode) || P.room) return false; sore = G.t + 0.7; net.send({ t: 'ouch', d: n, w: what }); return true } // the shared world takes the health away
const put = (g, d, h, f) => stand(g, d, R + h, f), body = (n, s = 1) => { const g = new THREE.Group(), m = one(n); m.scale.setScalar(s); g.add(m); g.m = m; if (KIND[n]) limber(g, m, n); scene.add(g); return g }
// Bodies that bend. kind: how the thing is built. bend: 0 swims / 1 stands up, side to side, phase, curl. jaw: hinge height, hinge depth, how far open, how far down the jaw reaches
const KIND = { shark2: { bend: [0, 0.3, 0, 0], jaw: [-9, 0.62, 0, 0] }, sharkjaw: { bend: [0, 0.3, 0, 0], jaw: [-0.055, 0.67, 0, 0] }, serpent: { bend: [1, 0.25, 0, 0], jaw: [2.92, 0.55, 0, 0.55] }, tentacle: { bend: [1, 0.5, 0, 0], jaw: [99, 99, 0, 0] } }
export function limber(g, m, n) { const k = KIND[n], u = { uBend: { value: new THREE.Vector4(...k.bend) }, uJaw: { value: new THREE.Vector4(...k.jaw) }, uHinge: { value: 0 } }; m.material = own(m.material, u, { BEND: 1 }); g.bend = u.uBend.value; g.jaw = u.uJaw.value; g.hinge = u.uHinge; m.frustumCulled = false; return g }
const foam = (d, n, w, v = 3) => { for (let i = 0; i < n * 1.6; i++) puff(at(offset(d, (Math.random() - 0.5) * w, (Math.random() - 0.5) * w), 0.05), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(v).addScaledVector(d, v * 0.8), d, { l: 0.4 + Math.random() * 0.3, s: 0.03 + Math.random() * 0.035, grow: 0, g: 8, c: 0xeefaff, glow: false }) }
const ram = (k, from) => { const b = P.boat; if (!b) return; b.bob += k * 3; b.v *= 1 - 0.6 * k; b.shove = flat(b.dir.clone().sub(from), b.dir).multiplyScalar(5 * k); jolt(0.35 * k); sfx.thud() } // the boat is knocked aside
// a shark is two models: the body, and the lower jaw that swings down from it
export function sharkBody(s) { const g = body('shark2', s), j = one('sharkjaw'); g.m.add(j); const k = limber({}, j, 'sharkjaw'); j.material.uniforms.uBend.value = g.bend; g.open = (v) => { g.jaw.z = v * 0.34; k.hinge.value = 0.0001 + v * 0.72 }; g.jawm = j; return g }
let flagG; function flags(z) {
  flagG ??= new Builder().add('cyl', 0x3a3440, T(0, 1.75, 0, 0, 0, 0, 0.03, 1.1, 0.03)).add('box', 0xd8392a, T(0.36, 2.05, 0, 0, 0, 0, 0.66, 0.42, 0.03), { sway: 0.6 }).build(); const n = Math.round(z.r / 3)
  return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, d = offset(z.d, Math.cos(a) * z.r, Math.sin(a) * z.r); if (height(d) > -1) return null; const g = body('buoy', 1.15); g.add(new THREE.Mesh(flagG, plain)); return { g, d, o: i * 1.3, f: frame(d).Z } }).filter(Boolean)
}
function wake(z) {
  z.live = { flags: flags(z), t: 0, busy: 0 }; const L = z.live
  if (z.kind === 'shark') L.all = Array.from({ length: z.n }, (_, i) => ({ g: sharkBody(1.05 + (i % 3) * 0.22), i, a: i / z.n * 6.283, r: z.r * (0.25 + 0.6 * i / z.n), d: null, f: V(0, 1, 0), h: -0.55, v: 2, rest: i * 0.4, mode: 'roam', t: 0, ph: i * 2, open: 0, way: i % 2 ? 1 : -1 }))
  if (z.kind === 'jelly') L.all = Array.from({ length: z.n }, (_, i) => { const a = i * 2.4, m = z.r * Math.sqrt((i + 0.5) / z.n) * 0.92, d = offset(z.d, Math.cos(a) * m, Math.sin(a) * m); return { g: body('jelly', 1.1 + (i % 4) * 0.35), d, home: d.clone(), deep: -0.7 - (i % 4) * 1.0, h: -1, o: i * 1.7, v: V() } })
  if (z.kind === 'serpent') { L.head = body('serpent', 1.85); L.humps = [1.45, 1.4, 1.28, 1.1, 0.9, 0.65].map((s) => body('hump', s)); L.a = 0; L.d = offset(z.d, z.r * 0.5, 0); L.f = frame(z.d).Z.clone(); L.trail = []; L.next = 2.5; L.v = 2; L.up = 0; L.n = 0 }
  if (z.kind === 'kraken') L.all = Array.from({ length: z.n }, (_, i) => ({ g: body('tentacle', 1.9 + (i % 3) * 0.35), i, d: offset(z.d, Math.cos(i * 2.4) * (4 + i * 1.6), Math.sin(i * 2.4) * (4 + i * 1.6)), f: null, up: 0, want: 0, next: 1 + i * 0.6, o: i * 2.1, curl: 0.4, wind: 0, down: 0, low: 0 }))
  if (z.kind === 'kraken') { L.deep = body('leviathan', 4.2); L.deep.m.material = own(L.deep.m.material, {}, { LURE: 1 }); L.trunk = trunks(L.all.length); scene.add(L.trunk); L.maw = one('levimaw'); L.deep.m.add(L.maw); L.look = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), lurk); L.look.layers.set(1); L.look.renderOrder = 6; L.look.frustumCulled = false; scene.add(L.look); L.d = z.d.clone(); L.f = frame(z.d).Z.clone(); L.h = -17; L.act = ''; L.t2 = 0; L.next = 3; L.wide = 0.5; L.o = 0 }
}
function sleep(z) { const L = z.live; for (const g of [...L.flags.map((q) => q.g), ...(L.all || []).map((q) => q.g), L.head, L.deep, ...(L.humps || [])]) if (g) { if (L.look) { scene.remove(L.look); L.look.geometry.dispose(); L.look = null; scene.remove(L.trunk); L.trunk.geometry.dispose(); L.deep.m.material.dispose() } L.maw?.geometry.dispose(); scene.remove(g); g.m.geometry.dispose(); if (g.jawm) { g.jawm.geometry.dispose(); g.jawm.material.dispose() } if (g.bend) g.m.material.dispose() } z.live = null }
const inWater = () => P.swim && !P.boat, LEASH = 18 // once something is after you, it follows this far past the flags
const chased = (z) => !P.fly && !P.safe && !P.room && (P.swim || P.boat) && !['down', 'drown', 'ashore', 'title', 'style'].includes(G.mode) && angle(z.d, P.dir) * R < z.r + (G.t - (z.seen ?? -99) < 6 ? LEASH : 0)
export function updateDangers(dt) {
  gloom(dt); const t = G.t; for (const z of zones) {
    const far = angle(z.d, P.dir) * R; if (P.room || far > z.r + 75) { if (z.live) sleep(z); continue } if (!z.live) wake(z); const L = z.live, inside = far < z.r; L.t += dt
    if (inside && t - z.warned > 45 && G.mode !== 'title' && !P.fly) { z.warned = t; ui.banner(z.name, z.warn, 'danger', 3600); sfx.warn() } if (inside) z.warned = Math.max(z.warned, t - 40)
    const hot = chased(z); if (hot && inside) z.seen = t
    for (const q of L.flags) put(q.g, q.d, -0.05 + Math.sin(t * 1.5 + q.o) * 0.08, q.f)
    if (z.kind === 'shark') { L.busy = L.all.filter((s) => s.mode === 'wind' || s.mode === 'charge').length; for (const s of L.all) shark(z, L, s, dt, hot) }
    if (z.kind === 'jelly') for (const j of L.all) jelly(j, dt, hot && inWater())
    if (z.kind === 'serpent') serpent(z, L, dt, hot)
    if (z.kind === 'kraken') { L.busy = L.all.filter((k) => k.wind > 0).length; for (const k of L.all) arm(z, L, k, dt, hot); leviathan(z, L, dt, hot) }
  }
}
// Sharks roam in wide loops. When you come in they close in and circle, pick a moment, coil up, and charge in a straight line you can dodge
function shark(z, L, s, dt, hot) {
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
  const m = angle(j.d, P.dir) * R, beat = (G.t * 0.62 + j.o) % 1, push = beat < 0.35 ? Math.sin(beat / 0.35 * Math.PI) : 0, near = hot && m < 11, goal = near ? P.dir : j.home, to = goal.clone().sub(j.d); if (to.length() * R > 0.4) { flat(to, j.d); j.v.lerp(to.multiplyScalar(near ? 2.5 : 0.7), dt * (0.3 + push * 3)) } j.v.multiplyScalar(Math.exp(-0.7 * dt)); const l = j.v.length(); if (l > 0.02) { const nd = step(j.d, j.v.clone().divideScalar(l), l * dt * (0.35 + push * 1.6)); if (height(nd) < -1.6) j.d.copy(nd) }
  j.h = lerp(j.h, near ? clamp(P.h + 0.5, -4, -0.35) : j.deep + Math.sin(G.t * 0.5 + j.o) * 0.35, 1 - Math.exp(-(near ? 0.9 : 0.5) * dt)); const k = 1 - push * 0.24 + (beat > 0.35 ? Math.sin((beat - 0.35) / 0.65 * Math.PI) * 0.1 : 0); j.zap = Math.max(0, (j.zap || 0) - dt * 2)
  put(j.g, j.d, j.h + push * 0.1, frame(j.d).Z); j.g.m.rotation.set(clamp(l * 0.25, 0, 0.5), j.o, Math.sin(G.t * 1.1 + j.o) * 0.12); j.g.scale.set(k + j.zap * 0.3, (2 - k) * (1 + push * 0.12), k + j.zap * 0.3)
  if (m < 42) sparks(j, dt, m, near)
  if (hot && at(P.dir, P.h + 0.7).distanceTo(at(j.d, j.h)) < 1.35 && hurt(11, 'jelly', j.d.clone())) { j.zap = 1; ui.toast('A jellyfish gave you a shock!'); sfx.zap(); shocked(at(j.d, j.h)) }
}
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
// The serpent chases, towers over you, and then either strikes from above or dives and comes up underneath
function serpent(z, L, dt, hot) {
  const m = angle(L.d, P.dir) * R, goal = hot ? P.dir : offset(z.d, Math.cos((L.a += dt * 0.16)) * z.r * 0.6, Math.sin(L.a) * z.r * 0.6), to = goal.clone().sub(L.d); L.act ??= ''; L.t2 = (L.t2 || 0) + dt; let v = hot ? (m > 8.5 ? 7.4 : m < 5.5 ? -1.6 : 1.6) : 3, curl = 0.25 + Math.sin(G.t * 1.1) * 0.14, open = 0, base = 0, turn = 1.9, sway = 0.24
  if (hot && !L.hunting) { L.hunting = true; sfx.roar(); jolt(0.2) } if (!hot) L.hunting = false
  if (!L.act && hot && m < 12 && (L.next -= dt) < 0) { L.act = ++L.n % 3 ? 'rear' : 'dive'; L.t2 = 0; L.mark = P.dir.clone(); if (L.act === 'rear') { warn(L.mark, 0, 3, 0.95); sfx.warn() } else { splash(L.d, 40, 2); sfx.splash() } }
  if (L.act === 'rear') { v = 0; turn = 5; curl = -0.75 * smooth01(L.t2 / 0.7); open = clamp(L.t2 / 0.5); sway = 0.1; if (L.t2 > 0.95) { L.act = 'strike'; L.t2 = 0; sfx.roar() } }
  else if (L.act === 'strike') { v = 0; const u = L.t2 / 0.95; curl = u < 0.16 ? lerp(-0.75, 1.75, u / 0.16) : lerp(1.75, 0.25, smooth01((u - 0.4) / 0.6)); open = u < 0.2 ? 1 : 0; sway = 0.05; L.reach = u < 0.16 ? u / 0.16 : clamp(1 - (u - 0.4) / 0.6); if (u > 0.16 && !L.done) { L.done = true; bite(L, 3, 24, 'The serpent got you! Get out of here') } if (u >= 1) { L.act = ''; L.done = false; L.next = 1.7 + Math.random() * 1.2 } }
  else if (L.act === 'dive') { base = -9 * smooth01(L.t2 / 0.6); v = 0; if (L.t2 > 0.7) { if (!L.told) { L.told = true; L.mark = P.dir.clone(); warn(L.mark, 0, 3.2, 1.15); sfx.warn() } foam(offset(L.mark, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3), 1, 1, 1.5) } if (L.t2 > 1.85) { L.d.copy(step(L.mark, L.f, -1.2)); L.act = 'burst'; L.t2 = 0; L.told = false; L.trail.length = 0; L.up = -7; bite(L, 3.2, 26, 'It came up right under you!') } }
  else if (L.act === 'burst') { v = 0; const u = L.t2 / 1.5; L.up = u < 0.16 ? lerp(-7, 2.2, u / 0.16) : lerp(2.2, 0, smooth01((u - 0.3) / 0.7)); base = L.up; curl = u < 0.3 ? -0.15 : 0.35; open = u < 0.45 ? 1 : 0; if (u >= 1) { L.act = ''; L.next = 1.8 + Math.random() } }
  if (to.length() * R > 0.1) { flat(to, L.d); L.f.lerp(to, 1 - Math.exp(-turn * dt)); flat(L.f, L.d) } L.v = lerp(L.v, v, 1 - Math.exp(-2.5 * dt)); const nd = step(L.d, L.f, L.v * dt); if (height(nd) < -2) L.d.copy(nd); if (!L.trail.length || angle(L.trail[0], L.d) * R > 0.12) { L.trail.unshift(L.d.clone()); if (L.trail.length > 240) L.trail.pop() }
  const B = L.head.bend, k = 1 - Math.exp(-(L.act ? 26 : 5) * dt); B.x = 1; B.y = lerp(B.y, sway, 0.1); B.z = G.t * 2.1; B.w = lerp(B.w, curl, k); L.head.jaw.z = lerp(L.head.jaw.z, open * 0.9, 1 - Math.exp(-16 * dt)); const r0 = L.act === 'strike' ? L.reach * clamp(angle(L.d, L.mark) * R - 6.2, 0, 4) : 0
  put(L.head, r0 ? step(L.d, L.f, r0) : L.d, Math.sin(G.t * 1.4) * 0.22 + base, L.f); L.head.m.rotation.set(clamp(L.v * 0.02, -0.1, 0.16), 0, 0)
  let k0 = 0, sum = 0; L.humps.forEach((h, i) => { const want = 3 + i * 3.1; while (k0 < L.trail.length - 1 && sum < want) { sum += angle(L.trail[k0], L.trail[k0 + 1]) * R; k0++ } const d = sum >= want ? L.trail[k0] : step(L.d, L.f, -want), f = k0 > 1 && sum >= want ? L.trail[k0 - 1].clone().sub(d) : L.f.clone(); flat(f, d); if (f.lengthSq() < 0.5) f.copy(frame(d).Z); put(h, d, Math.sin(G.t * (1.6 + Math.abs(L.v) * 0.25) - i * 1.05) * 0.8 - 0.45 + (L.act === 'dive' || L.act === 'burst' ? Math.min(0, base) * 0.8 : 0), f); h.m.rotation.x = Math.cos(G.t * (1.6 + Math.abs(L.v) * 0.25) - i * 1.05) * 0.24; if (Math.random() < dt * 1.5) ring(d, 0.5) })
  if (Math.random() < dt * (3 + Math.abs(L.v))) { ring(L.d, 0.8); if (L.v > 4) foam(step(L.d, L.f, 0.8), 2, 1.4, 2) }
}
const smooth01 = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
function bite(L, r, n, words) { splash(L.mark, 46, 2.2); foam(L.mark, 26, 2.4, 6); sfx.splash(); sfx.boom(0.55); const m = angle(L.mark, P.dir) * R; jolt(clamp(0.6 - m * 0.03, 0, 0.55)); if (m < r && P.h > -4 && !P.fly) { ram(1, L.d); if (hurt(P.boat ? Math.round(n * 0.6) : n, 'serpent', L.d.clone())) { sfx.bitten(); ui.toast(words) } } }
// Arms: they feel for you, come up close by, rear back and slam down
function arm(z, L, k, dt, hot) {
  const m = angle(k.d, P.dir) * R; k.f ??= frame(k.d).Z.clone(); if (hot && k.i < (P.under ? 4 : 6) && m > 8.5 && k.wind <= 0) { k.want = 0; if (k.up < 0.1 && (k.move = (k.move || 0) + dt) > 0.25 + k.i * 0.22) { const a = Math.random() * 6.283, d = offset(P.dir, Math.cos(a) * (3.9 + k.i * 0.45), Math.sin(a) * (3.9 + k.i * 0.45)); if (height(d) < -2.6 && L.all.every((q) => q === k || angle(q.d, d) * R > 2.2)) { k.d.copy(d); k.want = 1; k.move = 0; k.next = 0.9 + Math.random() * 1.4; if (P.under) bubbles(d, P.h, 24); else { splash(d, 26, 1.5); foam(d, 14, 1.4, 4) } sfx.bubble() } } } else k.want = hot ? 1 : 0.42
  k.low = lerp(k.low, P.under && hot ? clamp(P.h + 0.2, -15, 0) : 0, 1 - Math.exp(-2.2 * dt)); k.up = lerp(k.up, k.want, 1 - Math.exp(-(k.want > k.up ? 3.4 : 2.6) * dt)); if (m > 0.2) k.f.lerp(flat(P.dir.clone().sub(k.d), k.d), 1 - Math.exp(-(k.wind > 0 ? 6 : 2.2) * dt)); flat(k.f, k.d); let curl = 0.55 + Math.sin(G.t * 1.5 + k.o) * 0.5, rate = 3.5, sway = 0.5
  if (hot && m < 8.5 && k.up > 0.7 && k.wind <= 0 && k.down <= 0 && (k.next -= dt) < 0 && L.busy < 2 && G.t > (L.calm || 0)) { k.wind = 0.85; L.busy++; k.mark = P.dir.clone(); k.deep = P.under ? P.h : 0; warn(k.mark, k.deep, 2.1, 0.85); sfx.warn() }
  if (k.wind > 0) { curl = -0.85; rate = 6; sway = 0.15; if ((k.wind -= dt) <= 0) { k.down = 0.75; const l = angle(k.d, k.mark) * R; for (let i = 1; i <= 4; i++) { const d = step(k.d, k.f, l * i / 4); if (k.deep < -1.5) bubbles(d, k.deep + 0.5, 14); else { splash(d, 12, 1.4); foam(d, 7, 0.8, 4) } } if (k.deep >= -1.5) sfx.splash(); sfx.thud(); jolt(clamp(0.42 - m * 0.03, 0, 0.4)); if (angle(k.mark, P.dir) * R < 2.1 && Math.abs(P.h - k.deep) < 3) { ram(0.9, k.d); L.calm = G.t + 1.6; if (hurt(P.boat ? 11 : P.under ? 12 : 19, 'kraken', k.d.clone())) { sfx.bitten(); ui.toast('Slapped by a tentacle!') } } } }
  if (k.down > 0) { k.down -= dt; curl = k.down > 0.25 ? 1.9 : 0.8; rate = k.down > 0.25 ? 34 : 6; sway = 0.05; if (k.down <= 0) k.next = 1.4 + Math.random() * 2 }
  const B = k.g.bend; B.x = 1; B.w = lerp(B.w, curl, 1 - Math.exp(-rate * dt)); B.y = lerp(B.y, sway, 0.12); B.z = G.t * 1.9 + k.o; put(k.g, k.d, -7 + k.up * 6.4 + k.low, k.f); k.g.m.rotation.y = Math.sin(G.t * 0.7 + k.o) * 0.25 * (k.wind > 0 || k.down > 0 ? 0 : 1); if (k.up > 0.3 && k.low > -2 && Math.random() < dt * 2.5) ring(k.d, 0.7)
}
// the long part of each arm, from the body up into the light. Only divers see it
const RI = 14, SI = 9
function trunks(n) {
  const g = new THREE.BufferGeometry(), N = n * RI * SI, li = [], tint = new Float32Array(N * 3), a = [0.36, 0.10, 0.20], b = [0.50, 0.18, 0.26]
  for (let k = 0; k < n; k++) for (let i = 0; i < RI; i++) for (let j = 0; j < SI; j++) { const o = (k * RI + i) * SI + j, u = 0.5 + 0.5 * Math.cos(j / SI * 6.283); for (let c = 0; c < 3; c++) tint[o * 3 + c] = lerp(a[c], b[c], u * u); if (i < RI - 1) { const p = (k * RI + i) * SI + (j + 1) % SI; li.push(o, p, o + SI, p, p + SI, o + SI) } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(tint, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); g.setIndex(li); const m = new THREE.Mesh(g, plain); m.frustumCulled = false; return m
}
function reach(L) {
  L.trunk.visible = P.under; if (!P.under) return; const p = L.trunk.geometry.attributes.position, q = L.trunk.geometry.attributes.normal, mid = at(L.d, L.h - 0.6), A = V(), B = V(), C = V(), X = V(), Y = V(), O = V(), W = V()
  L.all.forEach((k, n) => { const s = k.g.m.scale.x, top = k.g.position.clone().addScaledVector(k.d, -0.55 * s), out = flat(top.clone().sub(mid), L.d); A.copy(mid).addScaledVector(out, 5.6); B.copy(top).addScaledVector(k.d, -Math.max(2.5, top.distanceTo(A) * 0.55)).addScaledVector(out, 1.6 + Math.sin(G.t * 0.9 + k.o) * 1.1)
    for (let i = 0; i < RI; i++) { const u = i / (RI - 1), v = 1 - u, r = lerp(1.15, 0.34 * s, u ** 0.6); C.set(0, 0, 0).addScaledVector(A, v * v).addScaledVector(B, 2 * u * v).addScaledVector(top, u * u); W.set(0, 0, 0).addScaledVector(B, 2 * v).addScaledVector(A, -2 * v).addScaledVector(top, 2 * u).addScaledVector(B, -2 * u).normalize(); X.crossVectors(W, k.f).normalize(); Y.crossVectors(X, W)
      for (let j = 0; j < SI; j++) { const t = j / SI * 6.283; O.set(0, 0, 0).addScaledVector(Y, Math.cos(t)).addScaledVector(X, Math.sin(t)); const o = (n * RI + i) * SI + j; q.setXYZ(o, O.x, O.y, O.z); p.setXYZ(o, C.x + O.x * r, C.y + O.y * r, C.z + O.z * r) } } })
  p.needsUpdate = q.needsUpdate = true
}
// What the arms belong to. It lies in the pit and turns to follow you. Stay over it and it comes up to look; dive, and it opens its mouth, drags the water in and lunges
const MAW = 2.6 // how far its mouth is above its middle
function leviathan(z, L, dt, hot) {
  const m = angle(L.d, P.dir) * R, wet = hot && inWater(), mouth = L.h + MAW, gap = Math.hypot(m, P.h + 0.7 - mouth), glide = (k) => 1 - Math.exp(-k * dt); L.t2 += dt; L.o += dt
  const off = angle(z.d, P.dir) * R, spot = hot && L.act !== 'back' ? step(z.d, flat(P.dir.clone().sub(z.d), z.d), Math.min(off, inWater() ? 7 : 2)) : z.d; // it leaves the middle of its pit only for swimmers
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
  reach(L); put(L.deep, L.d, L.h + Math.sin(L.o * 0.8) * 0.15, L.f); L.deep.m.rotation.set(Math.sin(L.o * 0.5) * 0.05, Math.sin(L.o * 0.31) * 0.12, Math.sin(L.o * 0.63) * 0.05); const b = 1 + Math.sin(L.o * 1.3) * 0.012; L.deep.m.scale.set(4.2 * b, 4.2 * (2 - b), 4.2 * b); if (Math.random() < dt * 5) bubbles(offset(L.d, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7), L.h + 2, 2)
}
// Over the Long Drop the day goes out: a storm that never leaves, lightning close by, a hum from below
let next = 2
function gloom(dt) {
  const z = zones.find((q) => q.kind === 'kraken'), far = angle(z.d, P.dir) * R, want = P.room || G.mode === 'title' ? 0 : clamp((z.r + 24 - far) / 30); G.dread = Math.abs((G.dread || 0) - want) < 0.004 ? want : lerp(G.dread || 0, want, 1 - Math.exp(-0.9 * dt)); if (P.room) G.dread = 0; dread(G.dread); if (G.dread < 0.45) return
  if ((next -= dt) < 0) { next = 2.4 + Math.random() * 5; const a = Math.random() * 6.283, m = 24 + Math.random() * 38, d = offset(P.dir, Math.cos(a) * m, Math.sin(a) * m); strike({ d, h: 0, to: at(d, 0) }, true); flash(0.3 + (1 - m / 62) * 0.35, m / 34); if (m < 36) nudge(0.3) }
}

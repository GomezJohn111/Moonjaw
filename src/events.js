// Things that happen to everybody at once: eruptions, falling stars, a fish frenzy, storms. The shared world says what and when; the seed makes it look the same for all.
import * as THREE from 'three'
import { Builder, R, T, V, angle, clamp, frame, offset, rng } from './geo.js'
import { P, at, scene } from './core.js'
import { EVENTS, FISH, REGIONS } from './data.js'
import { one } from './assets.js'
import { plain } from './render.js'
import { fishable, height, platformAt, region } from './world.js'
import { stand } from './actors.js'
import { ring, splash } from './splash.js'
import { burst, puff, warn } from './fx.js'
import { hurt } from './danger.js'
import { leave } from './forage.js'
import { wx } from './weather.js'
import { net } from './net.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'

export const ev = { e: null, at: '', start: 0, end: 0 }, world = { grav: 1, wx: null }
export let shake = 0; export const felt = { k: 0 }, jolt = (k) => { shake = Math.max(shake, k); felt.k = Math.max(felt.k, k) } // felt: the last knock everybody has still to react to
const HOT = { lava: 0xff7a2a, rock: 0xff9a4a, star: 0xffe9a0 }, bombs = []; let plan = [], told = '', pulse = 0
export const on = (e) => ev.e === e && net.now() >= ev.start && net.now() < ev.end
export const gravity = () => (on('moon') ? 0.3 : 1) * world.grav
const surface = (d) => Math.max(0, height(d), platformAt(d)?.h ?? 0)

export function setEvent(m, quiet) {
  plan = []; blown = false; if (!EVENTS[m?.e]) { ev.e = null; return } Object.assign(ev, m); const E = EVENTS[m.e], where = region[m.at]?.name
  if (m.e === 'race') { const f = FISH.find((x) => x.id === m.f); if (f) { ui.banner(`${f.name} is ${m.where}`, 'A legendary fish! The first to land it wins. You need a moonsilver or obsidian rod', 'good', 6500); ui.line('', `Legend race: ${f.name} is ${m.where}. The first to land it wins, and everybody who tries gets something`, 'news'); if (!quiet) sfx.gong?.() } return }
  if (!quiet) { ui.banner(E.name, E.soon, ['erupt', 'doom', 'bolts', 'quake'].includes(m.e) ? 'danger' : 'good', 4600); ui.line('', `${E.name}${m.e === 'frenzy' ? ` at ${where}` : ''}`, 'news'); ['erupt', 'doom', 'bolts', 'quake'].includes(m.e) ? sfx.warn() : sfx.win(false) }
  if (['erupt', 'stars', 'doom', 'bolts'].includes(m.e)) draw(m)
}
// what falls where: worked out from the seed, one list for every island, so two players side by side see the same rock
function draw(m) {
  const kinds = { erupt: ['lava', 0.55, ['ember']], stars: ['star', 2.6], doom: ['rock', 0.6], bolts: ['bolt', 1.7] }[m.e], len = m.end - m.start - 4
  for (const id of kinds[2] || REGIONS.map((r) => r.id)) { const r = rng(m.seed + REGIONS.findIndex((q) => q.id === id) * 1009), c = region[id].dir; for (let t = 1; t < len; t += kinds[1] * (0.6 + r() * 0.8)) { const a = r() * 6.283, q = m.e === 'erupt' ? 9 + r() * 30 : Math.sqrt(r()) * 42, d = offset(c, Math.cos(a) * q, Math.sin(a) * q); plan.push({ t: m.start + t, kind: kinds[0], d, id, fly: m.e === 'erupt' ? 2.4 + r() : m.e === 'bolts' ? 1.1 : m.e === 'doom' ? 2.6 : 1.8, big: 0.7 + r() * 0.7, keep: r() }) } }
  plan.sort((a, b) => a.t - b.t); plan = plan.filter((q) => q.t > net.now())
}
let blown = false; let ballG; const ball = (c) => { ballG ??= new Builder().add('ball', 0xffffff, T(0, 0, 0, 0, 0, 0, 0.5), { glow: true }).build(); const g = ballG.clone(), t = g.attributes.aTint; for (let i = 0; i < t.count; i++) t.setXYZ(i, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); const m = new THREE.Mesh(g, plain); m.layers.set(1); return m }
let flameG; const flame = (from, to) => { // a burning rock with a long tail pointing back the way it came
  flameG ??= new Builder().add('ball', 0xfff0b8, T(0, 0, 0, 0, 0, 0, 0.62), { glow: true }).add('cone', 0xffc24a, T(0, 2, 0, 0, 0, 0, 0.64, 4, 0.64), { glow: true }).add('cone', 0xff7a2a, T(0, 3.5, 0, 0, 0, 0, 0.58, 7, 0.58), { glow: true }).add('cone', 0xe8452a, T(0, 5.2, 0, 0, 0, 0, 0.48, 10.4, 0.48), { glow: true }).build()
  const m = new THREE.Mesh(flameG.clone(), plain); m.layers.set(1); m.quaternion.setFromUnitVectors(V(0, 1, 0), from.clone().sub(to).normalize()); return m }
function throwOne(q) {
  if (angle(q.d, P.dir) * R > 75) return; const h = surface(q.d), to = q.d.clone().multiplyScalar(R + h), b = { ...q, h, to, k: 0 }
  if (q.kind !== 'star') warn(q.d, h, q.kind === 'bolt' ? 2.2 : 2.4, q.fly)
  if (q.kind !== 'bolt') { b.m = q.kind === 'rock' ? null : ball(HOT[q.kind]); if (b.m) b.m.scale.setScalar((q.kind === 'star' ? 0.5 : 0.95) * q.big); b.from = q.kind === 'lava' ? region.ember.dir.clone().multiplyScalar(R + 13) : to.clone().addScaledVector(q.d, q.kind === 'rock' ? 58 : 46).addScaledVector(frame(q.d).X, q.kind === 'rock' ? 62 : 26); if (!b.m) { b.m = flame(b.from, b.to); b.m.scale.setScalar(1.5 * q.big) } b.m.position.copy(b.from); scene.add(b.m); if (q.kind === 'lava') { burst(b.from, region.ember.dir, 8, { pow: 9, s: 0.3, c: 0xff7a2a, g: 9 }); sfx.fizz() } } bombs.push(b)
}
function falling(dt) {
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i]; b.k += dt / b.fly; const k = Math.min(1, b.k), up = b.d
    if (b.m) { b.m.position.lerpVectors(b.from, b.to, b.kind === 'star' ? k * k : k); if (b.kind === 'lava') b.m.position.addScaledVector(up, Math.sin(k * Math.PI) * 17); if (b.kind === 'rock') { b.m.scale.x = b.m.scale.z = 1.5 * b.big * (1 + Math.sin(b.k * 90) * 0.1); if (Math.random() < dt * 45) puff(b.m.position.clone().add(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), up, { l: 1.2 + Math.random(), s: (0.15 + Math.random() * 0.25) * b.big, c: Math.random() < 0.5 ? 0xff7a2a : 0xffc24a, g: 3 }) } else if (Math.random() < dt * 40) puff(b.m.position, V(), up, { l: 0.7, s: 0.3 * b.big, c: b.kind === 'star' ? 0xfff0b0 : 0xff9040, grow: b.kind === 'star' ? 0 : 0.3 }) }
    if (k < 1) continue; bombs.splice(i, 1); if (b.m) { scene.remove(b.m); b.m.geometry.dispose() } const d = angle(b.d, P.dir) * R, wet = height(b.d) < -0.2, near = clamp(1 - d / 40)
    if (b.kind === 'bolt') { strike(b); if (d < 2.3) hurt(30, 'bolt') && ui.toast('Struck by lightning!') } else { burst(b.to, up, b.kind === 'star' ? 14 : b.kind === 'rock' ? 40 : 22, { pow: b.kind === 'star' ? 4 : b.kind === 'rock' ? 11 : 7, s: b.kind === 'rock' ? 0.34 : 0.2, c: HOT[b.kind], g: 8 }); if (b.kind !== 'star') { for (let j = 0; j < 5; j++) puff(b.to, up.clone().multiplyScalar(1 + Math.random() * 2), up, { l: 2, s: 0.5, grow: 1.4, c: 0x4a4048, glow: false }); jolt(near * 0.5); if (d < 2.6 && P.h < b.h + 3) hurt(b.kind === 'lava' ? 24 : 28, b.kind) } if (near > 0) b.kind === 'star' ? sfx.pick() : sfx.boom(near) }
    if (wet) splash(b.d, 26, 1.7); if (b.kind === 'star' ? b.keep < 0.75 : b.keep < (b.kind === 'rock' ? 0.2 : 0.42)) leave(b.d, b.kind === 'star' ? 'starpiece' : 'emberstone', 100)
  }
}
const bolts = []; export function strike(b, quiet) { // a crooked line of light from the clouds
  const B = new Builder(), a = V(0, 0, 0), q = V(); for (let i = 0; i < 9; i++) { q.set((Math.random() - 0.5) * 2.6, (i + 1) * 3.6, (Math.random() - 0.5) * 2.6); const v = q.clone().sub(a), l = v.length(); B.add('cyl', 0xe8f4ff, new THREE.Matrix4().compose(a.clone().addScaledVector(v, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()), V(0.09, l, 0.09)), { glow: true }); a.copy(q) }
  const m = new THREE.Mesh(B.build(), plain); m.layers.set(1); stand(m, b.d, R + b.h, frame(b.d).Z); scene.add(m); bolts.push({ m, t: 0.22 }); burst(b.to, b.d, 18, { pow: 8, s: 0.14, c: 0xbfe4ff, g: 9, l: 0.6 }); if (quiet) return; sfx.thunder(); jolt(clamp(1 - angle(b.d, P.dir) * R / 50) * 0.5)
}

export function updateEvents(dt) {
  const now = net.now(); shake = Math.max(0, shake - dt * 1.1); if (ev.e && now > ev.end) ev.e = null
  wx.force = world.wx || (on('bolts') ? 'storm' : on('doom') ? 'cloudy' : null)
  while (plan.length && plan[0].t - plan[0].fly < now) { const q = plan.shift(); if (!P.room && q.t > now - 1) throwOne(q) }
  falling(dt); for (let i = bolts.length - 1; i >= 0; i--) if ((bolts[i].t -= dt) <= 0) { scene.remove(bolts[i].m); bolts[i].m.geometry.dispose(); bolts.splice(i, 1) }
  const E = region.ember.dir, far = angle(E, P.dir) * R; pulse += dt; if (!P.room && far < 90) { const live = on('erupt'), top = E.clone().multiplyScalar(R + 12.6); if (Math.random() < dt * (live ? 30 : 5)) puff(top.clone().addScaledVector(frame(E).X, (Math.random() - 0.5) * 3).addScaledVector(frame(E).Z, (Math.random() - 0.5) * 3), E.clone().multiplyScalar(live ? 8 : 1.4), E, { l: live ? 4.2 : 2.6, s: live ? 1.6 : 0.07, grow: live ? 4.2 : 0.1, drag: 0.35, c: live ? (Math.random() < 0.3 ? 0x8a3a24 : 0x4a3a40) : 0xff8a3a, glow: !live }); if (live && !blown && now < ev.start + 4) { blown = true; if (far < 90) { for (let i = 0; i < 3; i++) burst(top, E, 70, { pow: 16 + i * 5, s: 0.7 - i * 0.12, c: [0xffe08a, 0xff8a2a, 0xff4a1a][i], g: 10, l: 2.6 }); for (let i = 0; i < 26; i++) puff(top, V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(9).addScaledVector(E, 6), E, { l: 4, s: 2, grow: 5, drag: 0.8, c: 0x4a3a40, glow: false }); jolt(1); sfx.boom(1) } } if (live && Math.random() < dt * 45) burst(top, E, 4, { pow: 17, s: 0.5, c: Math.random() < 0.5 ? 0xff6a1a : 0xffc24a, g: 11, l: 1.7 }); if (live) { jolt(clamp(1 - far / 70) * 0.16); if (pulse > 2.4) { pulse = 0; sfx.boom(clamp(1 - far / 80)) } } }
  if (on('quake')) { jolt(0.55); if (Math.random() < dt * 1.5) sfx.boom(0.5) }
  if (on('frenzy') && Math.random() < dt * 5) { const a = Math.random() * 6.283, m = 5 + Math.random() * 18, d = offset(P.dir, Math.cos(a) * m, Math.sin(a) * m); if (fishable(d)) { splash(d, 8, 1.2); ring(d, 0.4) } }
  const left = ev.e ? Math.max(0, Math.ceil((now < ev.start ? ev.start : ev.end) - now)) : 0, key = ev.e ? `${ev.e}${left}` : ''; if (key !== told) { told = key; ui.chip('event', ev.e ? { k: ev.e, name: EVENTS[ev.e].name, at: ev.e === 'erupt' ? region[ev.at].name : '', small: ev.e === 'race' ? `${FISH.find((x) => x.id === ev.f)?.name}, ${ev.where}` : '', left, soon: now < ev.start } : null) }
}
export const eventSpot = () => (ev.e === 'erupt' ? region.ember.dir : ev.e === 'race' && ev.d ? V(...ev.d) : null)

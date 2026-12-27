// Things people do together: hauling in one huge fish, and expeditions by boat that end with one.
import * as THREE from 'three'
import { Builder, R, T, V, angle, frame, ll, offset } from './geo.js'
import { P, at, flat, save, scene, step } from './core.js'
import { FISH, GIANTS, HAUL, LINE, TRIPS } from './data.js'
import { plain } from './render.js'
import { fishMesh, stand } from './actors.js'
import { dye } from './assets.js'
import { net } from './net.js'
import { ring, splash } from './splash.js'
import { burst, nudge, puff } from './fx.js'
import { spots } from './world.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'

export const giant = { g: null, n: 0 }, trip = { t: null }
const far = (a, b) => angle(a, b) * R, clock = () => net.now(), about = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`)
const body = {}, tilt = new THREE.Quaternion(), ax = V(1, 0, 0); let cur = null, was = 0, told = ''
export const beat = (g = giant.g) => { const s = Math.max(0, clock() - g.start) % HAUL.beat; return { s, run: s >= HAUL.rest, warn: s > HAUL.rest - 0.9 && s < HAUL.rest, fresh: s < 0.8 } } // it rests, then it thrashes
function shapeOf(k) { if (body[k]) return body[k]; const q = GIANTS[k], f = FISH.find((x) => x.id === q.like), m = fishMesh(f), g = new THREE.Group(); m.traverse((o) => { if (o.isMesh) { o.geometry = o.geometry.clone(); dye(o.geometry, q.hue) } }); m.scale.setScalar(q.len / (2.6 * f.shape[0])); g.add(m); g.visible = false; scene.add(g); g.len = q.len; return (body[k] = g) }
export function setGiant(m) { // from the server: a new one, news of how tired it is, or how it ended
  if (m.k) { const was = giant.g?.start; giant.g = { ...m, d: V(...m.d) }; giant.n = m.n || 0; if (was !== m.start && clock() - m.start < 20) { const q = GIANTS[m.k]; ui.line('', `${q.name} has been seen ${m.where}. Throw your line to it from the shore or a boat. The more people pull, the better`, 'news'); if (!m.trip) ui.banner(`${q.name} is here`, `Look ${m.where}. Everybody can pull`, 'good', 5200); sfx.gong?.() } return null }
  const g = giant.g; giant.g = null; if (!g) return null; const q = GIANTS[g.k]; if (!m.won) { ui.line('', `${q.name} swam off. It will be back`, 'news'); return { lost: true } }
  const mine = m.won.some((w) => w.id === net.id), rest = m.won.filter((w) => w.id !== net.id).map((w) => w.n), who = about([...rest, ...(mine ? ['you'] : [])]); ui.line('', `${who[0].toUpperCase() + who.slice(1)} landed ${q.name}`, 'news'); return { mine, k: g.k, who, first: mine && !save.giants?.[g.k], n: m.won.length, trip: g.trip }
}
export const giantNear = (max = LINE) => (giant.g && clock() >= giant.g.start && cur && far(cur, P.dir) < max ? giant.g : null)
export const giantAt = () => cur
let mouth = V(); export const jaw = () => mouth
function swim(dt) {
  const g = giant.g; for (const k in body) if (!g || g.k !== k) body[k].visible = false; if (!g) { cur = null; return }
  const m = shapeOf(g.k), t = clock(), b = beat(g), a = t * 0.24, c = offset(g.d, Math.cos(a) * 4.5, Math.sin(a) * 4.5), f = flat(offset(g.d, Math.cos(a + 0.3) * 4.5, Math.sin(a + 0.3) * 4.5).sub(c), c); cur = c; const near = far(c, P.dir) < 95 && !P.room; m.visible = near && t > g.start - 6; if (!m.visible) return
  const u = b.run && t > g.start ? ((b.s - HAUL.rest) / (HAUL.beat - HAUL.rest)) * 2 : 0, j = Math.floor(u), v = u - j, up = u ? Math.sin(v * Math.PI) : 0, rise = Math.min(1, (t - g.start + 6) / 5), deep = -m.len * 0.115, h = u ? deep + up * m.len * 0.42 : deep - 2.6 * (1 - rise) + Math.sin(t * 1.1) * 0.12
  stand(m, c, R + h, f); if (u) m.quaternion.multiply(tilt.setFromAxisAngle(ax, -Math.cos(v * Math.PI) * 0.75)); m.children[0].rotation.y = Math.sin(t * (u ? 9 : 2.4)) * (u ? 0.12 : 0.06); m.updateMatrixWorld(true); mouth.set(0, 0, m.len * 0.47).applyMatrix4(m.matrixWorld)
  const mark = u ? j + (v > 0.86 ? 0.5 : 0) + 1 : 0; if (mark !== was) { if (mark) { splash(step(c, f, (v > 0.5 ? 1 : -1) * m.len * 0.2), 34, 2.2); splash(c, 26, 1.8); ring(c, 1.2); if (far(c, P.dir) < 45) { sfx.set(0.8); if (v > 0.5) nudge(0.45) } } was = mark }
  if (!u && Math.random() < dt * 5) ring(step(c, f, (Math.random() - 0.5) * m.len), 0.5); if (Math.random() < dt * 9) { const w = step(c, f, -m.len * 0.45); puff(at(w, 0.1), w.clone().multiplyScalar(1.2), w, { l: 0.7, s: 0.1, drag: 1, c: 0xf0fbff, glow: false }) }
}
// your end of the line. Hold while it rests, let go while it thrashes. Returns what to show, or snap when the line went
const pull = { t: 0, sent: 0, snap: 0, heave: 0, on: false }
export function startHaul() { Object.assign(pull, { t: 0.1, sent: 0, heave: 0, on: false }); return giant.g }
export function haul(dt, hold) {
  const g = giant.g; if (!g || !cur) return null; const b = beat(g), k = save.gear.line || 0; if (hold && !pull.on && b.fresh && !b.run) { pull.heave = 1.6; burst(mouth, P.dir, 12, { pow: 2.6, s: 0.07, l: 0.6, c: 0xffe08a }); sfx.set(1.25) } pull.on = hold; pull.heave = Math.max(0, pull.heave - dt)
  const to = hold ? (b.run ? 1.4 : 0.52) : 0; pull.t += Math.sign(to - pull.t) * Math.min(Math.abs(to - pull.t), dt * (hold ? (b.run ? 0.95 / (1 + k * 0.18) : 1.1) : 1.5)); if (hold && !b.run && (pull.sent += dt) >= 0.5) { pull.sent = 0; net.send({ t: 'tug', w: pull.heave > 0 ? 1.8 : 1 }) }
  if (pull.t >= 1) return { snap: true }; if (far(cur, P.dir) > LINE + 8) return { gone: true }
  return { tension: pull.t, run: b.run, side: b.run ? 1 : 0, left: g.hp / g.max, n: giant.n, text: b.run ? (hold ? 'It is thrashing. Let go!' : 'Good. Wait until it tires') : b.warn ? 'It is about to thrash. Get ready to let go' : pull.heave > 0 ? 'What a heave!' : hold ? 'Pull!' : b.fresh ? 'Now! Hold to pull' : 'Hold to pull' }
}
// ---------- expeditions ----------
export const mine = () => !!trip.t?.crew.some((c) => c.id === net.id), stopAt = () => (mine() ? ll(...TRIPS[trip.t.r].stops[trip.t.at]) : null), atStop = () => { const d = stopAt(); return !!d && far(d, P.dir) < 24 }
const NTH = ['first', 'second', 'last']
export function setTrip(m) {
  const old = trip.t, in0 = mine(); if (m.r != null) {
    trip.t = m; const now = mine(); if (!old) ui.line('', `${m.crew[0]?.n || 'Somebody'} is starting an expedition from Little Haven: ${TRIPS[m.r].name}. Join at the jetty there`, 'news'); if (now && !in0) { ui.banner(TRIPS[m.r].name, 'Take a boat and follow the arrow. One steers, the other fishes', 'good', 5200); sfx.gong?.() }
    if (now && old && m.at > old.at) { sfx.win(false); ui.toast(m.at === 2 ? 'Something big is waiting at the last stop' : 'Well done. On to the next stop', 4200) } return null
  } trip.t = null; if (m.done && in0) return { done: true }; if (in0 && m.off) ui.toast('The expedition is over. You can start another at any time', 4200); return null
}
let flag = null, sent = 0
export function buildGiants() {
  const B = new Builder(); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283, x = Math.cos(a) * 5, z = Math.sin(a) * 5; B.add('ball', 0xe4503f, T(x, 0.05, z, 0, 0, 0, 0.42, 0.34, 0.42)).add('ball', 0xfdf6e6, T(x, 0.2, z, 0, 0, 0, 0.34, 0.26, 0.34)).add('cyl', 0x8a5a34, T(x, 1.1, z, 0, 0, 0, 0.04, 1.9, 0.04)).add('cone4', 0xf6c453, T(x + 0.34, 1.75, z, 0, 0, -1.571, 0.24, 0.66, 0.03), { sway: 0.5 }).add('ball', 0xffe08a, T(x, 2.1, z, 0, 0, 0, 0.09), { glow: true }) } flag = new THREE.Mesh(B.build(), plain); flag.visible = false; scene.add(flag)
  spots.push({ d: offset(ll(10, -52), -0.55, 36.4), r: 1.7, id: 'trip', label: () => (mine() ? 'Leave the expedition' : trip.t ? 'Join the expedition' : 'Start an expedition'), short: () => (mine() ? 'Leave' : 'Join') })
}
export const useTrip = () => { if (clock() - sent < 1 && sent) return; sent = clock(); net.send({ t: 'trip', x: mine() ? 'leave' : 'join' }) }
const mmss = (s) => Math.max(0, Math.ceil(s))
export function updateGiants(dt) {
  swim(dt); const s = trip.t && mine() ? stopAt() : null; flag.visible = !!s && !P.room && far(s, P.dir) < 95; if (flag.visible) { stand(flag, s, R + Math.sin(clock() * 1.3) * 0.07, frame(s).Z); if (Math.random() < dt * 5) { const a = Math.random() * 6.283; ring(offset(s, Math.cos(a) * 5, Math.sin(a) * 5), 0.4) } }
  const g = giant.g, t = trip.t, now = clock(), G = g && { k: 'frenzy', name: GIANTS[g.k].name, left: mmss((now < g.start ? g.start : g.end) - now), small: now < g.start ? `Coming ${g.where}` : giant.n ? `${giant.n} pulling, ${Math.round((1 - g.hp / g.max) * 100)}% tired` : `${g.where[0].toUpperCase()}${g.where.slice(1)}` }, Tr = t && mine() && { k: 'frenzy', name: 'Expedition', left: mmss(t.end - now), small: t.at === 2 ? 'Haul in the giant' : `Catch ${Math.max(0, t.need - t.got)} more at the ${NTH[t.at]} stop` }, key = JSON.stringify([G, Tr]); if (key !== told) { told = key; ui.chip('giant', G && (!Tr || g.trip) ? G : null); ui.chip('trip', Tr || null) }
}

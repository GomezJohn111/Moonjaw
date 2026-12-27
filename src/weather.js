// Weather. Every island has its own, worked out from the shared clock, so everybody standing in one place sees the same sky.
import * as THREE from 'three'
import { V, clamp, frame, lerp } from './geo.js'
import { G, P, cam, indoors, scene } from './core.js'
import { U, falling } from './render.js'
import { regionAt, watersAt } from './world.js'
import { DAY, REGIONS, bites, partOf } from './data.js'
import * as audio from './audio.js'

const SPELL = 165 // seconds one kind of weather lasts
export const KINDS = { // cloud, rain, fog, wind
  clear: { name: 'Clear', w: [0.02, 0, 0, 0.1] }, fair: { name: 'A few clouds', w: [0.3, 0, 0, 0.2] }, cloudy: { name: 'Cloudy', w: [0.78, 0, 0.04, 0.32] }, rain: { name: 'Rain', w: [0.92, 0.6, 0.1, 0.38] }, storm: { name: 'Thunderstorm', w: [1, 1, 0.14, 1] }, fog: { name: 'Fog', w: [0.5, 0, 0.8, 0.04] }, snow: { name: 'Snow', w: [0.72, 0.6, 0.16, 0.22] }, blizzard: { name: 'Blizzard', w: [0.95, 1, 0.5, 1] },
}
const ODDS = {
  harbor: { clear: 34, fair: 24, cloudy: 14, rain: 16, storm: 5, fog: 7 }, lake: { clear: 28, fair: 24, cloudy: 14, rain: 14, storm: 4, fog: 16 }, frost: { clear: 26, fair: 16, cloudy: 14, snow: 32, blizzard: 12 },
  tropic: { clear: 44, fair: 24, cloudy: 8, rain: 12, storm: 12 }, fen: { clear: 16, fair: 18, cloudy: 18, rain: 24, storm: 6, fog: 18 }, ember: { clear: 26, fair: 22, cloudy: 28, rain: 8, storm: 16 }, open: { clear: 30, fair: 26, cloudy: 16, rain: 14, storm: 10, fog: 4 }, town: { clear: 42, fair: 28, cloudy: 12, rain: 12, fog: 6 },
}
const IDS = Object.keys(ODDS), hash = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 374761393) ^ Math.imul(b + 77, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function weatherAt(id, now) {
  const i = IDS.indexOf(id), slot = Math.floor(now / SPELL + i * 0.37); if (now < 200) return id === 'frost' ? 'fair' : 'clear' // a first day always opens clear
  const o = ODDS[id]; let k = hash(slot, i) * Object.values(o).reduce((a, b) => a + b, 0); for (const q in o) if ((k -= o[q]) <= 0) return q; return 'clear'
}
// what time it is where d is, and what bites there right now
export const sunAt = (t, o = V()) => { const a = -1.1 + (t % DAY) * (Math.PI * 2 / DAY); return o.set(Math.sin(a) * 0.94, 0.3, Math.cos(a) * 0.94).normalize() }
export const partAt = (d) => partOf(d.dot(U.uSun.value), d.dot(U.uSunV.value) > 0)
export const bitesNow = (f, d) => bites(f, d.dot(U.uSun.value), partAt(d), wx.kind)
// seconds until the next dawn, dusk, storm and snow, for the notice board
export function forecast(d, now) {
  const out = [], s = V(), part = (t) => { sunAt(t, s); return partOf(d.dot(s), sunAt(t + 1).dot(d) > d.dot(s)) }; for (const p of ['dawn', 'dusk']) for (let t = 0; t < DAY; t += 3) if (part(now + t) === p) { out.push({ what: p, in: t }); break }
  for (const [what, l] of [['storm', ['storm']], ['snow', ['snow', 'blizzard']]]) { let best = null; for (const id of [...REGIONS.map((r) => r.id), 'open']) for (let t = 0; t < 5400; t += 5) if (l.includes(weatherAt(id, now + t))) { if (!best || t < best.in) best = { what, at: id, in: t }; break } if (best) out.push(best) } return out
}
export const drops = (k) => { sheet.geometry.instanceCount = Math.round(8000 * k) }
export const wx = { kind: 'clear', snow: 0, force: null }
let sheet; const now4 = new THREE.Vector4(), last = V(), shift = V(); let boom = 0, wait = 8, flick = 0, seen = false
export function buildWeather(N = 8000) {
  const g = new THREE.InstancedBufferGeometry(), s = new Float32Array(N * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = N
  sheet = new THREE.Mesh(g, falling); sheet.frustumCulled = false; sheet.layers.set(1); sheet.renderOrder = 30; sheet.visible = false; scene.add(sheet)
}
export const flash = (k = 0.42, later = 1.2) => { flick = Math.max(flick, k); boom = later } // lightning now, thunder in a moment
export function updateWeather(dt, jump) {
  const dread = G.dread || 0; U.uDread.value = dread
  const at = regionAt(P.dir).id, id = watersAt(P.dir).id === 'open' ? 'open' : at; wx.kind = G.mode === 'title' ? 'clear' : dread > 0.5 ? 'storm' : wx.force || weatherAt(id, G.now)
  const w = KINDS[wx.kind].w, k = jump ? 1 : 1 - Math.exp(-0.28 * dt), W = U.uWx.value, cold = at === 'frost' ? 1 : 0; now4.set(...w); W.lerp(now4, k); if (dread > 0) { W.x = Math.max(W.x, dread); W.y = Math.max(W.y, dread); W.z = Math.max(W.z, dread * 0.16); W.w = Math.max(W.w, dread * 1.3) } wx.snow = W.y < 0.04 || jump ? cold : lerp(wx.snow, cold, 1 - Math.exp(-0.5 * dt))
  // lightning, then thunder a moment later
  U.uFlash.value = 0; if (wx.kind === 'storm' && W.y > 0.7) { if ((wait -= dt) < 0) { wait = (7 + Math.random() * 16) * (1 - dread * 0.55); flick = 0.42; boom = 0.7 + Math.random() * 2 } }
  if (flick > 0) { flick -= dt; U.uFlash.value = clamp(Math.sin(flick * 44) * 0.6 + 0.4) * flick * 1.7 } if (boom > 0 && (boom -= dt) <= 0) audio.sfx.thunder()
  audio.weather(indoors() ? W.y * (1 - wx.snow) : U.uUnder.value ? 0 : W.y * (1 - wx.snow), W.w * (indoors() ? 0.2 : U.uUnder.value ? 0 : 1), U.uUnder.value, indoors(), id)
}
export function placeWeather() { // after the camera has moved: the box of drops follows it, the drops themselves stay put
  const m = falling.uniforms, W = U.uWx.value; sheet.visible = W.y > 0.04 && !indoors() && !U.uUnder.value; const f = frame(cam.position.clone().normalize()); if (!seen) { last.copy(cam.position); seen = true }
  const d = V().copy(cam.position).sub(last); last.copy(cam.position); if (d.length() < 8) shift.add(V(d.dot(f.X), d.dot(f.Y), d.dot(f.Z))); m.uShift.value.copy(shift); m.uE.value.copy(f.X); m.uN.value.copy(f.Z); m.uSnow.value = wx.snow > 0.5 ? 1 : 0; m.uAmt.value = W.y * (wx.snow > 0.5 ? 1 : 0.9)
}

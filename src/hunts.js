// Feeding frenzies and the race for a legend: places where, for a little while, everybody wants to be.
import * as THREE from 'three'
import { Builder, R, T, V, angle, offset, rng } from './geo.js'
import { P, at, scene } from './core.js'
import { FISH, REGIONS } from './data.js'
import { ev, on } from './events.js'
import { fishable, region, regionAt } from './world.js'
import { shores } from './rivals.js'
import { ring, splash } from './splash.js'
import { burst, puff } from './fx.js'
import { net } from './net.js'
import { ui } from './ui.js'
import { plain, swell, U } from './render.js'
import { stand } from './actors.js'
import { MOONPATH, tale } from './story.js'

// a frenzy comes round every four and a half minutes and lasts a minute and a half. Playing with others it can be anywhere and everybody is told; playing solo it is always near you.
const EVERY = 270, FIRST = 110, LEN = 95, WIDE = 11
export const boil = { d: null, at: '', end: 0 }; let slot = null, told = ''
const live = () => !!boil.d && net.now() < boil.end
export const boiling = (d) => live() && angle(d, boil.d) * R < WIDE
export const boilAt = () => (live() ? boil.d : null)
function begin(k) {
  boil.d = null; const r = rng(k * 7717 + 31), id = net.online ? REGIONS[Math.floor(r() * REGIONS.length)].id : regionAt(P.dir).id, l = shores(id, 8); if (!l.length) return; const q = l[Math.floor(r() * l.length)]
  const out = q.to.clone().sub(q.s).normalize(); let d = q.to; for (const m of [5, 3.5, 2]) { const p = q.to.clone().multiplyScalar(R).addScaledVector(out, m).normalize(); if (fishable(p)) { d = p; break } } // close enough to reach from the shore
  Object.assign(boil, { d, at: id, end: FIRST + k * EVERY + LEN }); const where = region[id].name; ui.line('', `Feeding frenzy at ${where}! Rare fish are biting there, for a minute and a half`, 'news'); if (angle(d, P.dir) * R < 90) ui.toast(net.online ? `A feeding frenzy at ${where}! Follow the splashes` : 'A feeding frenzy, close by! Follow the splashes', 4200)
}
// the race: one legendary fish, for everybody to go after. The first to land it wins
export const racing = (d) => on('race') && ev.d && angle(d, V(...ev.d)) * R < 32
export const raceFish = () => FISH.find((f) => f.id === ev.f)
// the last chapter: a ring of lanterns afloat where Old Moonjaw comes back to
let marks = null
function lanterns() {
  const on = tale.finale() && !P.room && angle(MOONPATH, P.dir) * R < 110; if (!on) { if (marks) marks.forEach((m) => (m.visible = false)); return }
  marks ??= (() => { const g = new Builder().add('cyl', 0xcf4a38, T(0, 0.1, 0, 0, 0, 0, 0.3, 0.26, 0.3)).add('cyl', 0xf4e6cc, T(0, 0.26, 0, 0, 0, 0, 0.22, 0.1, 0.22)).add('cyl', 0x4a4650, T(0, 0.6, 0, 0, 0, 0, 0.03, 0.7, 0.03)).add('ball', 0xcfe0ff, T(0, 1.05, 0, 0, 0, 0, 0.17), { glow: true }).build(); return [0, 1, 2, 3, 4, 5, 6].map((i) => { const m = new THREE.Mesh(g, plain); m.dirTo = offset(MOONPATH, Math.cos(i * 0.898) * 8, Math.sin(i * 0.898) * 8); scene.add(m); return m }) })()
  const t = U.uTime.value; marks.forEach((m, i) => { m.visible = true; stand(m, m.dirTo, R + swell(m.dirTo, 6) + Math.sin(t * 1.3 + i) * 0.04, V(1, 0, 0)) }); if (MOONPATH.dot(U.uSun.value) < 0 && Math.random() < 0.03) { const a = Math.random() * 6.283, d = offset(MOONPATH, Math.cos(a) * 4, Math.sin(a) * 4); ring(d, 0.9); puff(at(d, 0.2), d.clone().multiplyScalar(1.4), d, { l: 2, s: 0.12, c: 0xcfe0ff }) }
}
export function updateHunts(dt, quiet) {
  lanterns()
  const now = net.now(), k = Math.floor((now - FIRST) / EVERY); if (k !== slot) { slot = k; if (k >= 0 && !quiet && now < FIRST + k * EVERY + LEN - 20) begin(k); else boil.d = null }
  if (boil.d && now >= boil.end) boil.d = null
  if (boil.d && !P.room && angle(boil.d, P.dir) * R < 80) { for (let i = 0; i < 2; i++) if (Math.random() < dt * 5) { const a = Math.random() * 6.283, d = offset(boil.d, Math.cos(a) * Math.random() * 6, Math.sin(a) * Math.random() * 6); if (fishable(d)) { splash(d, 9, 1.1); ring(d, 0.5) } } if (Math.random() < dt * 9) { const a = Math.random() * 6.283, d = offset(boil.d, Math.cos(a) * 7, Math.sin(a) * 7); puff(at(d, 0.2), d.clone().multiplyScalar(1.4), d, { l: 1.1, s: 0.08, c: 0xffe9a0 }) } }
  if (on('race') && ev.d && !P.room) { const c = V(...ev.d); if (angle(c, P.dir) * R < 110) { if (Math.random() < dt * 1.6) { const a = Math.random() * 6.283, d = offset(c, Math.cos(a) * 5, Math.sin(a) * 5); splash(d, 30, 2); ring(d, 1.1) } if (Math.random() < dt * 22) { const a = Math.random() * 6.283; const d = offset(c, Math.cos(a) * 8, Math.sin(a) * 8); puff(at(d, 0.2), d.clone().multiplyScalar(2.2), d, { l: 1.6, s: 0.13, c: 0xffc93a }) } if (Math.random() < dt * 0.4) burst(at(c, 0.5), c, 20, { pow: 5, s: 0.12, c: 0xffd27a, g: 6 }) } }
  const left = live() ? Math.ceil(boil.end - now) : 0, key = left ? `${boil.at}${left}` : ''; if (key !== told) { told = key; ui.chip('boil', left ? { k: 'frenzy', name: 'Feeding frenzy', left, small: `At ${region[boil.at].name}. Rare fish bite there now` } : null) }
}

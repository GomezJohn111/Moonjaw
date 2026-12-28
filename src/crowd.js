// Everyone else who is here: their bodies, names, words and wounds.
import { R, V, angle, clamp, lerp } from './geo.js'
import { P, cam, flat, scene, step } from './core.js'
import { animate, holdUp, mouth, player, react, soak, stand } from './actors.js'
import { tread, under } from './prints.js'
import { U, swell } from './render.js'
import { floater, hang, ribbon } from './line.js'
import { FISH, POWERS } from './data.js'
import { puff } from './fx.js'
import { ico } from './icons.js'
import { tidy } from './look.js'
import { height, platformAt } from './world.js'
import { ring, splash } from './splash.js'
import { boats, grips, seatOf } from './boats.js'

export const crowd = new Map(), muted = new Set()
const box = () => document.getElementById('tags')
const wearing = (q) => { const a = q.a; if (!a) return; const l = q.look; a.wear(l).then(() => { if (q.look !== l) wearing(q) }).catch(() => setTimeout(() => { if (crowd.get(q.id) === q && q.a) wearing(q) }, 1500)) } // clothes that would not load are tried again; the old ones stay on meanwhile
export function arrive({ id, n, l, p, hp, v, z, w, dev, o, u }) {
  if (crowd.has(id)) leave(id)
  const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = `<p hidden></p><span class="spk" hidden>${ico.speak}</span><b></b><i hidden><u></u></i>`; box().append(el)
  const q = { id, u, name: n, look: tidy(l), hp: hp ?? 100, voice: !!v, el, dir: null, face: V(0, 1, 0), h: 0, mid: V(), s: null, mode: 'idle', a: null, solid: false, saidT: 0, step: 0, form: z || '', power: w || null, dev: !!dev, open: !!o, talks: false, frozen: 0 }; el.classList.toggle('dev', q.dev); el.querySelector('b').textContent = n; crowd.set(id, q)
  if (p) heard([id, ...p]); const first = q.look, dressed = (a) => { if (crowd.get(id) !== q) return; q.a = a; a.root.visible = false; scene.add(a.root); a.form(q.form); if (q.look !== first) wearing(q) }
  player(first).then(dressed).catch((e) => { console.warn('Could not dress a player, trying plain clothes', e); return player(tidy({})).then((a) => { dressed(a); wearing(q) }) }).catch((e) => console.error('Could not draw a player', e)); return q
}
export function leave(id) { const q = crowd.get(id); if (!q) return; crowd.delete(id); q.el.remove(); if (q.a) { scene.remove(q.a.root); q.a.dressed?.dispose() } putAway(q) }
function putAway(q) { for (const m of [q.bob, q.line]) if (m) scene.remove(m); q.line?.geometry.dispose(); q.bob = q.line = null; q.up?.drop(); q.up = null }
export function empty() { for (const id of [...crowd.keys()]) leave(id) }
export function restyle(id, l, n) { const q = crowd.get(id); if (!q) return; q.look = tidy(l); q.name = n; q.el.querySelector('b').textContent = n; wearing(q) }
export function reshape(id, z) { const q = crowd.get(id); if (q) { q.form = z; q.a?.form(z) } }
export function heard([id, d, f, h, m, k, i, b, r, s, a, o, w, talk]) { const q = crowd.get(id); if (!q) return; const dir = V(...d); if (!q.dir || angle(q.dir, dir) * R > 9 || q.room !== r) { q.dir = dir.clone(); q.face = V(...f); q.h = h } q.to = { dir, face: V(...f), h }; Object.assign(q, { mode: m, k, item: i, boat: b, room: r, spd: s, air: !!a, talks: !!talk, float: o || null }); const key = w ? w.join() : ''; if (key !== (q.upKey || '')) { q.upKey = key; q.up?.drop(); q.up = null; const f = w && FISH.find((x) => x.id === w[0]); if (f && q.a?.dressed) q.up = holdUp(q.a, f, w[1], w[2]) } }
export function says(id, text) { const q = crowd.get(id); if (!q) return; const p = q.el.querySelector('p'); p.textContent = text; p.hidden = false; q.saidT = 5 + text.length * 0.05; q.lips = 0.5 + Math.min(4.5, text.length * 0.055) }
export function struck(q, by, k = 1) { if (q.a?.dressed) react(q.a, 'hit', k, by, q.face, q.dir) }

const top = V(), tip = V(), end = V()
function fishing(q, dt, t) { // their float and their line
  const o = q.float; if (!o || !q.a.tip) { if (q.bob) q.bob.visible = q.line.visible = false; return } if (!q.bob) { q.bob = floater(); q.line = ribbon(); q.bob.position.set(o[0], o[1], o[2]).normalize().multiplyScalar(R + o[3]) }
  const d = end.set(o[0], o[1], o[2]).normalize().clone(), was = q.bob.position.clone(); end.copy(d).multiplyScalar(R + o[3] + (o[3] < 1 && !q.room ? swell(d, -height(d)) : 0) + (q.mode === 'reel' ? 0 : Math.sin(t * 2.4 + q.id) * 0.03)); if (!q.bob.visible || was.distanceTo(end) > 7) q.a.tip.getWorldPosition(was); stand(q.bob, d, R, q.face); q.bob.position.copy(was).lerp(end, 1 - Math.exp(-13 * dt)); q.bob.visible = q.line.visible = true
  q.a.root.updateWorldMatrix(true, true); hang(q.line, q.a.tip.getWorldPosition(tip), end.copy(q.bob.position).addScaledVector(q.dir, 0.24), q.dir, q.mode === 'reel' ? 0.2 : 0.75); if (q.mode === 'reel' && Math.random() < dt * 5) splash(d, 3, 0.7)
}
export function updateCrowd(dt, t) {
  for (const q of crowd.values()) {
    q.solid = false; if (!q.dir || !q.a?.dressed) { q.el.hidden = true; continue }
    const k = 1 - Math.exp(-11 * dt); if (q.to) { q.dir.lerp(q.to.dir, k).normalize(); q.face.lerp(q.to.face, k); flat(q.face, q.dir); q.h = lerp(q.h, q.to.h, k) }
    let { dir, h, face } = q; const boat = boats[q.boat]; if (boat) { const s = seatOf(boat, boat.seats[1] === q.id ? 1 : 0); dir = s.dir; h = s.h; if (q.mode === 'sit' || q.mode === 'row') face = s.face; q.dir.copy(dir) }
    const d = angle(dir, P.dir) * R, open = (r) => (r === 'lamp' ? '' : r || ''), here = open(q.room) === open(P.room?.id) && d < 80; q.a.root.visible = here; if (!here && q.bob) q.bob.visible = q.line.visible = false; q.mid.copy(dir).multiplyScalar(R + h + 0.85); q.solid = here && !q.room && !['down', 'drown', 'rise'].includes(q.mode) && q.hp > 0
    q.el.hidden = !here || d > 32; if (q.saidT > 0 && (q.saidT -= dt) <= 0) q.el.querySelector('p').hidden = true; if (!here) continue
    stand(q.a.root, dir, R + h + (h < -0.45 && h > -1.3 && !boat && !q.room ? swell(dir, -height(dir)) : 0), face); q.a.take(q.item || 'rod'); fishing(q, dt, t); if (q.power && Math.random() < dt * 9) puff(q.mid.clone().addScaledVector(dir, (Math.random() - 0.5) * 1.1).addScaledVector(face, (Math.random() - 0.5) * 0.9), dir.clone().multiplyScalar(0.6), dir, { l: 0.7, s: 0.09, c: POWERS[q.power]?.col }); animate(q.a, q.frozen > t ? 0 : dt, { speed: q.spd || 0, air: q.air, pose: q.mode, t: t + q.id, k: q.mode === 'row' ? 1 : q.k || 0, swim: h < -0.45 && !boat ? 1 : 0, ...(boat && q.mode === 'row' && { grip: grips(boat), beat: boat.beat }) }); q.lips = Math.max(0, (q.lips || 0) - dt); mouth(q.a, dt, q.talks || q.lips > 0, t + q.id * 1.7)
    const damp = soak(q.a, dt, { swim: h < -0.95 && !boat, wade: h < -0.3 && !boat, rain: q.room ? 0 : U.uWx.value.y }), foot = q.a.plant; if (foot && !boat && !q.air) tread(dir, face, foot, { h, on: under(dir, h, platformAt(dir) && { wood: true }, q.room), speed: q.spd, vol: clamp(1 - d / 15) * 0.6, damp, room: !!q.room })
    if (h < -0.06 && h > -1.7 && !boat && q.spd > 0.5) { q.step += q.spd * dt; if (q.step > 1.3) { q.step = 0; ring(dir, 0.3) } } void height
    if (!q.el.hidden) { top.copy(dir).multiplyScalar(R + h + (q.form === 'giant' ? 6.4 : q.form === 'tiny' ? 1 : q.up ? 3.05 : q.mode === 'down' ? 0.8 : q.mode === 'sit' || q.mode === 'row' ? 1.75 : 2.15)).project(cam); if (top.z > 1) q.el.hidden = true; else { q.el.style.transform = `translate(${(top.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - top.y * 0.5) * innerHeight}px) translate(-50%,-100%)`; q.el.style.opacity = clamp(1.6 - d / 24, 0.25, 1); const i = q.el.querySelector('i'); i.hidden = q.hp >= 100; if (q.hp < 100) i.firstElementChild.style.width = `${q.hp}%`; q.el.classList.toggle('voice', q.voice); const sp = q.el.querySelector('.spk'); if (sp.hidden === q.talks) sp.hidden = !q.talks } }
  }
}
export { step }

// Everyone else who is here: their bodies, names, words and wounds.
import { R, V, angle, clamp, lerp } from './geo.js'
import { P, cam, flat, scene, step } from './core.js'
import { animate, player, stand } from './actors.js'
import { tidy } from './look.js'
import { height } from './world.js'
import { ring } from './splash.js'
import { boats, grips, seatOf } from './boats.js'

export const crowd = new Map(), muted = new Set()
const box = () => document.getElementById('tags')
export function arrive({ id, n, l, p, hp, v }) {
  if (crowd.has(id)) leave(id)
  const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = '<p hidden></p><b></b><i hidden><u></u></i>'; box().append(el)
  const q = { id, name: n, look: tidy(l), hp: hp ?? 100, voice: !!v, el, dir: null, face: V(0, 1, 0), h: 0, mid: V(), s: null, mode: 'idle', a: null, solid: false, saidT: 0, step: 0 }; el.querySelector('b').textContent = n; crowd.set(id, q)
  if (p) heard([id, ...p]); player(q.look).then((a) => { if (crowd.get(id) !== q) return; q.a = a; a.root.visible = false; scene.add(a.root) }).catch((e) => console.error('Could not dress a player', e)); return q
}
export function leave(id) { const q = crowd.get(id); if (!q) return; crowd.delete(id); q.el.remove(); if (q.a) { scene.remove(q.a.root); q.a.dressed?.dispose() } }
export function empty() { for (const id of [...crowd.keys()]) leave(id) }
export function restyle(id, l, n) { const q = crowd.get(id); if (!q) return; q.look = tidy(l); q.name = n; q.el.querySelector('b').textContent = n; q.a?.wear(q.look) }
export function heard([id, d, f, h, m, k, i, b, r, s, a]) { const q = crowd.get(id); if (!q) return; const dir = V(...d); if (!q.dir || angle(q.dir, dir) * R > 9 || q.room !== r) { q.dir = dir.clone(); q.face = V(...f); q.h = h } q.to = { dir, face: V(...f), h }; Object.assign(q, { mode: m, k, item: i, boat: b, room: r, spd: s, air: !!a }) }
export function says(id, text) { const q = crowd.get(id); if (!q) return; const p = q.el.querySelector('p'); p.textContent = text; p.hidden = false; q.saidT = 5 + text.length * 0.05 }

const top = V()
export function updateCrowd(dt, t) {
  for (const q of crowd.values()) {
    q.solid = false; if (!q.dir || !q.a?.dressed) { q.el.hidden = true; continue }
    const k = 1 - Math.exp(-11 * dt); if (q.to) { q.dir.lerp(q.to.dir, k).normalize(); q.face.lerp(q.to.face, k); flat(q.face, q.dir); q.h = lerp(q.h, q.to.h, k) }
    let { dir, h, face } = q; const boat = boats[q.boat]; if (boat) { const s = seatOf(boat, boat.seats[1] === q.id ? 1 : 0); dir = s.dir; h = s.h; if (q.mode === 'sit' || q.mode === 'row') face = s.face; q.dir.copy(dir) }
    const d = angle(dir, P.dir) * R, here = (q.room || '') === (P.room?.id || '') && d < 80; q.a.root.visible = here; q.mid.copy(dir).multiplyScalar(R + h + 0.85); q.solid = here && !q.room && !['down', 'drown', 'rise'].includes(q.mode) && q.hp > 0
    q.el.hidden = !here || d > 32; if (q.saidT > 0 && (q.saidT -= dt) <= 0) q.el.querySelector('p').hidden = true; if (!here) continue
    stand(q.a.root, dir, R + h, face); q.a.take(q.item || 'rod'); animate(q.a, dt, { speed: q.spd || 0, air: q.air, pose: q.mode, t: t + q.id, k: q.mode === 'row' ? 1 : q.k || 0, swim: h < -0.45 && !boat ? 1 : 0, ...(boat && q.mode === 'row' && { grip: grips(boat), beat: boat.beat }) })
    if (h < -0.06 && h > -1.7 && !boat && q.spd > 0.5) { q.step += q.spd * dt; if (q.step > 1.3) { q.step = 0; ring(dir, 0.3) } } void height
    if (!q.el.hidden) { top.copy(dir).multiplyScalar(R + h + (q.mode === 'down' ? 0.8 : q.mode === 'sit' || q.mode === 'row' ? 1.75 : 2.15)).project(cam); if (top.z > 1) q.el.hidden = true; else { q.el.style.transform = `translate(${(top.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - top.y * 0.5) * innerHeight}px) translate(-50%,-100%)`; q.el.style.opacity = clamp(1.6 - d / 24, 0.25, 1); const i = q.el.querySelector('i'); i.hidden = q.hp >= 100; if (q.hp < 100) i.firstElementChild.style.width = `${q.hp}%`; q.el.classList.toggle('voice', q.voice) } }
  }
}
export { step }

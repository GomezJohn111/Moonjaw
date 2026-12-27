// The people who turn up for a fishing contest. The shared world says who they are and what they catch, so everybody sees the same ones.
import { R, V, angle, offset } from './geo.js'
import { G } from './core.js'
import { FISH } from './data.js'
import { arrive, crowd, heard, leave } from './crowd.js'
import { blocked, fishable, ground, height, level, region } from './world.js'
import { ui } from './ui.js'

const LOOKS = [
  { gender: 'boy', outfit: 5, skin: 2, hair: 11, hairCol: 4, coat: 5, hat: 4, hatCol: 3 }, { gender: 'girl', outfit: 1, skin: 4, hair: 10, hairCol: 0, coat: 8, trim: 1, hat: 15 }, { gender: 'boy', outfit: 3, skin: 0, hair: 0, hairCol: 5, face: 3, hat: 1, hatCol: 1, glasses: 1 }, { gender: 'girl', outfit: 2, skin: 1, hair: 7, hairCol: 6, coat: 3, extra: 3, extraCol: 4 },
  { gender: 'boy', outfit: 1, skin: 5, hair: 8, hairCol: 0, coat: 6, trim: 3, hat: 2, hatCol: 5 }, { gender: 'girl', outfit: 0, skin: 3, hair: 5, hairCol: 2, coat: 9, boots: 5 }, { gender: 'boy', outfit: 4, skin: 1, hair: 1, hairCol: 7, coat: 5, trim: 5 }, { gender: 'girl', outfit: 3, skin: 0, hair: 13, hairCol: 8, coat: 2, hat: 5, hatCol: 0 },
]
let place = ''; const here = new Map() // id: { spot, to, face, h, t, fish }
// places on the shore with fishable water in front, close to the middle, a few steps apart
export function shores(at, n) {
  const c = region[at].dir, all = []; for (let i = 0; i < 60; i++) { const a = i * 0.10472, p = (m) => offset(c, Math.cos(a) * m, Math.sin(a) * m); for (let m = 5; m < 60; m += 0.8) if (fishable(p(m))) { const s = p(m - 1.5), g = ground(s), to = p(m + 2.6); if (g.h > 0.12 && g.h < 2 && height(to) < -0.6 && fishable(to) && !blocked(s, V(0, 0, 0), 0.5)) all.push({ m, s, to, h: g.h }); break } }
  const out = []; all.sort((a, b) => a.m - b.m); for (const gap of [3.4, 2.4, 1.7]) for (const q of all) if (out.length < n && q.m < all[0].m + 16 && out.every((o) => angle(o.s, q.s) * R > gap)) out.push(q); return out
}
const pose = (q, mode, w = 0) => heard([q.id, q.s.toArray(), q.face.toArray(), q.h, mode, mode === 'reel' ? 0.5 : 0, 'rod', -1, '', 0, 0, mode === 'show' || mode === 'wave' ? 0 : [...q.to.toArray(), level(q.to) + 0.04], w, 0])
export function rivals(F) { // F: the contest as the shared world tells it, or null
  const l = F?.who || [], moved = !!F && F.at !== place; if (F) place = F.at; for (const id of [...here.keys()]) if (moved || !l.some((q) => q.id === id)) { here.delete(id); leave(id) }
  const fresh = l.filter((q) => !here.has(q.id) || !crowd.has(q.id)); if (!fresh.length) return; const spots = shores(F.at, l.length)
  for (const q of fresh) { const i = l.indexOf(q), o = spots[i % spots.length]; if (!o) continue; const e = { ...o, id: q.id, name: q.n, face: o.to.clone().sub(o.s).normalize(), t: 0, step: '' }; here.set(q.id, e); arrive({ id: q.id, n: q.n, l: LOOKS[q.k % LOOKS.length], hp: 100 }); pose(e, 'wait') }
  if (F.s === 'soon') ui.line('', `${l.map((q) => q.n).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${l.length > 1 ? 'have' : 'has'} joined the contest`, 'news')
}
export function hooked(m) { const q = here.get(m.id); if (q) { q.step = 'reel'; q.t = 0; q.got = m; pose(q, 'reel') } }
export function cheer() { for (const q of here.values()) { q.step = 'wave'; q.t = 0; pose(q, 'wave') } }
export function updateRivals(dt) {
  for (const q of here.values()) {
    if (!q.step) continue; q.t += dt
    if (q.step === 'reel' && q.t > 3) { const f = FISH.find((x) => x.id === q.got.f); q.step = 'show'; q.t = 0; pose(q, 'show', [f.id, q.got.cm, '']); ui.line(q.name, `caught ${f.name}, ${q.got.cm} cm`, 'news') }
    else if (q.step === 'show' && q.t > 3.6) { q.step = ''; pose(q, 'wait') }
  } void G
}

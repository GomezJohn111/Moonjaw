// Change your looks while standing in the world: labels hang beside each part of your body, and every choice shows on you at once.
import { COLOURS, FACES, GENDERS, HAIRS, HATS, OUTFITS, locked } from './look.js'
import { PAINTS } from './data.js'
import { G, P, at, cam, me, persist, save } from './core.js'
import { V, clamp } from './geo.js'
import { net } from './net.js'
import { sfx } from './audio.js'

const names = (l) => l.map((o) => o.name), wide = () => innerWidth > 760
const PARTS = [
  { id: 'hat', name: 'Hat', y: 1.98, side: -1, rows: [['hat', names(HATS)], ['hatCol', 'hat']] },
  { id: 'hair', name: 'Hair', y: 1.8, side: 1, rows: [['hair', names(HAIRS)], ['hairCol', 'hair']] },
  { id: 'face', name: 'Face', y: 1.42, side: -1, rows: [['face', names(FACES)], ['glasses', ['No glasses', 'Glasses']]] },
  { id: 'coat', name: 'Clothes', y: 0.95, side: 1, rows: [['outfit', names(OUTFITS)], ['coat', 'coat', 'Main'], ['trim', 'trim', 'Edges']] },
  { id: 'body', name: 'Body', y: 0.78, side: -1, rows: [['gender', names(GENDERS)], ['skin', 'skin']] },
  { id: 'boots', name: 'Boots', y: 0.12, side: 1, rows: [['boots', 'boots']] },
  { id: 'boat', name: 'Boat', y: 0.3, side: -1, rows: [['boat', names(PAINTS)]] },
]
let el, opts, active = 'coat', done, sendT
const hex = (h) => '#' + h.toString(16).padStart(6, '0')
export const styling = () => !!el
export function openStyle(close) {
  done = close; el = document.createElement('div'); el.id = 'style'
  el.innerHTML = `<div class="top"><label>Your name<input maxlength="16" autocomplete="off" spellcheck="false"></label><button class="btn" id="styled">Done</button></div>${PARTS.map((p) => `<button class="part ${p.side < 0 ? 'l' : 'r'}" data-p="${p.id}">${p.name}</button>`).join('')}<div class="opts" role="group"></div>`
  document.getElementById('ui').append(el); opts = el.querySelector('.opts'); const inp = el.querySelector('input'); inp.value = save.name
  inp.onchange = () => { save.name = inp.value.replace(/\s+/g, ' ').trim() || save.name; inp.value = save.name; send() }; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') inp.blur() }
  el.querySelector('#styled').onclick = closeStyle; el.querySelectorAll('.part').forEach((b) => (b.onclick = () => { sfx.ui(); pick(b.dataset.p) })); pick(active)
}
export function closeStyle() { if (!el) return; el.querySelector('input').blur(); el.remove(); el = null; sfx.ui(); send(true); done?.() }
const send = (now) => { persist(); clearTimeout(sendT); sendT = setTimeout(() => net.send({ t: 'look', look: save.look, name: save.name }), now ? 0 : 350) }
function change(k, v) {
  const l = save.look; if (k === 'gender') l.gender = GENDERS[v].id; else l[k] = v
  if (k === 'outfit') l.coat = l.trim = l.boots = -1 // new clothes start in their own colours
  sfx.ui(); send(); draw(); return me.a.wear(l).catch(() => {})
}
export function pick(id) { active = id; el.querySelectorAll('.part').forEach((b) => b.classList.toggle('on', b.dataset.p === id)); draw() }
export function tapBody(y) { let b = null; for (const p of PARTS) if (p.id !== 'boat') if (!b || Math.abs(p.y - y) < Math.abs(b.y - y)) b = p; pick(y > 1.55 && y < 1.9 ? 'hair' : b.id) } // y: how far up your body the tap landed
function draw() {
  const p = PARTS.find((q) => q.id === active), l = save.look, hood = OUTFITS[l.outfit].hood
  if (hood && (active === 'hat' || active === 'hair')) { opts.innerHTML = `<p>${active === 'hat' ? 'The hood is up, so there is no room for a hat.' : 'The hood is up, so only your fringe shows.'}</p>` + (active === 'hair' ? row(['hairCol', 'hair'], l) : '') + '<button class="btn small" id="unhood">Take the hood down</button>'; opts.querySelector('#unhood').onclick = () => change('outfit', 1) }
  else opts.innerHTML = p.rows.map((r) => row(r, l)).join('') + (active === 'boat' ? '<p class="hint">Your colour goes on any boat while you steer it.</p>' : '') + earn(p.rows[0])
  opts.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; if (b.dataset.v != null) return change(k, +b.dataset.v); const n = p.rows.find((r) => r[0] === k)[1].length; let v = (cur(k, l) + +b.dataset.d + n) % n; while (locked(k, v, save)) v = (v + +b.dataset.d + n) % n; change(k, v) }))
}
const earn = ([k, list]) => { const n = Array.isArray(list) ? list.filter((_, i) => locked(k, i, save)).length : 0; return n ? `<p class="hint">${n} more to earn. Press J and pick Collections to see how.</p>` : '' }
const cur = (k, l) => (k === 'gender' ? GENDERS.findIndex((g) => g.id === l.gender) : l[k])
function row([k, list, label], l) {
  if (Array.isArray(list)) return `<div class="pick"><button data-k="${k}" data-d="-1" aria-label="Previous">‹</button><b aria-live="polite">${list[cur(k, l)]}</b><button data-k="${k}" data-d="1" aria-label="Next">›</button></div>`
  const o = OUTFITS[l.outfit], own = { coat: o.coat, trim: o.extra ?? o.trim, boots: o.boots }[k], cols = COLOURS[list], sw = (h, v, t) => `<button class="sw${l[k] === v ? ' on' : ''}" style="--c:${hex(h)}" data-k="${k}" data-v="${v}" aria-label="${t}"></button>`
  if (k === 'hatCol' && !l.hat) return ''
  return `<div class="cols">${label ? `<small>${k === 'trim' && o.extraName ? o.extraName : label}</small>` : ''}<div>${own != null ? sw(own, -1, 'As it came') : ''}${cols.map((h, i) => sw(h, i, `Colour ${i + 1}`)).join('')}</div></div>`
}
const p3 = V()
export function placeStyle() { // keep the labels beside the body as it turns
  if (!el) return; const right = V().setFromMatrixColumn(cam.matrixWorld, 0), eye = at(P.dir, P.h), w = wide(), prev = {}
  for (const b of el.querySelectorAll('.part')) {
    const p = PARTS.find((q) => q.id === b.dataset.p); p3.copy(eye).addScaledVector(P.dir, p.y).addScaledVector(right, p.side * (w ? 0.62 : 0.5)).project(cam); const half = b.offsetWidth / 2 + 8
    let x = clamp((p3.x * 0.5 + 0.5) * innerWidth + p.side * half * 0.9, half, innerWidth - half), y = (0.5 - p3.y * 0.5) * innerHeight; if (prev[p.side] != null) y = Math.max(y, prev[p.side] + 48); prev[p.side] = y
    b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
    if (p.id === active) { if (w) { const ow = opts.offsetWidth, oh = opts.offsetHeight; opts.style.transform = `translate(${clamp(p.side < 0 ? x - half - ow - 6 : x + half + 6, 12, innerWidth - ow - 12)}px,${clamp(y - oh / 2, 84, innerHeight - oh - 16)}px)` } else opts.style.transform = '' }
  }
  void G
}

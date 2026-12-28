// Change your looks while standing in the world: labels hang beside each part of your body, and every choice shows on you at once.
import { COLOURS, GENDERS, HATS, LISTS, OUTFITS, READY, WEARS, locked, tidy } from './look.js'
import { G, P, at, cam, me, persist, save } from './core.js'
import { V, clamp } from './geo.js'
import { net } from './net.js'
import { sfx } from './audio.js'
import { posing, rude } from './words.js'

// y: how high on your body the label hangs, side: left or right of you; lists: things to pick from, cols: colours. Keep each side in order from top to bottom
const upright = () => innerWidth <= 760 && innerHeight > innerWidth, short = () => !upright() && (innerHeight <= 520 || innerWidth <= 960) // short: a phone on its side or a small window, where the choices stay on the right and you stand to the left of them
export const styleRoom = () => (short() ? 272 / innerWidth : 0) // how much of the screen the choices take, so the camera can move you out from behind them
const PARTS = [
  { id: 'hat', name: 'Hat', y: 1.98, side: -1, lists: ['hat'], cols: [['hatCol', 'hat']] },
  { id: 'hair', name: 'Hair', y: 1.8, side: 1, lists: ['hair'], cols: [['hairCol', 'hair']] },
  { id: 'face', name: 'Face', y: 1.42, side: -1, lists: ['face', 'glasses'], cols: [['hairCol', 'hair', 'Beard and hair']] },
  { id: 'coat', name: 'Clothes', y: 1.05, side: 1, lists: ['outfit'], cols: [['coat', 'coat', 'Main'], ['trim', 'trim', 'Edges']] },
  { id: 'body', name: 'Body', y: 0.86, side: -1, lists: ['gender'], cols: [['skin', 'skin']] },
  { id: 'extra', name: 'Extra', y: 0.74, side: 1, lists: ['extra'], cols: [['extraCol', 'coat']] },
  { id: 'rod', name: 'Rod', y: 0.42, side: 1, lists: ['rod'], cols: [] },
  { id: 'ready', name: 'Characters', y: 0.3, side: -1, lists: [], cols: [] },
  { id: 'boots', name: 'Boots', y: 0.1, side: 1, lists: [], cols: [['boots', 'boots']] },
]
let el, opts, active = 'coat', done, sendT, before, note = ''
const hex = (h) => '#' + h.toString(16).padStart(6, '0'), BARE = 1 // the clothes you change into when a hood is in the way
export const styling = () => !!el
export function openStyle(close) {
  done = close; before = JSON.stringify(save.look); note = ''; el = document.createElement('div'); el.id = 'style'
  el.innerHTML = `<div class="top"><label>Your name<input maxlength="16" autocomplete="off" spellcheck="false"></label><button class="btn plain" id="rnd">Surprise me</button><button class="btn" id="styled">Done</button></div>${PARTS.map((p) => `<button class="part ${p.side < 0 ? 'l' : 'r'}" data-p="${p.id}">${p.name}</button>`).join('')}<div class="opts" role="group" aria-label="Choices"></div>`
  document.getElementById('ui').append(el); opts = el.querySelector('.opts'); const inp = el.querySelector('input'); inp.value = save.name
  inp.onchange = () => { const n = inp.value.replace(/\s+/g, ' ').trim(); if (rude(n) || posing(n)) ui.toast('Please pick another name', 3200); else save.name = n || save.name; inp.value = save.name; send() }; inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') inp.blur() }
  el.querySelector('#styled').onclick = closeStyle; el.querySelector('#rnd').onclick = random; el.querySelectorAll('.part').forEach((b) => (b.onclick = () => { sfx.ui(); pick(b.dataset.p) })); pick(active)
}
export function closeStyle() { if (!el) return; el.querySelector('input').blur(); el.remove(); el = null; sfx.ui(); send(true); done?.() }
const send = (now) => { persist(); clearTimeout(sendT); sendT = setTimeout(() => net.send({ t: 'look', look: save.look, name: save.name }), now ? 0 : 350) }
let wearing = 0
function wear() { // put on what save.look says. If the clothes do not arrive, try again and say so
  const n = ++wearing; el?.classList.add('busy'); const go = (left) => me.a.wear(save.look).then(() => { if (n === wearing) el?.classList.remove('busy') }).catch(() => { if (n !== wearing) return; if (left) return setTimeout(() => n === wearing && go(left - 1), 900); el?.classList.remove('busy'); note = 'Those clothes could not be loaded. Check your connection and pick them again'; draw() }); go(3)
}
function put(l) { save.look = Object.assign(save.look, tidy({ ...save.look, ...l })); note = ''; if (G.front) P.face.copy(G.front); sfx.ui(); send(); draw(); wear() } // a whole look at once
const allowed = (l) => { for (const k of ['hat', 'outfit', 'extra', 'rod']) if (locked(k, l[k] || 0, save)) l[k] = k === 'outfit' ? BARE : 0; return l }
const FRESH = { coat: -1, trim: -1, boots: -1, hat: 0, hatCol: 1, glasses: 0, face: 0, extra: 0, extraCol: 2 }
function random() {
  const n = (k) => Math.floor(Math.random() * k), any = (k) => { let v; do v = n(LISTS[k].length); while (locked(k, v, save)); return v }, girl = Math.random() < 0.5, col = (k) => (Math.random() < 0.6 ? n(COLOURS[k].length) : -1)
  put({ gender: GENDERS[girl ? 0 : Math.random() < 0.7 ? 1 : 2].id, outfit: any('outfit'), skin: n(COLOURS.skin.length), hair: any('hair'), hairCol: n(COLOURS.hair.length), coat: col('coat'), trim: col('trim'), boots: col('boots'), hat: Math.random() < 0.5 ? any('hat') : 0, hatCol: Math.random() < 0.3 ? -1 : n(COLOURS.hat.length), face: !girl && Math.random() < 0.3 ? any('face') : 0, glasses: Math.random() < 0.2 ? 1 : 0, extra: Math.random() < 0.35 ? any('extra') : 0, extraCol: n(COLOURS.coat.length) })
}
function change(k, v) {
  const l = save.look; note = ''
  if (k === 'gender') l.gender = GENDERS[v].id; else l[k] = v
  if (k === 'extra' && G.front) P.face.copy(G.front).applyAxisAngle(P.dir, v === 2 || v === 3 ? 2.5 : 0) // capes and backpacks are on your back: turn round to show them
  if (k === 'hat') { if (HATS[v].col) l.hatCol = -1; else if (l.hatCol < 0) l.hatCol = 1 } if (k === 'extra') { if (WEARS[v].col) l.extraCol = -1; else if (l.extraCol < 0) l.extraCol = 2 }
  if (k === 'outfit') { l.coat = l.trim = l.boots = -1; if (OUTFITS[v].hood && l.hat) note = 'The hood is up, so your hat is off for now' } // new clothes start in their own colours
  if ((k === 'hair' || (k === 'hat' && v)) && OUTFITS[l.outfit].hood) { l.outfit = BARE; l.coat = l.trim = l.boots = -1; note = `Hoods hide your hair and hats, so you changed into the ${OUTFITS[BARE].name.toLowerCase()}` }
  sfx.ui(); send(); draw(); wear()
}
export function pick(id) { if (active === 'extra' && id !== active && G.front) P.face.copy(G.front); if (id !== active) note = ''; active = id; G.trying = id === 'rod' ? 'rod' : 'none'; el.querySelectorAll('.part').forEach((b) => { const on = b.dataset.p === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }); draw() }
const ON_YOU = ['hat', 'hair', 'face', 'coat', 'body', 'boots'].map((id) => PARTS.find((p) => p.id === id))
export function tapBody(y) { let b = ON_YOU[0]; for (const p of ON_YOU) if (Math.abs(p.y - y) < Math.abs(b.y - y)) b = p; pick(y > 1.55 && y < 1.9 ? 'hair' : b.id) } // y: how far up your body the tap landed
const cur = (k, l) => (k === 'gender' ? GENDERS.findIndex((g) => g.id === l.gender) : l[k] || 0)
const same = (l, set) => Object.entries(allowed({ ...FRESH, ...set })).every(([k, v]) => l[k] === v)
function turn(k, d) { // the arrows go round everything you may wear
  const l = save.look, n = LISTS[k].length; let v = k === 'hat' && OUTFITS[l.outfit].hood ? 0 : cur(k, l); do v = (v + d + n) % n; while (locked(k, v, save)); change(k, v)
}
const HOW = { hat: 'Shops, hidden things and full collections give you them.', outfit: 'Shops sell some, full collections give you the rest.', extra: 'Shops have them.', rod: 'Better rods open some, the rest can be crafted.' }
function draw() {
  if (!el) return; const p = PARTS.find((q) => q.id === active), l = save.look, o = OUTFITS[l.outfit], f = document.activeElement, keep = opts.contains(f) && ['k', 'd', 'v', 'r'].filter((k) => f.dataset[k] != null).map((k) => `[data-${k}="${f.dataset[k]}"]`).join('')
  let h = note ? `<p class="note" role="status">${note}</p>` : ''
  if (active === 'ready') h += `<p>Start from one of these, then change what you like.</p><div class="starts">${READY.map(([n, set], i) => { const on = same(l, set); return `<button data-r="${i}" class="${on ? 'on' : ''}" aria-pressed="${on}">${n}</button>` }).join('')}</div><div class="starts"><button id="undo">Undo all</button></div>`
  for (const k of p.lists) h += `<div class="pick"><button data-k="${k}" data-d="-1" aria-label="Previous">‹</button><b aria-live="polite">${k === 'hat' && o.hood ? 'Hood' : LISTS[k][cur(k, l)].name}</b><button data-k="${k}" data-d="1" aria-label="Next">›</button></div>`
  if (active === 'boots' && o.bare) h += '<p>These clothes go with bare feet.</p>'
  if (active === 'hat' && o.hood && !note) h += '<p class="hint">Pick a hat and your hood comes off.</p>'
  if (active === 'hair' && o.hood && !note) h += '<p class="hint">Only your fringe shows under the hood. Pick a hairstyle and the hood comes off.</p>'
  for (const [k, list, label] of p.cols) {
    if ((k === 'boots' && o.bare) || (k === 'hatCol' && (!l.hat || o.hood)) || (k === 'extraCol' && !l.extra) || (active === 'face' && !l.face)) continue
    const own = { coat: o.coat, trim: o.extra ?? o.trim, boots: o.boots, hatCol: HATS[l.hat].col, extraCol: WEARS[l.extra].col }[k], sw = (c, v, t) => `<button class="sw${l[k] === v ? ' on' : ''}" style="--c:${hex(c)}" data-k="${k}" data-v="${v}" aria-label="${t}" title="${t}" aria-pressed="${l[k] === v}"></button>`
    h += `<div class="cols">${label ? `<small>${k === 'trim' && o.extraName ? o.extraName : label}</small>` : ''}<div>${own != null ? sw(own, -1, 'As it came') : ''}${COLOURS[list].map((c, i) => sw(c, i, `Colour ${i + 1}`)).join('')}</div></div>`
  }
  const more = p.lists[0] ? LISTS[p.lists[0]].filter((_, i) => locked(p.lists[0], i, save)).length : 0; if (more) h += `<p class="hint">${more} more to get. ${HOW[p.lists[0]] || ''}</p>`
  opts.innerHTML = h; opts.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => put(allowed({ ...FRESH, ...READY[b.dataset.r][1] })))); opts.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => (b.dataset.d ? turn(b.dataset.k, +b.dataset.d) : change(b.dataset.k, +b.dataset.v))))
  if (active === 'ready') { opts.querySelector('#undo').onclick = () => put(JSON.parse(before)) } if (keep) opts.querySelector(keep)?.focus()
}
const p3 = V()
export function placeStyle() { // keep the labels beside the body as it turns
  if (!el) return; const right = V().setFromMatrixColumn(cam.matrixWorld, 0), eye = at(P.dir, P.h), w = !upright(), sh = short(), prev = {}, edge = { '-1': innerWidth, 1: 0 }, gap = Math.min(50, (innerHeight - 90) / 5); let spot
  for (const b of el.querySelectorAll('.part')) {
    const p = PARTS.find((q) => q.id === b.dataset.p); p3.copy(eye).addScaledVector(P.dir, p.y).addScaledVector(right, p.side * (w ? 0.62 : 0.5)).project(cam); const half = b.offsetWidth / 2 + 8
    let x = clamp((p3.x * 0.5 + 0.5) * innerWidth + p.side * half * 0.9, half, innerWidth - half), y = Math.max((0.5 - p3.y * 0.5) * innerHeight, sh ? 92 : w ? 40 : 118); if (prev[p.side] != null) y = Math.max(y, prev[p.side] + gap); prev[p.side] = y
    b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`
    edge[p.side] = p.side < 0 ? Math.min(edge[p.side], x - half) : Math.max(edge[p.side], x + half); if (p.id === active) spot = { side: p.side, y }
  }
  if (sh) opts.style.transform = `translate(${innerWidth - opts.offsetWidth - 12}px,${Math.max(8, (innerHeight - opts.offsetHeight) / 2)}px)`; else if (w) { const ow = opts.offsetWidth, oh = opts.offsetHeight; opts.style.transform = `translate(${clamp(spot.side < 0 ? edge[-1] - ow - 6 : edge[1] + 6, 12, innerWidth - ow - 12)}px,${clamp(spot.y - oh / 2, Math.min(84, Math.max(8, innerHeight - oh - 16)), Math.max(8, innerHeight - oh - 16))}px)` } else opts.style.transform = ''
}

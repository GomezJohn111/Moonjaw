// Your own house at Little Haven: what stands where, the panel to decorate it, and what others see when they visit.
import * as THREE from 'three'
import { P, persist, save } from './core.js'
import { FISH, FURN, HOUSE, MUTS, PLACES, RARITY, RUGS, SEASONS, WALLS, WOODS, seasonAt, tidyHouse } from './data.js'
import { one } from './assets.js'
import { fishMesh } from './actors.js'
import { piece } from './made.js'
import { refresh } from './rooms.js'
import { head, pic, ui } from './ui.js'
import { net } from './net.js'
import { sfx } from './audio.js'

export const house = () => (save.house ??= structuredClone(HOUSE)), owns = (id) => id === 'table' || id === 'stove' || !!save.furn?.[id]
const FBY = Object.fromEntries(FISH.map((f) => [f.id, f])), hex = (h) => '#' + h.toString(16).padStart(6, '0')
const mounted = (f) => { const g = new THREE.Group(), o = new THREE.Group(); g.add(one('plaque')); const k = f && FBY[f[0]]; if (k) { const m = fishMesh(k, f[1]); m.scale.setScalar(0.92 / (2.6 * k.shape[0])); o.rotation.y = Math.PI / 2; o.position.set(0, 0.02, 0.12); o.add(m); g.add(o) } return g }
// the room, built from what is stored. name: whose it is, or nothing if it is yours
export function cottage(h, name) {
  const [, a, b] = RUGS[h.rug], put = [['bed', -2.6, -1.8, 0, { 2: a }, 0.62, 1.05], ['rug', 0.2, 0.9, 0.05, { 1: a, 2: b }]], use = [{ x: -2.6, z: -1.8, r: 1.45, id: 'rest', label: 'Have a rest', short: 'Rest' }]
  for (const k in h.put) {
    const L = PLACES[k], q = h.put[k], F = FURN[q.id]; if (!L || !F) continue
    if (F.model === 'tank') { const s = F.size / 1.2, side = Math.abs(Math.sin(L.turn)) > 0.5, w = 0.6 * s, d = 0.3 * s; put.push(['tank', L.x, L.z, L.turn, 0, side ? d : w, side ? w : d, 0, s, (q.f || []).map(([f, m]) => [FBY[f], m])]); if (!name) use.push({ x: L.x * 0.8, z: L.z * 0.72, r: 1.1, id: 'tank', k, label: 'Choose the fish', short: 'Fish' }); continue }
    const m = q.id === 'plaque' ? mounted(q.f?.[0]) : piece(F), side = Math.abs(Math.sin(L.turn)) > 0.5, [w, d] = m.half || [0, 0]; put.push([m, L.x, L.z, L.turn, 0, L.wall ? 0 : side ? d : w, side ? w : d, L.y || 0])
    if (q.id === 'looking') use.push({ x: L.x * 0.8, z: L.z * 0.8, r: 1.3, id: 'style', label: 'Look in the mirror', short: 'Mirror' }); if (q.id === 'stove' && !name) use.push({ x: L.x * 0.85, z: L.z * 0.75, r: 1.1, id: 'cook', label: 'Cook something', short: 'Cook' })
  }
  return { name: name ? `${name}'s house` : 'Your house', paint: { 1: WALLS[h.wall][1], 3: WOODS[h.wood][1], 4: 0x3f7f96 }, put, use, mine: !name }
}
export const tellHouse = () => net.send?.({ t: 'home', h: house() })
function changed() { save.house = tidyHouse(house()); persist(); if (P.room?.def.mine) refresh(P.room, cottage(house())); tellHouse() }
const best = (e) => Object.keys(e?.m || {}).sort((a, b) => (MUTS[b]?.x || 0) - (MUTS[a]?.x || 0))[0] || ''
const sale = () => Object.keys(FURN).filter((k) => !FURN[k].season || owns(k) || FURN[k].season === seasonAt().id)
function buy(id, hud) { const F = FURN[id]; if (save.coins < F.cost) { sfx.miss(); ui.toast(`${F.name} costs ${F.cost} coins`); return false } save.coins -= F.cost; (save.furn ??= {})[id] = 1; sfx.coin(); persist(); hud(); return true }
const ware = (id, act) => { const F = FURN[id], o = owns(id); return `<div class="ware">${pic(`f_${id}`)}<b>${F.name}</b><small>${F.season ? `${SEASONS.find((s) => s.id === F.season).name}. ` : ''}${F.fish ? (F.wall ? 'Show off one catch' : `Room for ${F.fish} fish`) : F.wall ? 'Hangs on a wall' : 'Stands on the floor'}</small><button class="btn small${o ? '' : ' buy'}" data-get="${id}" ${!o && save.coins < F.cost ? 'data-poor' : ''}>${o ? act : `Buy, ${F.cost}`}</button></div>` }
// Nell's workshop: everything there is to buy
export function furnish(hud, close) {
  const e = ui.open(`${head("Nell's workshop")}<p>What you buy is yours for good, and you can use it in as many places as you like. Put it up inside your own cottage. You have ${save.coins} coins.</p><div class="wares">${sale().map((k) => ware(k, 'Yours')).join('')}</div>`, close)
  ui.on(e, '[data-get]', ({ get }) => { if (owns(get)) return ui.toast('It is waiting in your cottage. Choose Decorate there'); if (buy(get, hud)) { ui.toast(`${FURN[get].name} is yours`); ui.keep = true; furnish(hud, close) } })
}
// inside your own house
export function decorate(hud, close, tab = 'things', at = null) {
  const h = house(), again = (t = tab, a = null) => { ui.keep = t === tab; decorate(hud, close, t, a) }, tabs = [['things', 'Furniture'], ['colours', 'Colours'], ['guests', 'Visitors']]; let b = ''
  if (at) { // one place: what may stand here
    const L = PLACES[at], q = h.put[at], F = q && FURN[q.id]; b = `<div class="gear first">${F ? pic(`f_${q.id}`) : ''}<div><b>${L.name}</b><small>${F ? F.name : 'Nothing here yet'}</small></div>${F?.fish ? '<button class="btn small" data-fish="1">Choose fish</button>' : ''}${F ? '<button class="btn plain small" data-clear="1">Take away</button>' : ''}</div><div class="wares">${sale().filter((k) => !FURN[k].wall === !L.wall).map((k) => ware(k, 'Put here')).join('')}</div>`
  } else if (tab === 'things') b = `<p>Choose a place, then what goes there.</p><div class="grid">${Object.entries(PLACES).map(([k, L]) => { const F = h.put[k] && FURN[h.put[k].id]; return `<button class="slot item" data-at="${k}">${F ? pic(`f_${h.put[k].id}`) : '<i class="none">+</i>'}<b>${L.name}</b><small>${F ? F.name : 'Empty'}</small></button>` }).join('')}</div>`
  else if (tab === 'colours') { const row = (k, t, l) => `<div class="gear"><div><b>${t}</b></div><div class="choice" role="group" aria-label="${t}">${l.map(([n, a, c], i) => `<button data-k="${k}" data-v="${i}" class="dab${h[k] === i ? ' on' : ''}" aria-pressed="${h[k] === i}"><i style="background:${hex(a)}${c ? `;box-shadow:inset 0 0 0 4px ${hex(c)}` : ''}"></i>${n}</button>`).join('')}</div></div>`; b = row('wall', 'Walls', WALLS) + row('wood', 'Woodwork', WOODS) + row('rug', 'Rug and blanket', RUGS) }
  else b = `<div class="gear first"><div><b>Your door is ${h.open ? 'open' : 'closed'}</b><small>${h.open ? 'Anyone on the same server can come in and look around. They cannot change or take anything' : 'Only you can come in'}</small></div><button class="btn" data-open="1">${h.open ? 'Close the door' : 'Open the door'}</button></div><p class="hint">Friends visit from any cottage door at Little Haven: they choose Visit, then your name. You can talk to each other in here as usual.</p>`
  const e = ui.open(`${head(at ? 'Decorate' : 'Your house', !!at)}${at ? '' : `<nav>${tabs.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</nav>`}${b}`, close)
  ui.on(e, '[data-t],[data-at],[data-k],[data-get],[data-fish],[data-clear],[data-open],[data-back]', (d) => {
    if ('back' in d) return again('things'); if (d.t) return again(d.t); if (d.at) return again('things', d.at); if (d.fish) return stock(hud, close, at); if (d.k) { h[d.k] = +d.v; changed(); return again() } if (d.open) { h.open = !h.open; changed(); return again() } if (d.clear) { delete h.put[at]; changed(); return again('things', at) }
    if (!owns(d.get) && !buy(d.get, hud)) return; const old = h.put[at]; h.put[at] = { id: d.get, ...(FURN[d.get].fish && { f: old?.f?.slice(0, FURN[d.get].fish) || [] }) }; sfx.pick(); changed(); if (FURN[d.get].fish && !h.put[at].f.length) return stock(hud, close, at); again('things', at)
  })
}
// which of the fish you have ever caught swim in this tank
export function stock(hud, close, at) {
  const h = house(), q = h.put[at], F = FURN[q?.id]; if (!F?.fish) return; const got = FISH.filter((f) => save.log[f.id]).sort((a, b) => b.rare - a.rare), on = new Map((q.f ??= []).map(([a, m]) => [a, m]))
  const e = ui.open(`${head(F.name, true)}<p>${got.length ? `Choose up to ${F.fish} of the fish you have caught. They come in the oddest colour you have found, and the ones in your bag stay there.` : 'Catch a fish first, then come back.'}</p><div class="grid">${got.map((f) => `<button class="slot${on.has(f.id) ? ' on' : ''}" data-f="${f.id}" style="--r:${RARITY[f.rare].col}" aria-pressed="${on.has(f.id)}">${pic(f.id)}<b>${f.name}</b><small>${best(save.log[f.id]) ? MUTS[best(save.log[f.id])].name : `${save.log[f.id].best} cm`}</small></button>`).join('')}</div>`, close)
  ui.on(e, '[data-f],[data-back]', (d) => { if ('back' in d) return decorate(hud, close, 'things', at); const i = q.f.findIndex(([a]) => a === d.f); if (i >= 0) q.f.splice(i, 1); else { if (q.f.length >= F.fish) { if (F.fish > 1) return ui.toast(`Only ${F.fish} fit. Take one out first`); q.f.length = 0 } q.f.push([d.f, best(save.log[d.f])]) } changed(); ui.keep = true; stock(hud, close, at) })
}
// at the door: whose house?
export function visit(list, go, close) {
  ui.on(ui.open(`${head('Visit a friend')}<p>${list.length ? 'Whose house would you like to see?' : 'Nobody else is here right now.'}</p>${list.map(([id, n]) => `<div class="gear"><div><b>${n.replace(/[&<>"]/g, '')}</b></div><button class="btn small" data-id="${id}">Visit</button></div>`).join('')}`, close), '[data-id]', (d) => { ui.close(); go(+d.id) })
}

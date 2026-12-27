// Little Haven, the parts that change: the garden, the crab pots, the café and what the town orders add.
import * as THREE from 'three'
import { Builder, R, T, V, angle, clamp, offset, place } from './geo.js'
import { P, persist, save } from './core.js'
import { CROPS, FISH, ITEMS, MEALS, POTS } from './data.js'
import { plain } from './render.js'
import { MADE, shape } from './made.js'
import { addCollider, height, platformAt, region, spots } from './world.js'
import { give, have } from './forage.js'
import { today } from './daily.js'
import { head, pic, ui } from './ui.js'
import { splash } from './splash.js'
import { sfx } from './audio.js'

const W = (x, z) => offset(region.town.dir, x, z), BEDS = [[-10.4, 9], [-7.4, 8.8], [-10.2, 11.6], [-7.2, 11.4]].map(([x, z]) => W(x, z)), POT = W(1.9, 36.9), mins = (ms) => { const m = Math.ceil(ms / 60000); return m < 2 ? 'a minute' : `${m} minutes` }
let all = null, pots = null; const plants = []
const beds = () => (save.beds ??= [null, null, null, null]), age = (b) => clamp((Date.now() - b.at) / (CROPS[b.k].mins * 60000)), left = (b) => CROPS[b.k].mins * 60000 - (Date.now() - b.at)
let hud = () => {}
export function buildHaven(group, tell) {
  all = group; hud = tell; const S = new Builder()
  BEDS.forEach((d, i) => { const m = place(d, height(d), i * 0.1 - 0.1), add = (k, c, t) => S.add(k, c, m.clone().multiply(t)); add('box', 0x4a3222, T(0, 0.13, 0, 0, 0, 0, 1.9, 0.14, 1.3)); for (let j = -1; j < 2; j++) add('cyl', 0x5c4030, T(0, 0.2, j * 0.4, 0, 0, 1.571, 0.12, 1.8, 0.14)); for (const s of [-1, 1]) { add('box', 0x9a6a3c, T(s * 0.98, 0.15, 0, 0, 0, 0, 0.09, 0.3, 1.44)); add('box', 0xa8743f, T(0, 0.15, s * 0.68, 0, 0, 0, 2.05, 0.3, 0.09)) } addCollider({ d, r: 0.85, y: height(d) + 0.3, tall: 0.3, wood: true }); spots.push({ d, r: 1.75, id: 'bed', i, label: () => { const b = beds()[i]; return !b ? 'Plant something' : age(b) < 1 ? `${ITEMS[b.k].name}: ready in ${mins(left(b))}` : `Pick the ${ITEMS[b.k].name.toLowerCase()}${b.k === 'tomato' ? 'es' : 's'}` }, short: () => (!beds()[i] ? 'Plant' : age(beds()[i]) < 1 ? 'Growing' : 'Pick') }) })
  all.add(new THREE.Mesh(S.build(), plain)); for (let i = 0; i < 4; i++) plants.push({ k: '', g: null })
  const dock = platformAt(POT)?.h ?? 0.8; pots = MADE.crabs(); pots.applyMatrix4(place(POT, dock, 0.6, 1.5)); all.add(pots); pots.basket = shape((B) => { for (const s of [-1, 1]) B.add('box', 0x9a6a3c, T(s * 0.35, 0.2, 0, 0, 0, 0, 0.05, 0.4, 0.5)); for (let i = 0; i < 5; i++) B.add('box', 0xb88a50, T(0, 0.08 + i * 0.08, 0.24, 0, 0, 0, 0.7, 0.03, 0.03)).add('box', 0xb88a50, T(0, 0.08 + i * 0.08, -0.24, 0, 0, 0, 0.7, 0.03, 0.03)); B.add('box', 0x8a5a34, T(0, 0.41, 0, 0, 0, 0, 0.74, 0.03, 0.52)) }); pots.basket.applyMatrix4(place(POT, dock, 0.6)); all.add(pots.basket)
  spots.push({ d: POT, r: 1.7, id: 'pots', label: () => (!save.pots ? 'Drop the crab pots' : ready() ? 'Pull up the crab pots' : `Crab pots: ready in ${mins(POTS * 60000 - (Date.now() - save.pots))}`), short: () => (!save.pots ? 'Drop' : ready() ? 'Pull up' : 'Pots') })
}
const ready = () => save.pots && Date.now() - save.pots > POTS * 60000
export function useSpot(s, resume) { // returns true if a panel opened
  if (s.id === 'pots') { if (!save.pots) { save.pots = Date.now(); persist(); splash(offset(POT, 2.4, 1), 14, 1); sfx.splash(); ui.toast(`Down they go. Come back in ${POTS} minutes`, 3400) } else if (ready()) { const n = 2 + (Math.random() < 0.5 ? 1 : 0), bonus = Math.random() < 0.3 ? ['pearl', 'seaglass', 'bottle'][Math.floor(Math.random() * 3)] : ''; save.pots = 0; give('crabs', n); if (bonus) give(bonus); splash(offset(POT, 2.4, 1), 18, 1.2); sfx.splash(); sfx.win(false); ui.toast(`${n} baskets of crabs${bonus ? `, and ${ITEMS[bonus].name.toLowerCase()}` : ''}. Use them in the café, or sell them`, 4200); hud() } else ui.toast('Nothing yet. Crabs like to think about it'); return }
  if (s.id === 'taste') { if (save.taste === today()) return ui.toast('You have had your taste for today. More tomorrow'); save.taste = today(); const l = ['stew', 'skewer', 'pie', 'pumpkin', 'honey', 'coconut'], id = l[Math.floor(Math.random() * l.length)]; give(id); sfx.pick(); ui.toast(`A free taste: ${ITEMS[id].name.toLowerCase()}. It is in your bag`, 3600); return hud() }
  if (s.id !== 'bed') return; const b = beds()[s.i]
  if (b) { if (age(b) < 1) return ui.toast(`Give it time. Ready in ${mins(left(b))}, even while you are away`, 3000); const n = CROPS[b.k].n; beds()[s.i] = null; give(b.k, n); sfx.pick(); ui.toast(`${n} ${ITEMS[b.k].name.toLowerCase()}${b.k === 'tomato' ? 'es' : 's'}, into the bag`); hud(); return }
  const e = ui.open(`${head('What shall we plant?')}<p>The seeds are free, and nothing ever dries out. It keeps growing while you are away.</p>${Object.entries(CROPS).map(([k, c]) => `<div class="gear">${pic(k)}<div><b>${ITEMS[k].name}</b><small>Ready in ${c.mins} minutes. Gives ${c.n}, worth ${ITEMS[k].price} coins each${MEALS.some((m) => m.from[k]) ? ', or good for cooking' : ''}</small></div><button class="btn small" data-k="${k}">Plant</button></div>`).join('')}`, resume)
  ui.on(e, '[data-k]', ({ k }) => { beds()[s.i] = { k, at: Date.now() }; persist(); sfx.rustle?.(); ui.close(); ui.toast(`Planted. Come back in ${CROPS[k].mins} minutes`) }); return true
}
// ---------- the café ----------
const spare = (m) => save.bag.map((b, i) => [b, i]).filter(([b]) => b.k === 'fish' && (FISH.find((f) => f.id === b.id)?.rare || 0) >= (m.rare || 0)).sort((a, b) => a[0].price - b[0].price)
export function cook(resume) {
  const can = (m) => spare(m).length >= m.fish && Object.entries(m.from).every(([k, n]) => have(k) >= n)
  const e = ui.open(`${head('The kitchen')}<p>Cook with the fish in your bag and what the garden gives. It always takes your cheapest fish. Meals go into your bag, and you eat them when you need them.</p>${MEALS.map((m, i) => { const need = [...(m.fish ? [[`${m.rare ? 'rare fish' : 'fish'}`, spare(m).length, m.fish]] : []), ...Object.entries(m.from).map(([k, n]) => [ITEMS[k].name.toLowerCase(), have(k), n])]; return `<div class="gear">${pic(m.id)}<div><b>${ITEMS[m.id].name}</b><small>${ITEMS[m.id].does}</small><small>Takes ${need.map(([t, a, n]) => `<span class="${a >= n ? 'ok' : 'lack'}">${n} ${t}</span>`).join(', ')}</small></div><button class="btn small" data-i="${i}" ${can(m) ? '' : 'disabled'}>Cook</button></div>` }).join('')}`, resume)
  ui.on(e, '[data-i]', ({ i }) => { const m = MEALS[i]; if (!can(m)) return; const gone = spare(m).slice(0, m.fish).map(([, j]) => j); save.bag = save.bag.filter((_, j) => !gone.includes(j)); for (const k in m.from) { save.items[k] -= m.from[k]; if (save.items[k] <= 0) delete save.items[k] } give(m.id); sfx.chomp(); ui.toast(`${ITEMS[m.id].name} is ready. It is in your bag`, 3000); hud(); ui.keep = true; cook(resume) })
}
let tick = 0; const M = new THREE.Matrix4()
export function updateHaven(dt) {
  if ((tick -= dt) > 0) return; tick = 0.5; const near = !P.room && angle(region.town.dir, P.dir) * R < 80; if (pots) { pots.visible = near && !!ready(); pots.basket.visible = near && !save.pots } if (!near) return
  plants.forEach((p, i) => { const b = beds()[i], a = b ? age(b) : 0, s = b ? 0.25 + Math.floor(a * 6) / 6 * 0.75 : 0, k = b ? `${b.k}${s}` : ''; if (p.k === k) return; p.k = k; if (p.g) { all.remove(p.g); p.g.traverse((o) => o.geometry?.dispose()); p.g = null } if (!b) return
    const g = new THREE.Group(); for (let j = 0; j < 6; j++) { const m = a < 1 && b.k !== 'sunflower' ? shape((B) => { for (let q = 0; q < 5; q++) B.add('cone', q % 2 ? 0x5f9a3c : 0x74b04a, T(Math.cos(q * 1.26) * 0.08, 0.16, Math.sin(q * 1.26) * 0.08, Math.sin(q * 1.26) * 0.6, 0, -Math.cos(q * 1.26) * 0.6, 0.045, 0.36, 0.03)) }) : MADE[b.k](); m.scale.setScalar(s * (b.k === 'pumpkin' ? 0.95 : 0.85)); m.position.set(((j % 3) - 1) * 0.58, b.k === 'carrot' && a >= 1 ? -0.12 : 0.22, j < 3 ? -0.28 : 0.28); m.rotation.y = j * 1.7 * (b.k === 'sunflower' ? 0.15 : 1); g.add(m) } g.applyMatrix4(M.copy(place(BEDS[i], height(BEDS[i]), i * 0.1 - 0.1))); all.add(g); p.g = g })
}

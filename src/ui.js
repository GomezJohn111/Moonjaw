// DOM interface. The game calls these; nothing here knows about 3D.
import { BIRDS, EXTRAS, FISH, GEAR, OPEN, PIECES, RARITY, REGIONS, TOOLS, TOWN, WHEN, order } from './data.js'
import { sfx } from './audio.js'
import notices from './licenses.txt?raw'
import { PAGES } from './legal.js'

const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const ico = {
  coin: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#f6c453"/><path d="M7 12q5-5 9 0l2-2.4v4.8L16 12q-4 5-9 0z" fill="#2a3048"/></svg>`,
  bag: I('<path d="M5 8h14l1 12H4z"/><path d="M9 11V7a3 3 0 0 1 6 0v4"/>'), menu: I('<path d="M4 7h16M4 12h16M4 17h16"/>'), chat: I('<path d="M4 5h16v11H11l-5 4v-4H4z"/>'), mic: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), mute: I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16"/>'),
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 14.500 4 9a4.200 4.200 0 0 1 8-1.800A4.200 4.200 0 0 1 20 9c0 5.500-8 11-8 11z" fill="currentColor"/></svg>',
  sun: I('<circle cx="12" cy="12" r="4.4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>'), moon: I('<path d="M19.5 14.5A8.2 8.2 0 0 1 9.5 4.5a8.2 8.2 0 1 0 10 10z"/>'),
  dawn: I('<path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 9V3.500M9.300 5.800 12 3.200l2.700 2.600M4 11l1.600 1.300M20 11l-1.600 1.300"/>'), dusk: I('<path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 3.200V9M9.300 6.500 12 9.100l2.700-2.600M4 11l1.600 1.300M20 11l-1.600 1.300"/>'),
  fair: I('<circle cx="8.500" cy="8" r="3.200"/><path d="M8.500 2v.8M2.500 8h.8M4.300 3.800l.6.6M12.700 3.800l-.6.6M8 19h9.500a3.500 3.500 0 0 0 .3-7 5 5 0 0 0-9.500 1A3 3 0 0 0 8 19z"/>'), cloudy: I('<path d="M7 18h10.500a4 4 0 0 0 .3-8A6 6 0 0 0 6.300 11.500 3.300 3.300 0 0 0 7 18z"/>'),
  rain: I('<path d="M7 14.500h10.500a3.700 3.700 0 0 0 .3-7.400A5.700 5.700 0 0 0 6.500 8.500 3 3 0 0 0 7 14.500zM8.500 18l-.8 2.500M12.500 18l-.8 2.500M16.500 18l-.8 2.500"/>'), storm: I('<path d="M7 13.500h10.500a3.700 3.700 0 0 0 .3-7.400A5.700 5.700 0 0 0 6.500 7.500 3 3 0 0 0 7 13.500zM13 13l-3 4.500h4L11.500 22"/>'), fog: I('<path d="M4 7h12M8 11h12M4 15h13M8 19h9"/>'), snow: I('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>'),
  legs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 2 5 13.500h5.500L9 22l9.500-12.500H13z" fill="currentColor"/></svg>', air: '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.400"><circle cx="9.500" cy="14" r="6"/><circle cx="18" cy="6.500" r="3"/></g></svg>',
}
export const pics = {} // pictures of fish, birds and tools, filled in once the models are loaded
const pic = (id, dark) => `<img src="${pics[id] || ''}" class="${dark ? 'dark' : ''}" alt="">`
const FBY = Object.fromEntries(FISH.map((f) => [f.id, f])), BBY = Object.fromEntries(BIRDS.map((b) => [b.id, b]))
export const thing = (b) => (b.k === 'bird' ? BBY[b.id] : FBY[b.id])
const rare = (r) => `<em class="rare" style="--r:${RARITY[r].col}">${RARITY[r].name}</em>`
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const root = document.getElementById('ui'), $ = (id) => document.getElementById(id)
root.innerHTML = `
<div id="tags" aria-hidden="true"></div>
<div id="hurt"></div><div id="deep"></div>
<div id="hud" hidden>
  <div id="map"><canvas aria-label="Map of the land around you" role="img"></canvas><i id="north"><b>N</b></i></div>
  <div id="quest" title="Open the notice board (J)"><svg id="arrow" viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0-16 12 12 0 6-12 12Z" fill="#cf4a38" stroke="none"/></svg><div><b></b><small></small></div></div>
  <div id="top"><div class="chip" id="time" role="img"><span></span><span></span></div><div class="chip"><span>${ico.coin}</span><span id="coins">0</span></div>
  <button class="chip" id="bvoice" aria-label="Microphone">${ico.mute}</button><button class="chip" id="bchat" aria-label="Chat">${ico.chat}</button><button class="chip" id="bbag" aria-label="Bag (I)">${ico.bag}<span id="bagn"></span></button><button class="chip" id="bmenu" aria-label="Menu (Esc)">${ico.menu}</button></div>
  <div id="bars"><div id="life" class="bar1" hidden>${ico.heart}<div><i></i></div></div><div id="sta" class="bar1" hidden>${ico.legs}<div><i></i></div></div><div id="air" class="bar1" hidden>${ico.air}<div><i></i></div></div></div>
  <div id="fest" hidden></div><div id="fps" hidden></div>
  <div id="place"></div><div id="toast" role="status"></div><div id="prompts"><div id="prompt2" hidden></div><div id="prompt" hidden></div></div><div id="power" hidden><i></i></div>
  <div id="fight" hidden><div class="row"><b id="ftext"></b><span id="fdist"></span></div><div class="bar"><div id="needle"></div></div><div id="way"><i></i></div></div>
  <div id="bang" hidden>!</div><div id="aim" hidden></div><div id="stick" hidden><i></i></div><div id="belt"></div>
  <button id="jump" hidden>Jump</button><button id="alt" hidden></button><button id="act" hidden>Cast</button>
  <div id="chat"><div id="lines" role="log"></div><form id="say" hidden><input maxlength="160" autocomplete="off" aria-label="Message" placeholder="Say something to everyone"><button class="btn small">Send</button></form></div>
</div>
<div id="talk" hidden><div class="who"></div><p></p><div class="next">Continue</div></div>
<div id="veil" hidden></div><section class="panel" id="sheet" hidden></section><section class="panel" id="card" hidden></section>
<div id="title"><div><h1>Small Fry</h1><p>A tiny planet, five neighbours and quite a lot of fish.</p></div>
<div class="acts"><button class="btn" id="go" disabled>Getting ready</button><button class="btn plain" id="again" hidden>Start over</button><div class="foot"><button data-about="privacy">Privacy Policy</button><button data-about="terms">Terms and Rules</button><button data-about="credits">Credits</button><button data-about="support">Support</button><small>By playing you agree to the rules.</small></div></div></div>`

$('veil').onclick = () => ui.close()
root.querySelectorAll('[data-about]').forEach((b) => (b.onclick = () => { sfx.ui(); ui.about(b.dataset.about) }))
export const touch = matchMedia('(pointer: coarse)').matches
if (touch) { root.classList.add('touch'); $('jump').hidden = false; $('act').hidden = false }
const show = (id, v) => { const e = $(id); if (e.hidden === v) e.hidden = !v }
const text = (e, t) => { if (e._t !== t) { e._t = t; e.innerHTML = t } }
const head = (t, back) => `<header><h2>${t}</h2><div>${back ? '<button class="btn plain" data-back>Back</button>' : ''}<button class="btn plain" data-close>Close</button></div></header>`
let toastT, placeT, goText = 'Go fishing'
export const ui = {
  $, onClose: null, ico,
  loading(k) { $('go').textContent = `Getting ready, ${Math.round(k * 100)}%`; $('go').style.setProperty('--k', k) },
  ready() { const b = $('go'); b.disabled = false; b.textContent = goText; document.body.classList.add('ready') },
  failed() { const b = $('go'); b.disabled = false; b.textContent = 'Could not load. Try again'; b.onclick = () => location.reload() },
  begin() { $('title').classList.add('out'); setTimeout(() => $('title').remove(), 600); show('hud', true) },
  resume(restart) { // ask twice before wiping a save
    goText = 'Keep fishing'; const a = $('again'); a.hidden = false; let sure = false
    a.onclick = () => { if (sure) restart(); else { sure = true; a.textContent = 'Erase my save?' } }
  },
  about(tab = 'credits', back) { // credits, privacy, rules and support
    const e = ui.open(`${head('About', !!back)}<nav>${Object.entries(PAGES).map(([k, [n]]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</nav><div class="doc">${PAGES[tab][1]()}</div>`), n = e.querySelector('#notices')
    if (n) n.textContent = notices.replace(/([^\n=])\n(?=[^\n=])/g, '$1 ')
    ui.on(e, '[data-tab]', (d) => ui.about(d.tab, back)); if (back) ui.on(e, '[data-back]', back)
  },
  coins(n) { $('coins').textContent = n }, bag(n, max) { const e = $('bagn'); e.textContent = `${n}/${max}`; e.classList.toggle('full', n >= max) },
  sky(part, kind, name) { // time of day, and the weather beside it
    const e = $('time'), k = part + kind; if (e._k === k) return; e._k = k; const w = { fair: 'fair', cloudy: 'cloudy', rain: 'rain', storm: 'storm', fog: 'fog', snow: 'snow', blizzard: 'snow' }[kind]
    e.children[0].innerHTML = ico[{ night: 'moon', day: 'sun' }[part] || part]; e.children[1].innerHTML = w ? ico[w] : ''; e.children[1].hidden = !w; const t = `${{ night: 'Night', day: 'Day', dawn: 'Dawn', dusk: 'Dusk' }[part]}. ${name}`; e.setAttribute('aria-label', t); e.title = t
  },
  north(rad) { $('north').style.transform = `rotate(${rad}rad)` },
  quest(title, task) { const q = $('quest'); text(q.querySelector('b'), title); text(q.querySelector('small'), task) },
  arrow(rad, near) { $('arrow').style.transform = `rotate(${rad}rad)`; $('arrow').style.opacity = near ? 0.25 : 1 },
  toast(t, ms = 2400) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms) },
  place(t) { const e = $('place'); e.textContent = t; e.classList.add('on'); clearTimeout(placeT); placeT = setTimeout(() => e.classList.remove('on'), 2300) },
  prompt(key, label, act) { show('prompt', !!label && !(touch && act)); if (label) text($('prompt'), (touch ? '' : `<kbd>${key}</kbd> `) + esc(label)); if (touch) { text($('act'), act || 'Cast'); $('act').classList.toggle('idle', act === ' ') } },
  prompt2(label, short) { show('prompt2', !!label && !touch); if (label) text($('prompt2'), `<kbd>F</kbd> ${esc(label)}`); if (touch) { show('alt', !!label); if (label) text($('alt'), short) } },
  power(v) { show('power', v != null); if (v != null) $('power').firstElementChild.style.transform = `scaleX(${v})` },
  bang(p) { show('bang', !!p); if (p) $('bang').style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)` },
  aim(on, k = 1) { show('aim', on); if (on) $('aim').style.scale = 1.7 - k * 0.7 },
  life(hp, armed, sta = 100, air = 100, swim, under) { const put = (id, v, on) => { const e = $(id), n = Math.round(v); show(id, on); if (e._v !== n) { e._v = n; e.querySelector('i').style.width = `${n}%`; e.classList.toggle('low', n < 30) } }; put('life', hp, armed || hp < 100); put('sta', sta, swim || sta < 99); put('air', air, under || air < 99) },
  dim(on) { $('deep').classList.toggle('on', !!on) },
  fps(t) { show('fps', t != null); if (t) $('fps').textContent = t },
  fest(f) { // the contest: who leads, and how long is left
    show('fest', !!f); if (!f) return; const t = `${Math.floor(f.left / 60)}:${String(f.left % 60).padStart(2, '0')}`
    text($('fest'), `<div class="row"><b>${f.s === 'on' ? 'Contest' : f.s === 'soon' ? 'Contest soon' : 'Contest over'}</b>${f.s === 'end' ? '' : `<span>${t}</span>`}</div><small>${f.at}</small>${f.top.length ? `<ol>${f.top.map((q) => `<li class="${q.n === 'You' ? 'me' : ''}"><b>${esc(q.n)}</b><span>${q.cm} cm</span></li>`).join('')}</ol>` : ''}${f.me ? `<small>${f.me}</small>` : ''}`)
  },
  hurt() { const e = $('hurt'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') },
  belt(slots, on, pick) { // always five places; an empty one means empty hands
    const e = $('belt'), k = slots.map((i) => i?.id).join() + on; if (e._k === k) return; e._k = k; let bare = on === 'none' ? slots.indexOf(null) : -1; if (e._at != null && on === 'none' && !slots[e._at]) bare = e._at
    e.innerHTML = slots.map((i, n) => `<button class="${(i ? i.id === on : n === bare) ? 'on' : ''}${i ? '' : ' empty'}" data-n="${n}" aria-label="${i ? i.name : 'Empty hands'}" title="${i ? i.name : 'Nothing here yet. Pick it for empty hands'}">${i ? pic(i.id) : ''}<small>${n + 1}</small></button>`).join(''); e.querySelectorAll('button').forEach((b) => (b.onclick = () => { e._at = +b.dataset.n; pick(slots[b.dataset.n]?.id || 'none') }))
  },
  fight(f, held) { // the reel meter: green is good, red snaps the line
    show('fight', !!f); if (!f) return; const e = $('fight'); $('needle').style.left = `${f.tension * 100}%`; e.classList.toggle('run', f.run); e.classList.toggle('hot', f.tension > 0.84)
    text($('ftext'), f.run ? (held ? 'It is running, let go!' : 'It is running, wait') : f.slack > 0.35 ? 'Line is slack, reel!' : touch ? 'Hold Reel' : 'Hold to reel'); text($('fdist'), `${rare(f.f.rare)} ${Math.max(0, f.dist * f.metres).toFixed(1)} m`); $('way').firstElementChild.style.width = `${Math.min(1, 1 - f.dist) * 100}%`
  },
  stick(p) { show('stick', !!p); if (p) { const s = $('stick'); s.style.left = p.x + 'px'; s.style.top = p.y + 'px'; s.firstElementChild.style.transform = `translate(${p.dx}px,${p.dy}px)` } },
  // --- dialogue ---
  talk(name, lines, seed, done) {
    const box = $('talk'), p = box.querySelector('p'); box.querySelector('.who').textContent = name; show('talk', true); show('prompts', false)
    let i = 0, n = 0, timer
    const type = () => { n = 0; clearInterval(timer); timer = setInterval(() => { n++; p.textContent = lines[i].slice(0, n); if (n % 3 === 0) sfx.talk(seed, lines[i][n - 1]); if (n >= lines[i].length) clearInterval(timer) }, 22) }
    const next = () => { if (n < lines[i].length) { clearInterval(timer); n = lines[i].length; p.textContent = lines[i]; return } if (++i < lines.length) type(); else { clearInterval(timer); show('talk', false); show('prompts', true); ui.advance = null; done() } }
    box.onclick = next; ui.advance = next; type()
  },
  advance: null,
  // --- chat ---
  line(name, words, kind = '') { const l = $('lines'), d = document.createElement('div'), b = document.createElement('b'); d.className = kind; if (name) { b.textContent = name; d.append(b, ' ') } d.append(words); l.append(d); while (l.children.length > 60) l.firstChild.remove(); l.scrollTop = 1e6; setTimeout(() => d.classList.add('old'), 11000) },
  chatting: false,
  chat(on) { ui.chatting = on; show('say', on); $('chat').classList.toggle('open', on); const i = $('say').firstElementChild; if (on) { i.focus(); $('lines').scrollTop = 1e6 } else { i.value = ''; i.blur() } },
  // --- panels ---
  close() { show('sheet', false); show('card', false); show('veil', false); $('sheet').dataset.kind = ''; const f = ui.onClose; ui.onClose = null; f?.() },
  get panel() { return !$('sheet').hidden || !$('card').hidden },
  open(html, close, id = 'sheet') { ui.onClose = close || null; const e = $(id), y = ui.keep ? e.scrollTop : 0; ui.keep = false; e.innerHTML = html; e.dataset.kind = ''; show(id, true); if (id === 'sheet') show('veil', true); e.scrollTop = y; e.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => { sfx.ui(); ui.close() })); return e },
  on(e, sel, f) { e.querySelectorAll(sel).forEach((b) => (b.onclick = () => { sfx.ui(); f(b.dataset, b) })) },
  log(save, tab = 'fish') {
    const F = ui.sift, got = FISH.filter((f) => save.log[f.id]).length, gb = BIRDS.filter((b) => save.birds[b.id]).length, places = [...REGIONS, OPEN], has = (q) => (tab === 'birds' ? save.birds[q.id] : save.log[q.id])
    const fits = (q) => (F.got === '' || !!has(q) === (F.got === 'yes')) && (F.at === '' || [q.at].flat().includes(F.at)) && (F.rare === '' || q.rare === +F.rare) && (tab === 'birds' || F.when === '' || q.when === F.when || (q.when === 'any' && ['day', 'night'].includes(F.when)))
    const pick = (k, label, l) => `<label>${label}<select data-f="${k}"><option value="">All</option>${l.map(([v, n]) => `<option value="${v}"${String(F[k]) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`
    const birds = BIRDS.filter(fits), groups = places.map((r) => [r, FISH.filter((f) => f.at === r.id && (!f.legend || save.legend || save.log[f.id]) && fits(f))]).filter(([, l]) => l.length), n = tab === 'birds' ? birds.length : groups.reduce((s, [, l]) => s + l.length, 0), on = Object.values(F).some((v) => v !== '')
    const e = ui.open(`${head('Catch log')}<nav><button data-t="fish" class="${tab === 'fish' ? 'on' : ''}">Fish, ${got} of ${FISH.length}</button><button data-t="birds" class="${tab === 'birds' ? 'on' : ''}">Birds, ${gb} of ${BIRDS.length}</button></nav>
      <div class="sift">${pick('got', 'Caught', [['yes', 'Caught'], ['no', 'Not yet']])}${pick('at', 'Where', places.map((r) => [r.id, r.name]))}${pick('rare', 'Rarity', RARITY.map((r, i) => [i, r.name]))}${tab === 'fish' ? pick('when', 'When', [['day', 'By day'], ['night', 'By night'], ['dawn', 'Only at dawn'], ['dusk', 'Only at dusk'], ['storm', 'In storms'], ['snow', 'In snow']]) : ''}<button class="btn plain small" data-clear ${on ? '' : 'disabled'}>Clear</button></div>` + (n ? '' : '<p>Nothing fits these filters. Clear one to see more.</p>') + (tab === 'birds' ? `<div class="fish">${birds.map((b) => { const n = save.birds[b.id]; return `<div>${pic(b.id, !n)}<b>${n ? b.name : 'Not caught yet'}</b>${rare(b.rare)}<small>${n ? `${b.note} Caught ${n}` : `Lives around ${b.at.map((r) => places.find((q) => q.id === r).name).join(' and ')}`}</small></div>` }).join('')}</div>`
      : groups.map(([r, l]) => `<h3>${r.name}</h3><div class="fish">${l.map((f) => { const c = save.log[f.id]; return `<div>${pic(f.id, !c)}<b>${c ? f.name : 'Not caught yet'}</b>${rare(f.rare)}<small>${c ? `Best ${c.best} cm, caught ${c.n}` : WHEN[f.when]}</small></div>` }).join('')}</div>`).join('')))
    ui.on(e, '[data-t]', (d) => ui.log(save, d.t)); ui.on(e, '[data-clear]', () => { for (const k in F) F[k] = ''; ui.log(save, tab) }); e.querySelectorAll('select').forEach((q) => (q.onchange = () => { const k = q.dataset.f; F[k] = q.value; ui.log(save, tab); $('sheet').querySelector(`[data-f=${k}]`)?.focus() }))
  },
  sift: { got: '', at: '', rare: '', when: '' },
  bagPanel(save, max, act, sel = -1) {
    const b = save.bag[sel], g = (k) => `${GEAR[k].level[save.gear[k]]} ${GEAR[k].name}`
    const e = ui.open(`${head(`Bag, ${save.bag.length} of ${max}`)}${save.bag.length ? `<div class="grid">${save.bag.map((q, i) => slot(q, i, i === sel)).join('')}</div>` : '<p>Nothing in here yet. Fish and birds you catch go in the bag, and Marlow takes them in trade.</p>'}
      ${b ? `<div class="gear"><div><b>${thing(b).name}${b.cm ? `, ${b.cm} cm` : ''}</b><small>${thing(b).note}</small></div><button class="btn plain" data-free>Let it go</button></div>` : save.bag.length ? '<p class="hint">Pick one to see more about it.</p>' : ''}
      <h3>Your things</h3><div class="things">${['rod', 'line', 'lure', 'bag', 'oars', 'coat'].map((k) => `<span>${g(k)}</span>`).join('')}${Object.keys(TOOLS).filter((k) => save.tools[k]).map((k) => `<span>${TOOLS[k].name}</span>`).join('')}${save.extras.crown ? '<span>Crown</span>' : ''}</div>`)
    ui.on(e, '[data-s]', (d) => { ui.keep = true; ui.bagPanel(save, max, act, +d.s) }); ui.on(e, '[data-free]', () => { act(sel); ui.bagPanel(save, max, act) })
  },
  // Marlow's store: everything is traded for fish; leftover value comes back as coins
  shop(save, act, close) {
    const goods = [...Object.entries(GEAR).map(([k, g]) => { const l = save.gear[k]; return { k, cost: g.cost[l], name: g.cost[l] ? `${g.level[l + 1]} ${g.name}` : `${g.level[l]} ${g.name}`, desc: g.desc, part: 'gear' } }), ...Object.entries(TOOLS).map(([k, g]) => ({ k, cost: save.tools[k] ? null : g.cost, name: g.name, desc: g.desc, part: 'tools' })), ...Object.entries(EXTRAS).map(([k, g]) => ({ k, cost: save.extras[k] ? null : g.cost, name: g.name, desc: g.desc, part: 'extras' }))]
    const all = save.bag.reduce((s, b) => s + b.price, 0), list = (p, t) => `<h3>${t}</h3>${goods.filter((g) => g.part === p).map((g) => `<div class="gear">${pics[g.k] ? pic(g.k) : ''}<div><b>${g.name}</b><small>${g.desc}</small></div>${g.cost ? `<button class="btn" data-g="${g.k}" ${all + save.coins >= g.cost ? '' : 'disabled'}>Trade for ${g.cost}</button>` : '<b class="own">Yours</b>'}</div>`).join('')}`
    const e = ui.open(`${head("Marlow's store")}<div class="gear first"><div><b>${save.bag.length ? `Your bag is worth ${all}` : 'Your bag is empty'}</b><small>You also have ${save.coins} coins. Pick something, then choose what to give for it.</small></div><button class="btn plain" id="sell" ${all ? '' : 'disabled'}>Sell it all</button></div>${list('gear', 'Fishing gear')}${list('tools', 'Slingshots and such')}${list('extras', 'Just for show')}`, close)
    e.querySelector('#sell').onclick = () => act('sell'); ui.on(e, '[data-g]', (d) => ui.trade(save, goods.find((g) => g.k === d.g), act, close))
  },
  trade(save, g, act, close, on = null, coins = 0) {
    if (!on) { on = new Set(); let need = g.cost; const l = save.bag.map((b, i) => [b.price, i]).sort((a, b) => a[0] - b[0]); for (const [p, i] of l) if (need > 0) { on.add(i); need -= p } for (const [p, i] of l) if (on.has(i) && -need >= p) { on.delete(i); need += p } coins = Math.max(0, need) } // start from a fair offer: the cheapest fish that cover it
    const sum = [...on].reduce((s, i) => s + save.bag[i].price, 0); coins = Math.min(save.coins, Math.max(0, g.cost - sum)); const total = sum + coins, ok = total >= g.cost, back = Math.max(0, sum - g.cost)
    const e = ui.open(`${head(g.name, true)}<p>${g.desc}. Marlow wants <b>${g.cost}</b> for it. Tap things to put them on the scale or take them off.</p><div class="grid">${save.bag.map((q, i) => slot(q, i, on.has(i), true)).join('') || '<p>Your bag is empty, so this one is coins only.</p>'}</div>
      <div class="gear scale"><div><b>${sum} from your bag${coins ? ` and ${coins} coins` : ''}</b><small>${ok ? (back ? `You get ${back} coins back` : 'That is a fair trade') : `${g.cost - total} short`}</small></div><button class="btn" id="deal" ${ok ? '' : 'disabled'}>Trade</button></div>`, close)
    ui.on(e, '[data-s]', (d) => { const i = +d.s; on.has(i) ? on.delete(i) : on.add(i); ui.keep = true; ui.trade(save, g, act, close, on) }); ui.on(e, '[data-back]', () => ui.shop(save, act, close)); e.querySelector('#deal').onclick = () => act('trade', g, [...on], coins, back)
  },
  card(q, { cm, isNew, best, full }, close) {
    ui.open(`${isNew ? '<span class="new">New for the log</span>' : ''}${pic(q.id)}<h2>${q.name}</h2><div class="cm">${rare(q.rare)} ${cm ? `${cm} cm${best && !isNew ? ', your biggest yet' : ''}` : ''}</div><p>${q.note}</p>${full ? '<p class="hint">Your bag is full, so this one swims free. Trade some fish to make room.</p>' : ''}<button class="btn" data-close>${full ? 'Let it go' : 'Into the bag'}</button>`, close, 'card')
  },
  prize(q, close) { ui.open(`<span class="new">${q.over}</span>${q.pic ? pic(q.pic) : ''}<h2>${q.name}</h2><p>${q.note}</p><button class="btn" data-close>Lovely</button>`, close, 'card') },
  // the notice board: d holds everything to show, act(what, value) does it
  today(d, act) {
    const min = (s) => (s < 45 ? 'now' : s < 90 ? 'in a minute' : `in ${Math.round(s / 60)} minutes`), bar = (a, b) => `<div class="meter" role="img" aria-label="${a} of ${b}"><i style="width:${Math.min(100, a / b * 100)}%"></i></div>`, days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
    const tabs = [['today', 'Today'], ['town', 'Town'], ['sets', 'Collections']], T = d.tab === 'town' ? 'town' : d.tab === 'sets' ? 'sets' : 'today', pin = (on, w, v = '') => `<button class="btn plain small" data-do="${w}" data-v="${v}">${on ? 'Stop showing' : 'Show me'}</button>`; let h
    if (T === 'today') {
      const sky = d.sky.map((f) => `<span><b>${{ dawn: 'Dawn', dusk: 'Dusk', storm: 'Storm', snow: 'Snow' }[f.what]}</b> ${f.at ? `at ${f.at} ` : 'here '}${min(f.in)}</span>`).join('')
      h = `<h3>What the neighbours need today</h3>${d.jobs.map((j) => `<div class="gear"><div><b>${j.title}</b><small>${j.paid ? `${j.name} is happy` : j.ready ? `Done. Go and see ${j.name}` : `${j.task}, for ${j.name}. ${j.pay} coins`}</small>${j.need > 1 && !j.paid ? bar(j.n, j.need) : ''}</div>${j.paid ? '<b class="own">Done</b>' : j.at || j.chest || j.ready ? pin(j.pin, 'job', j.i) : ''}</div>`).join('')}
        <p class="hint">${d.run > 0 ? `You have helped ${days(d.run)} in a row. ` : ''}${d.doneToday ? `Come back tomorrow for ${d.next} extra coins.` : d.next ? `Help someone today for ${d.next} extra coins.` : 'Help someone on two days in a row for extra coins.'} Everything counts by itself.</p>
        <h3>Fishing contest</h3><div class="gear"><div><b>${d.fest ? (d.fest.s === 'on' ? `On now at ${d.fest.at}` : `Starting at ${d.fest.at}`) : `The next one starts ${min(d.nextFest)}`}</b><small>${d.fest ? (d.fest.s === 'on' ? `Ends ${min(d.fest.left)}` : `Starts ${min(d.fest.left)}`) : 'Five minutes to land the biggest fish. It is held where most people are'}. Prizes are 80, 45 and 25 coins${d.wins ? `. You have won ${d.wins}` : ''}</small></div>${d.fest ? pin(false, 'fest') : ''}</div>
        <h3>Treasure</h3><div class="gear">${pic('scroll', !d.map && !d.gold)}<div><b>${d.gold ? 'A golden chest is waiting' : `${d.map} of ${PIECES} pieces of map`}</b><small>${d.gold ? 'The red mark on your map is where to dive' : 'Look for bubbles rising from the sea floor. Dive down and open the chest'}</small></div>${d.gold ? pin(d.goldPin, 'gold') : ''}</div>
        <h3>What is coming</h3><div class="things sky">${sky}</div>`
    } else if (T === 'town') {
      const o = order(d.town?.n || 0), n = d.town?.n || 0
      h = `<div class="gear first"><div><b>${o.name}</b><small>The town needs ${d.town?.need} ${o.ask}. Every catch from ${d.online ? 'every player' : 'you'} counts, and you keep the fish.</small>${bar(d.town?.got || 0, d.town?.need || 1)}<small>${d.town?.got || 0} of ${d.town?.need}. When it is filled: ${o.gives.charAt(0).toLowerCase() + o.gives.slice(1)}, and 60 coins for everyone here</small></div></div>
        <h3>What the town has built</h3>${TOWN.map((t, i) => `<div class="gear"><div><b>${t.gives}</b><small>${i < n ? `Thanks to: ${t.name}` : i === n ? 'Being worked on now' : 'Later'}</small></div>${i < n ? '<b class="own">Here</b>' : ''}</div>`).join('')}<div class="gear"><div><b>Leaderboard</b><small>Best haul, biggest fish and more</small></div><button class="btn plain small" data-do="board">Open</button></div>`
    } else h = `<p>Catch every kind of fish in one place, and something is yours to keep. The one legendary fish does not count.</p>${d.sets.map((s) => `<div class="gear"><div><b>${s.name}</b><small>${s.done ? `${s.prize}. Find it under ${s.where}` : `Gives you: ${s.prize}`}</small>${bar(s.got, s.all)}</div>${s.done ? '<b class="own">Yours</b>' : `<b class="of">${s.got} of ${s.all}</b>`}</div>`).join('')}<button class="btn plain small" data-do="log">Open the catch log</button>`
    ui.on(ui.open(`${head('Notice board')}<nav>${tabs.map(([k, n]) => `<button data-tab="${k}" class="${k === T ? 'on' : ''}">${n}</button>`).join('')}</nav>${h}`), '[data-tab],[data-do]', (q) => (q.tab ? act('tab', q.tab) : act(q.do, q.v)))
  },
  board(s, tab = 'score', online = true) {
    const T = { score: ['Best haul', (r) => `${r.v}`], big: ['Biggest fish', (r) => `${r.v} cm ${FBY[r.f]?.name || ''}`], kinds: ['Most kinds', (r) => `${r.v} of ${FISH.length}`], kos: ['Most knockouts', (r) => `${r.v}`] }, l = s?.[tab] || []
    const e = ui.open(`${head('Leaderboard')}<nav>${Object.entries(T).map(([k, [n]]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</nav>${l.length ? `<ol class="board">${l.map((r) => `<li class="${r.me ? 'me' : ''}"><i>${r.r}</i><b>${esc(r.n)}</b><span>${T[tab][1](r)}</span></li>`).join('')}</ol>` : `<p>${tab === 'kos' ? 'Nobody has been knocked out yet. Lovely.' : 'No scores yet. Catch something to be first.'}</p>`}${online ? '' : '<p class="hint">You are playing alone, so only your own scores are here.</p>'}`)
    e.dataset.kind = 'board'; ui.on(e, '[data-t]', (d) => ui.board(s, d.t, online))
  },
  menu(st, act) {
    const b = (k, t, s) => `<button data-m="${k}"><b>${t}</b><small>${s}</small></button>`
    ui.on(ui.open(`${head('Menu')}<div class="menu">${b('resume', 'Keep playing', 'Back to the water')}${b('today', 'Notice board', `Today's requests, contests, the town and collections`)}${b('style', 'Change your look', 'Clothes, hair, colours and name')}${b('log', 'Catch log', 'Every fish and bird so far')}${b('board', 'Leaderboard', 'Best haul, biggest fish and more')}${b('players', 'Players', st.online ? `${st.players + 1} here now` : 'You are playing alone')}${b('settings', 'Settings', 'Graphics, camera, sound and voice')}${b('report', 'Report a bug or an idea', 'Tell the people who make this')}${b('keys', 'Controls', 'What every button does')}${b('about', 'About and support', 'Privacy, rules, credits and contact')}</div>`), '[data-m]', (d) => act(d.m))
  },
  settings(st, act) {
    const pick = (k, t, s, l) => `<div class="gear"><div><b>${t}</b><small>${s}</small></div><div class="choice" role="group" aria-label="${t}">${l.map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${String(st[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(st[k]) === String(v)}">${n}</button>`).join('')}</div></div>`
    ui.on(ui.open(`${head('Settings', true)}<div class="gear first"><div><b>Graphics</b><small>How sharp and how full the picture is. Turn it down if the game stutters</small></div><button class="btn" data-k="graphics">Open</button></div>${pick('far', 'Camera distance', 'The mouse wheel changes it too', [[5, 'Close'], [7, 'Normal'], [10, 'Far']])}${pick('lock', 'Camera', st.lock ? 'Stays behind you and turns when you turn' : 'Goes where you drag it, whichever way you walk', [[true, 'Locked'], [false, 'Free roam']])}${pick('muted', 'Sound', 'Music, water and everything else', [[false, 'On'], [true, 'Off']])}${pick('chat', 'Chat window', 'What other players say', [[true, 'Show'], [false, 'Hide']])}${pick('voice', 'Voice chat', st.online ? 'Talk to players near you. Uses your microphone, and connects your device directly to theirs' : 'Needs other players. You are playing alone right now', [[true, 'On'], [false, 'Off']])}`), '[data-k],[data-back]', (d) => ('back' in d ? act('back') : act(d.k, d.v)))
  },
  graphics(g, act) {
    const pick = (k, t, s, l) => `<div class="gear"><div><b>${t}</b><small>${s}</small></div><div class="choice" role="group" aria-label="${t}">${l.map(([v, n]) => `<button data-k="${k}" data-v="${v}" class="${String(g[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(g[k]) === String(v)}">${n}</button>`).join('')}</div></div>`
    ui.on(ui.open(`${head('Graphics', true)}${pick('level', 'Quality', { auto: 'Starts high and turns itself down if your computer struggles', low: 'For older computers and phones', medium: 'A little softer, a good deal lighter', high: 'Everything on', ultra: 'Sharper than your screen needs. For strong graphics cards', own: 'Your own mix' }[g.level], [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Best']])}${pick('res', 'Sharpness', 'The biggest difference to speed', [[0.6, 'Soft'], [0.8, 'Medium'], [1, 'Sharp'], [1.4, 'Extra']])}${pick('shadow', 'Shadows', 'What the sun casts', [[0, 'Off'], [1024, 'Simple'], [2048, 'Fine'], [4096, 'Finest']])}${pick('grass', 'Grass', 'How thick it grows', [[0.25, 'Thin'], [0.6, 'Medium'], [1, 'Thick']])}${pick('sky', 'Rain and snow', 'How much of it falls', [[0.4, 'Light'], [0.7, 'Medium'], [1, 'Heavy']])}${pick('fps', 'Show the speed', 'Pictures drawn each second. 60 is smooth', [[true, 'Show'], [false, 'Hide']])}`), '[data-k],[data-back]', (d) => ('back' in d ? act('back') : act(d.k, d.v)))
  },
  players(list, st, act) { ui.on(ui.open(`${head('Players', true)}<p>${st.online ? 'Muting hides what someone says and turns their voice off, only for you.' : 'You are playing alone. When this game runs on a shared server, everyone there shows up here.'}</p><ol class="board"><li class="me"><b>${esc(st.name)}</b><span>You</span></li>${list.map((q) => `<li><b>${esc(q.name)}</b><button class="btn plain small" data-id="${q.id}">${q.muted ? 'Unmute' : 'Mute'}</button></li>`).join('')}</ol>`), '[data-id],[data-back]', (d) => ('back' in d ? act('back') : act(+d.id))) },
  keys() { const k = (a, b) => `<div><span>${a.split(' ').map((x) => `<kbd>${x}</kbd>`).join(' ')}</span><p>${b}</p></div>`; return ui.open(`${head('Controls', true)}${touch ? '<div class="keys"><div><p>Left thumb walks or steers. Right thumb looks around. The big button does whatever it says: hold it to reel. In deep water, hold Dive to go under and Jump to come up. Pick what you hold at the edge of the screen.</p></div></div>' : `<div class="keys">${k('W A S D', 'Walk, or steer a boat')}${k('Shift', 'Run')}${k('Space', 'Jump')}${k('Drag', 'Look around')}${k('E', 'Talk, cast, strike, open. Hold it to reel')}${k('F', 'Get in or out of a boat')}${k('Q', 'In the water: dive')}${k('Space', 'In the water: come up, or climb out')}${k('1 2 3 4 5', 'Pick what you hold. An empty place means empty hands')}${k('Hold', 'With a slingshot or harpoon: hold the mouse, drag to aim, let go to shoot')}${k('/', 'Chat. Enter works too')}${k('T', 'Hold to talk with your voice')}${k('C', 'Change your look')}${k('I', 'Bag')}${k('L', 'Catch log')}${k('J', 'Notice board: requests, contests, the town')}${k('Tab', 'Leaderboard')}${k('V', 'Lock or free the camera')}${k('G', 'Wave')}${k('M', 'Sound')}${k('Esc', 'Menu')}</div>`}`) },
  report(st, send) {
    const e = ui.open(`${head('Report a bug or an idea', true)}<form id="rep"><div class="choice" role="group" aria-label="Kind"><button type="button" data-k="bug" class="on">Something is broken</button><button type="button" data-k="idea">I have an idea</button></div><textarea maxlength="1500" rows="6" aria-label="Your message" placeholder="What happened, and what were you doing just before?"></textarea><p class="hint">${st.online ? 'This goes to the people running this server, with your player name and where you are standing.' : 'You are playing alone, so this is kept on this device. Copy it to send it to somebody.'}</p><button class="btn">${st.online ? 'Send' : 'Save and copy'}</button></form>`), ta = e.querySelector('textarea'); let kind = 'bug'
    e.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { kind = b.dataset.k; e.querySelectorAll('[data-k]').forEach((q) => q.classList.toggle('on', q === b)); ta.placeholder = kind === 'bug' ? 'What happened, and what were you doing just before?' : 'What would make this better?' }))
    e.querySelector('form').onsubmit = (v) => { v.preventDefault(); if (ta.value.trim()) send(kind, ta.value.trim()); else ta.focus() }; ta.focus(); return e
  },
}
const slot = (b, i, on, price) => { const t = thing(b); return `<button class="slot${on ? ' on' : ''}" data-s="${i}" style="--r:${RARITY[t.rare].col}" aria-pressed="${on}">${pic(b.id)}<b>${t.name}</b><small>${price ? `Worth ${b.price}` : b.cm ? `${b.cm} cm` : `Worth ${b.price}`}</small></button>` }

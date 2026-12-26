import './style.css'
import * as THREE from 'three'
import { R, V, Builder, T, angle, clamp, frame, lerp, offset, smooth } from './geo.js'
import { U, plain, thread } from './render.js'
import { load } from './assets.js'
import { G, GFX, P, at, cam, canvas, flat, fresh, me, persist, rr, save, scene, step as ahead } from './core.js'
import { WAY, addCollider, around, buildWorld, colliders, doors, fishable, ground, height, platformAt, region, regionAt, spots, watersAt } from './world.js'
import { animate, bird, fishMesh, idle, person, player, stand } from './actors.js'
import { BIRDS, COLLECT, DAY, FEST, FISH, GEAR, OPEN, PEOPLE, PIECES, RARITY, TOOLS, TOWN_PAY, bites, order, partOf, setOf } from './data.js'
import { OUTFITS, tidy } from './look.js'
import { one } from './assets.js'
import { esc, pics, thing, touch, ui } from './ui.js'
import { bubbles, buildSplash, ring, splash, updateSplash } from './splash.js'
import { boatNear, boats, buildBoats, grips, landing, sail, seatOf, setBoat, updateBoats } from './boats.js'
import { buildFlock, flock, shootDown, updateFlock, where } from './flock.js'
import { arrive, crowd, empty, heard, leave, muted, restyle, says, updateCrowd } from './crowd.js'
import { aimAt, fire, swing, updateShots } from './arms.js'
import { enter, exit, useIn } from './rooms.js'
import { closeStyle, openStyle, placeStyle, styling, tapBody } from './wardrobe.js'
import { heardVoice, hush, updateVoice, voice, voiceOff, voiceOn } from './voice.js'
import { connect, dawn, net } from './net.js'
import { ledge, move as walk, reset } from './move.js'
import { fillShoal, hideShoal, looks, shoal, near as fishNear, swimmer, updateShoal } from './shoal.js'
import { KINDS, bitesNow, buildWeather, drops, forecast, partAt, placeWeather, sunAt, updateWeather, wx } from './weather.js'
import { count, isReady, jobs, nextBonus, page, pay } from './daily.js'
import { buildTreasure, chestMarks, chestNear, chests, goldDir, openChest, updateTreasure } from './treasure.js'
import { boom, buildTown, unlock, updateTown } from './town.js'
import { drawMap, north } from './map.js'
import { bagSize, worth } from '../server/room.js'
import * as audio from './audio.js'
const { sfx } = audio

// ---------- scene ----------
try { await load(ui.loading, [OUTFITS[save.look.outfit].id]) } catch (e) { console.error(e); ui.failed(); await new Promise(() => {}) }
const world = buildWorld(scene); buildSplash(); buildBoats(); buildFlock(); buildWeather(); fillShoal(); buildTreasure(); buildTown(world.all)
const resize = () => { rr.resize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 0.8 ? 64 : 50; cam.updateProjectionMatrix() }
addEventListener('resize', resize); resize()

me.a = await player(save.look); scene.add(me.a.root)
const START = offset(region.harbor.dir, 1.6, 23.9)
P.dir.copy(START); P.h = ground(P.dir).h; P.face.copy(frame(P.dir).Z)
const camF = P.face.clone(); let pitch = 0.27, zoom = save.zoom, aimUp = 0.05

const npcs = PEOPLE.map((d, i) => {
  const dir = offset(region[d.region].dir, ...d.at), a = person(d.id), g = ground(dir).h, f = frame(dir)
  const home = f.Z.clone().multiplyScalar(Math.cos(d.yaw)).addScaledVector(f.X, Math.sin(d.yaw)); stand(a.root, dir, R + g, home); world.all.add(a.root)
  const mark = new THREE.Mesh(new Builder().add('taper', 0xe4503f, T(0, 0.3, 0, Math.PI, 0, 0, 0.1, 0.36, 0.1)).add('ball', 0xe4503f, T(0, 0, 0, 0, 0, 0, 0.09)).build(), plain); mark.position.y = 2.2; a.root.add(mark)
  addCollider({ d: dir, r: 0.4 }); return { ...d, i, dir, a, home, face: home.clone(), h: g, mark }
})

// float, line, aim ring
const bob = new THREE.Mesh(new Builder().add('sph', (p) => p.y > 0 ? 0xe4503f : 0xffffff, T(0, 0.03, 0, 0, 0, 0, 0.12)).add('cyl', 0x2b2f4d, T(0, 0.19, 0, 0, 0, 0, 0.015, 0.14, 0.015)).build(), plain); bob.visible = false; scene.add(bob)
const aimOk = new THREE.Mesh(new Builder().add('tor', 0xffffff, T(0, 0, 0, Math.PI / 2, 0, 0, 0.42), { glow: true }).build(), plain), aimNo = new THREE.Mesh(new Builder().add('box', 0xe4503f, T(0, 0, 0, 0, 0.785, 0, 0.8, 0.06, 0.14)).add('box', 0xe4503f, T(0, 0, 0, 0, -0.785, 0, 0.8, 0.06, 0.14)).build(), plain); scene.add(aimOk, aimNo)
const LN = 18, ribbon = () => { const g = new THREE.BufferGeometry(), p = new Float32Array(LN * 6), li = []; for (let i = 0; i < LN - 1; i++) li.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(LN * 6).fill(0.5), 3)); g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(LN * 6).fill(0.98), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(LN * 4), 2)); g.setIndex(li); const m = new THREE.Mesh(g, thread); m.frustumCulled = false; m.visible = false; m.layers.set(1); scene.add(m); return m }
const line = ribbon()
await rr.warm(scene, cam)

// the fish that comes for your bait
const hunter = swimmer(); let hunt = V()

// ---------- input ----------
const keys = {}, move = { x: 0, y: 0 }; let hold = false, pressed = false, alt = false, jumpReq = 0, started = false
const press = () => { if (!hold) pressed = true; hold = true }, release = () => { hold = false }
const busy = () => !started || G.mode === 'talk' || ui.panel || ui.chatting
const TAKE = ['rod', 'sling', 'harpoon', 'paddle'], SLOTS = 5
const slots = () => { const l = TAKE.filter((t) => t === 'rod' || save.tools[t]); return Array.from({ length: SLOTS }, (_, i) => l[i] || null) }, inSea = () => G.mode === 'walk' && P.swim
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return
  if (e.repeat) { if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); return }
  if (ui.advance && ['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); return ui.advance() }
  if (e.code === 'Tab') { e.preventDefault(); if (styling()) return; return ui.$('sheet').dataset.kind === 'board' && ui.panel ? ui.close() : started && (ui.panel ? (ui.close(), go('board')) : go('board')) }
  if (ui.panel) { if (['Escape', 'KeyE'].includes(e.code)) { e.preventDefault(); ui.close() } return }
  if (styling()) { if (['Escape', 'KeyC'].includes(e.code)) closeStyle(); return }
  keys[e.code] = true
  if (!started) return
  if (e.code === 'KeyE') press()
  if (e.code === 'KeyF') alt = true
  if (e.code === 'Space') { e.preventDefault(); if (G.fishing()) press(); else jumpReq = 0.12 }
  if (e.code === 'KeyM') toggleSound()
  if (e.code === 'KeyV') lockCamera(!save.lock)
  if (e.code === 'Enter' || e.key === '/') { e.preventDefault(); return openChat() }
  if (e.code === 'KeyT') talkKey(true)
  if (e.code === 'Escape' && (G.fishing() || G.mode === 'aim')) return G.stop()
  if (G.mode !== 'walk') return
  const open = { KeyL: 'log', KeyI: 'bag', KeyB: 'board', KeyC: 'style', KeyJ: 'today', Escape: 'menu' }[e.code]; if (open) return go(open)
  if (e.code === 'KeyG' && !P.boat && !P.swim) { P.wave = 2; sfx.hey(save.look.gender) }
  const n = +e.code.slice(5) - 1; if (e.code.startsWith('Digit') && n >= 0 && n < SLOTS) wield(slots()[n] || 'none')
})
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyT') talkKey(false); if (e.code === 'KeyE' || e.code === 'Space') release() })
const letGo = () => { talkKey(false); sink = false; for (const k in keys) keys[k] = false; release(); stick = look = null; move.x = move.y = 0; ui.stick(null) }
addEventListener('blur', letGo)
let stick = null, look = null, sink = false
const turnView = (dx, dy) => {
  if (G.mode === 'aim') { camF.applyAxisAngle(P.dir, -dx * 0.0035); aimUp = clamp(aimUp - dy * 0.003, -0.5, 1.25) }
  else if (G.mode === 'style') P.face.applyAxisAngle(P.dir, dx * 0.012)
  else if (G.mode === 'charge') { camF.applyAxisAngle(P.dir, -dx * 0.005); P.face.applyAxisAngle(P.dir, -dx * 0.005) } // aiming the cast
  else { if (G.fishing() && !G.free) { G.free = true; pitch = 0.5 } camF.applyAxisAngle(P.dir, -dx * 0.006); pitch = clamp(pitch + dy * 0.004, P.under ? -0.9 : 0.02, 1.15); if (save.lock) lookT = 1.2 }
}
let lookT = 0, tapped = null
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
  if (document.activeElement?.closest?.('input, textarea')) document.activeElement.blur()
  if (busy()) return
  tapped = { x: e.clientX, y: e.clientY }
  if (G.mode === 'style') { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return }
  if (e.pointerType === 'mouse') { if (G.fishing()) { if (e.button === 0 && (G.mode === 'bite' || G.mode === 'reel')) press(); look = { id: e.pointerId, x: e.clientX, y: e.clientY } } else if (e.button === 0 && !P.swim && save.item !== 'none' && G.mode === 'walk' && save.item !== 'rod' && !P.room) { press(); G.byMouse = true; look = { id: e.pointerId, x: e.clientX, y: e.clientY } } else look = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  else if (G.mode === 'reel' && e.clientX >= innerWidth * 0.4) { press(); look = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  else if (!stick && e.clientX < innerWidth * 0.5) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; ui.stick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 }) }
  else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }
})
addEventListener('pointermove', (e) => {
  if (stick?.id === e.pointerId) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), k = l > 46 ? 46 / l : 1; dx *= k; dy *= k; move.x = dx / 46; move.y = -dy / 46; ui.stick({ x: stick.x, y: stick.y, dx, dy }) }
  if (look?.id === e.pointerId) { turnView(e.clientX - look.x, e.clientY - look.y); look.x = e.clientX; look.y = e.clientY }
  else if (G.mode === 'aim' && e.pointerType === 'mouse' && !G.byMouse) turnView(e.movementX, e.movementY)
})
const up = (e) => {
  if (G.mode === 'style' && tapped && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 6) { const y0 = at(P.dir, P.h).project(cam).y, y1 = at(P.dir, P.h + 2).project(cam).y, y = ((1 - (e.clientY / innerHeight) * 2) - y0) / (y1 - y0) * 2; if (y > -0.1 && y < 2.4 && Math.abs(e.clientX / innerWidth - 0.5 - at(P.dir, P.h + 1).project(cam).x / 2) * cam.aspect < 0.25) tapBody(y) }
  if (G.mode === 'wait' && e.type === 'pointerup' && e.target === canvas && tapped && e.button === 0 && e.pointerType === 'mouse' && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 5) pressed = true // a click, not a drag: reel in
  if (stick?.id === e.pointerId) { stick = null; move.x = move.y = 0; ui.stick(null) } if (look?.id === e.pointerId) look = null; if ((e.pointerType === 'mouse' && !keys.KeyE) || (e.target === canvas && G.mode === 'reel')) release(); if (!hold) G.byMouse = false
}
addEventListener('pointerup', up); addEventListener('pointercancel', up)
canvas.addEventListener('wheel', (e) => { save.zoom = zoom = clamp(zoom + e.deltaY * 0.004, 3.4, 14) }, { passive: true })
const act = ui.$('act'), jump = ui.$('jump')
act.addEventListener('pointerdown', (e) => { act.setPointerCapture(e.pointerId); if (busy()) return; press(); if (save.item !== 'rod') look = { id: e.pointerId, x: e.clientX, y: e.clientY } }); for (const t of ['pointerup', 'pointercancel']) act.addEventListener(t, release)
jump.addEventListener('pointerdown', (e) => { jump.setPointerCapture(e.pointerId); if (!busy()) { jumpReq = 0.12; keys.Space = true } }); for (const t of ['pointerup', 'pointercancel']) jump.addEventListener(t, () => (keys.Space = false))
ui.$('alt').addEventListener('pointerdown', (e) => { ui.$('alt').setPointerCapture(e.pointerId); if (busy()) return; if (ui.$('alt').textContent === 'Dive') sink = true; else alt = true }); for (const t of ['pointerup', 'pointercancel']) ui.$('alt').addEventListener(t, () => (sink = false))
addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, textarea')) e.preventDefault() })
function toggleSound(v = !save.muted) { save.muted = v; audio.setMuted(v); persist() }
function lockCamera(v) { save.lock = v; persist(); ui.toast(v ? 'Camera locked behind you' : 'Camera free. Drag to look around') }
ui.$('quest').onclick = () => go('today'); ui.$('fest').onclick = () => { G.pin = 'fest'; hud() }; ui.$('bmenu').onclick = () => go('menu'); ui.$('bbag').onclick = () => go('bag'); ui.$('bchat').onclick = () => (ui.chatting ? ui.chat(false) : openChat())
// voice: the microphone button starts it, then turns your microphone on and off; holding T talks only while held
const voiceIcon = () => { const b = ui.$('bvoice'), on = voice.on && !voice.quiet; b.innerHTML = on ? ui.ico.mic : ui.ico.mute; b.classList.toggle('live', on); b.title = voice.on ? 'Click to turn your microphone on or off. Hold T to talk' : 'Voice chat with players near you'; b.setAttribute('aria-label', on ? 'Microphone on' : 'Microphone off') }
let asking = false
async function startVoice(quiet) { if (asking || voice.on) return voice.on; asking = true; const why = await voiceOn(); asking = false; if (why) ui.toast(why, 4500); else { hush(!!quiet); ui.toast(quiet ? 'Voice is on. Hold T while you talk' : 'Your microphone is on. Players near you can hear you', 3600) } voiceIcon(); return voice.on }
ui.$('bvoice').onclick = () => { if (!voice.on) return startVoice(false); hush(!voice.quiet); voiceIcon() }
let talking = false; async function talkKey(on) { if (on === talking) return; talking = on; if (!voice.on) { if (on) await startVoice(true); if (!voice.on) return } if (on || talked) { talked = on; hush(!talking); voiceIcon() } } let talked = false
audio.setMuted(save.muted); voiceIcon()

// ---------- chat ----------
function openChat() { if (!started || G.mode === 'title') return; if (!save.chat) { save.chat = true; ui.$('chat').hidden = false } letGo(); ui.chat(true) }
ui.$('say').onsubmit = (e) => { e.preventDefault(); const x = ui.$('say').firstElementChild.value.trim(); if (x) net.send({ t: 'chat', x }); ui.chat(false) }
ui.$('say').firstElementChild.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); ui.chat(false) } }
// clicking anywhere else puts the chat away. It used to stay open unseen, and then you could not walk
ui.$('say').addEventListener('focusout', (e) => { if (!ui.$('say').contains(e.relatedTarget)) setTimeout(() => { if (ui.chatting && !ui.$('say').contains(document.activeElement) && document.hasFocus()) ui.chat(false) }, 0) })

// ---------- the shared world ----------
const nameOf = (id) => (id === net.id ? 'You' : crowd.get(id)?.name || 'Someone')
let scores = null, tellBirds = 0
Object.assign(net.on, {
  welcome(m) { empty(); for (const q of m.players) arrive(q); m.boats.forEach((b, i) => { if (b[0] || boats[i] !== P.last) setBoat(i, b, true); else boats[i].seats = b[2] }); m.birds.forEach((t, i) => { if (flock[i]) flock[i].back = t }); P.hp = 100; G.town = m.town; unlock(m.town?.n || 0); G.fest = m.fest; festCall = ''; if (P.boat) leaveBoat(true); if (m.name !== save.name && net.online) ui.line('', `You are ${m.name} here`, 'news') },
  join(m) { arrive(m); ui.line('', `${m.n} arrived`, 'news') }, left(m) { const q = crowd.get(m.id); if (q) ui.line('', `${q.name} left`, 'news'); leave(m.id) },
  s(m) { for (const p of m.p) if (p[0] !== net.id) heard(p); for (const [i, d, f, v] of m.b) { const b = boats[i]; if (!(P.boat === b && P.seat === 0)) { b.to = { dir: V(...d), face: V(...f) }; if (v != null) b.v = v } } },
  look(m) { if (m.id !== net.id) restyle(m.id, m.l, m.n); else net.name = m.n },
  chat(m) { if (muted.has(m.id)) return; if (save.chat) ui.line(m.id === net.id ? net.name : m.n, m.x); if (m.id !== net.id) { says(m.id, m.x); sfx.ui() } },
  note(m) { ui.toast(m.x) }, thanks() { ui.toast('Thank you. It has been sent', 3200) }, full() { ui.toast('That server is full, so you are playing alone', 5000) },
  hp(m) { if (m.id !== net.id) { const q = crowd.get(m.id); if (q) q.hp = m.hp; return } if (m.hp < P.hp) { ui.hurt(); sfx.hurt(); if (touch) navigator.vibrate?.(80) } P.hp = m.hp },
  ko(m) { const hit = crowd.get(m.id); if (hit) { hit.hp = 0; hit.mode = 'down' } sfx.ko(); ui.line('', m.id === net.id ? `${nameOf(m.by)} knocked you out` : `${nameOf(m.by)} knocked out ${nameOf(m.id)}`, 'news'); if (m.id === net.id) { if (ui.panel) ui.close(); if (styling()) closeStyle(); if (ui.chatting) ui.chat(false); ui.dim(false); G.stop(); if (P.boat) leaveBoat(true); P.vel.set(0, 0, 0); G.mode = 'down'; ui.toast('Knocked out. You will wake up at the quay', 3200) } },
  up(m) { const q = crowd.get(m.id); if (q) q.hp = 100; if (m.id === net.id) { P.hp = 100; fade(() => { G.mode = 'walk'; put(START); step(1 / 60); camera(0, true) }); ui.toast('Nobody can hurt you for a few seconds') } },
  boat(m) { setBoat(m.i, m.b); const b = boats[m.i], s = b.seats.indexOf(net.id); if (s >= 0) { if (P.boat !== b) { P.boat = P.last = b; reset(); camF.copy(b.face); if (s === 0) b.to = null; sfx.splash(); splash(b.dir, 8, 0.7); ui.toast(s ? 'You are along for the ride' : touch ? 'Steer with your left thumb' : 'W and S to row, A and D to steer') } P.seat = s } else if (P.boat === b) leaveBoat(true) },
  shot(m) { const o = V(...m.o); if (o.distanceTo(at(P.dir)) < 110 && !P.room) fire(m.w, o, V(...m.v), false) },
  bird(m) { const b = flock[m.i]; if (!b) return; shootDown(m.i, m.back, G.now); if (m.by === net.id) bagBird(b.kind) },
  news(m) { const f = FISH.find((q) => q.id === m.f); if (m.id !== net.id) ui.line(m.n, `landed ${f.name}, ${m.cm} cm`, 'news') }, scores(m) { scores = m; const e = ui.$('sheet'); if (!e.hidden && e.dataset.kind === 'board') ui.board(m, e.querySelector('nav .on').dataset.t, net.online) },
  fest(m) {
    const was = G.fest?.s, name = region[m.at]?.name; G.fest = m; if (m.s === 'soon' && was !== 'soon') { ui.line('', `Fishing contest at ${name} in one minute`, 'news'); ui.toast('A fishing contest starts in one minute', 4200); sfx.bite() }
    if (m.s === 'on' && was !== 'on') { ui.line('', `The contest at ${name} has started`, 'news'); ui.toast('The contest has started!', 3600); sfx.win(false) }
    if (m.s === 'end') { const r = m.me?.r, won = r ? FEST.prize[r - 1] || FEST.rest : 0, top = m.top[0]; G.festGone = net.now() + 12; if (G.pin === 'fest') G.pin = null; if (won) { save.coins += won; if (r === 1) save.wins++; sfx.win(r < 4); ui.toast(r === 1 ? `You won the contest! ${won} coins` : `You came ${ORD(r)} in the contest. ${won} coins`, 6000); persist(); hud() } else ui.toast(top ? `The contest is over. ${top.n} won with ${top.cm} cm` : 'The contest is over', 4000); if (top) ui.line('', `${top.id === net.id ? net.name : top.n} won the contest with ${top.cm} cm`, 'news') }
  },
  town(m) {
    G.town = { n: m.n, got: m.got, need: m.need }; if (m.done == null) return; const o = order(m.done); unlock(m.n); save.coins += TOWN_PAY; sfx.win(true); ui.line('', `The town order is filled: ${o.name}`, 'news'); ui.toast(`The town order is filled! ${o.gives}, and ${TOWN_PAY} coins for you`, 6500); boom(m.n * 77 + 5); persist(); hud()
  },
  boom(m) { boom(m.seed); if (m.by !== net.id) ui.line('', `${m.n} set off the fireworks`, 'news') },
  voice(m) { const q = crowd.get(m.id); if (q) q.voice = m.on }, rtc: heardVoice,
  lost() { empty(); if (voice.on) { voiceOff(false); voiceIcon() } ui.toast('Lost the connection. You are playing alone until it is back', 4500) }, back() { ui.toast('Back with everyone else') },
})
let sentT = 0, sentAt = '', still = 0
function tellWorld(dt) { // where you are, twelve times a second, and only when something changed
  if ((sentT += dt) < 0.083 || !net.id) return; sentT = 0; const r = (v) => v.toArray().map((x) => +x.toFixed(5)), b = P.boat
  const m = { t: 'p', d: r(P.dir), f: r(P.face).map((x) => +x.toFixed(2)), h: +P.h.toFixed(2), m: P.pose, k: +P.k.toFixed(2), i: G.mode === 'style' ? 'none' : save.item, b: b ? b.i : -1, r: P.room?.id || '', s: +P.speed.toFixed(1), a: P.air ? 1 : 0, c: save.gear.coat }, j = JSON.stringify(m)
  if (j !== sentAt || (still += 1) > 24) { sentAt = j; still = 0; net.send(m) } if (b && P.seat === 0) net.send({ t: 'sail', i: b.i, d: r(b.dir), f: r(b.face), v: +b.v.toFixed(1) })
}
function put(d) { if (P.room) leaveRoom(); P.dir.copy(d); P.h = ground(d).h; reset(); camF.copy(P.face); flat(camF, P.dir); if (P.h < -1.02) { P.swim = true; P.h = -1.12 } }

// ---------- quests ----------
const Q = (id) => (save.quests[id] ??= { s: 'new', n: 0 }), questers = npcs.filter((n) => n.quest), tracked = () => questers.find((n) => Q(n.id).s !== 'done')
function hud() {
  ui.coins(save.coins); ui.bag(save.bag.length, bagSize(save.gear)); ui.belt(slots().map((id) => id && { id, name: TOOLS[id]?.name || 'Fishing rod' }), save.item, wield); const n = tracked()
  if (n) { const q = Q(n.id); ui.quest(q.s === 'new' ? `Meet ${n.name}` : q.s === 'ready' ? `Back to ${n.name}` : n.quest.title, q.s === 'new' ? region[n.region].name : q.s === 'ready' ? 'Hand over the catch' : n.quest.task + (n.quest.count > 1 ? `, ${q.n} of ${n.quest.count}` : '')) }
  else if (!save.legend) ui.quest('Word at the quay', 'Marlow wants to see you')
  else if (!save.log.moonjaw) ui.quest('Old Moonjaw', 'Fish Pelican Quay by night')
  else if (jobs().some(isReady)) { const j = jobs().find(isReady); ui.quest(`Back to ${j.name}`, j.title) }
  else { const c = FISH.filter((f) => save.log[f.id]).length; ui.quest(c === FISH.length ? 'Every fish found' : 'Fill the catch log', `${c} of ${FISH.length} kinds caught`) }
  for (const m of npcs) m.mark.visible = jobs().some((j) => j.who === m.id && isReady(j)) || (m.quest ? Q(m.id).s === 'ready' || (Q(m.id).s === 'new' && m === n) : !n && !save.legend)
  const pin = pinned(); if (pin) ui.quest(pin.title, pin.task)
}
// something from the notice board you asked the arrow to show: 'gold', 'fest', 'town' or a daily request by number
function pinned() {
  const p = G.pin; if (p == null) return null
  if (p === 'gold') { const d = goldDir(); if (d) return { d, title: 'Golden chest', task: 'Dive where the arrow leads' } }
  if (p === 'fest' && G.fest && G.fest.s !== 'end') return { d: region[G.fest.at].dir, title: 'Fishing contest', task: region[G.fest.at].name }
  if (typeof p === 'number') { const j = jobs()[p], d = page(); if (!d.paid[p]) { const who = npcs.find((n) => n.id === j.who); if (isReady(j)) return { d: who.dir, title: `Back to ${j.name}`, task: j.title }; return { d: j.at ? region[j.at].dir : j.chest ? chests.reduce((a, b) => (angle(b.d, P.dir) < angle(a.d, P.dir) ? b : a)).d : null, title: j.title, task: j.task + (j.need > 1 ? `, ${d.n[p]} of ${j.need}` : '') } } }
  G.pin = null; return null
}
// the regions form a chain, so the arrow leads along land instead of across the bay
const CHAIN = ['tropic', 'harbor', 'lake', 'frost'], STOPS = { harbor: region.harbor.dir, lake: npcs[2].dir }
function goal() {
  let d = target(); if (!d) return null; if (!CHAIN.includes(regionAt(d).id)) return d
  const a = Math.max(0, CHAIN.indexOf(CHAIN.includes(regionAt(P.dir).id) ? regionAt(P.dir).id : 'harbor')), b = CHAIN.indexOf(regionAt(d).id), lost = !CHAIN.includes(regionAt(P.dir).id)
  if (lost) return b === 1 ? d : STOPS.harbor
  if (CHAIN[a] === 'lake' && b < a && angle(P.dir, STOPS.harbor) > angle(STOPS.lake, STOPS.harbor) + 0.03) return STOPS.lake // round the bay, past Bram's camp
  if (Math.abs(b - a) > 1) d = STOPS[CHAIN[a + Math.sign(b - a)]]
  const crossing = (a === 0 && b > 0) || (a > 0 && b === 0 && a === 1); return crossing && angle(P.dir, d) > angle(WAY, d) - 0.02 && angle(P.dir, WAY) * R > 5 ? WAY : d
}
function target() { const pin = pinned(); if (pin) return pin.d; const n = tracked(); if (n) { const q = Q(n.id); if (q.s === 'on') return n.quest.need === 'any' ? offset(region.harbor.dir, 1.5, 20) : region[n.region].dir; return n.dir } if (!save.legend) return npcs[0].dir; if (!save.log.moonjaw) return offset(region.harbor.dir, 1.5, 22); const j = jobs().find(isReady); return j ? npcs.find((q) => q.id === j.who).dir : null }
const ORD = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')
function tally(e) { const l = count(e); for (const j of l) setTimeout(() => ui.toast(`Today's request is done. Go and see ${j.name}`, 3800), 900); if (l.length) sfx.coin() }
// finished every fish of one place? Returns the prizes you have just earned
function finish() { const out = []; for (const id in COLLECT) if (!save.sets[id] && setOf(id).every((f) => save.log[f.id])) { save.sets[id] = 1; out.push({ over: 'Collection complete', name: COLLECT[id].name, note: `You have caught every fish of ${id === 'open' ? OPEN.name : region[id].name}. This is yours now. Find it under ${COLLECT[id].where}.`, pic: id === 'fen' ? 't_frog' : null }) } return out }
function prizes(l, done) { if (!l.length) return done(); pause(() => { sfx.win(true); ui.prize(l[0], () => prizes(l.slice(1), done)) }) }
function caught(f) { for (const n of questers) { const q = Q(n.id); if (q.s === 'on' && (n.quest.need === 'any' || n.quest.need === f.id)) { q.n++; if (q.n >= n.quest.count) { q.s = 'ready'; setTimeout(() => ui.toast(`${n.name} will want to see this`), 300) } } } }

// ---------- game ----------
// modes: title | walk | talk | style | charge | fly | wait | bite | reel | show | aim | swing | down | drown | ashore
G.fishing = () => ['charge', 'fly', 'wait', 'bite', 'reel'].includes(G.mode)
G.stop = () => { G.mode = 'walk'; hold = false; G.free = false; bob.visible = line.visible = false; hunter.show(false); ui.power(null); ui.fight(null); ui.bang(null); ui.aim(false); U.uBob.value.w = 0; camK = 0.25 }
function wield(id) { if (G.mode !== 'walk' || (id !== 'rod' && id !== 'none' && !save.tools[id])) return; save.item = id; me.a.take(id); sfx.ui(); persist(); hud() }
const pause = (f) => { G.mode = 'talk'; P.vel.set(0, 0, 0); P.speed = 0; letGo(); f() }, resume = () => { if (G.mode === 'talk') { G.mode = 'walk'; camK = 0.1 } }
const state = () => ({ far: zoom < 6 ? 5 : zoom < 8.6 ? 7 : 10, gfx: save.gfx, today: page().paid.filter(Boolean).length, online: net.online, players: crowd.size, name: net.name || save.name, lock: save.lock, muted: save.muted, chat: save.chat, voice: voice.on })
function go(what) { // every panel and the editor
  if (!started || !['walk', 'talk'].includes(G.mode)) return; if (ui.chatting) ui.chat(false); sfx.ui(); letGo(); const back = () => go('menu')
  if (what === 'menu') ui.menu(state(), go)
  if (what === 'log') ui.log(save)
  if (what === 'today' || what === 'town') notice(what)
  if (what === 'graphics') { const show = () => ui.graphics(save.gfx, (k, v) => { if (k === 'back') return go('settings'); picture(k, v); ui.keep = true; show() }); show() }
  if (what === 'resume') return ui.close()
  if (what === 'bag') ui.bagPanel(save, bagSize(save.gear), (i) => { save.bag.splice(i, 1); if (P.room == null && height(P.dir) < 0) splash(P.dir, 8, 0.6); persist(); hud() })
  if (what === 'board') { net.send({ t: 'scores' }); ui.board(scores, 'score', net.online) }
  if (what === 'about') ui.about('credits', back)
  if (what === 'keys') ui.on(ui.keys(), '[data-back]', back)
  if (what === 'players') { const list = () => [...crowd.values()].map((q) => ({ id: q.id, name: q.name, muted: muted.has(q.id) })), show = () => ui.players(list(), state(), (id) => { if (id === 'back') return back(); muted.has(id) ? muted.delete(id) : muted.add(id); show() }); show() }
  if (what === 'settings') { const show = () => ui.settings(state(), async (k, v) => { if (k === 'back') return back(); if (k === 'graphics') return go('graphics'); if (k === 'far') { save.zoom = zoom = +v; persist(); return show() } v = v === 'true'; if (k === 'lock') save.lock = v; if (k === 'muted') toggleSound(v); if (k === 'chat') { save.chat = v; ui.$('chat').hidden = !v } if (k === 'voice') { if (v && !voice.on) await startVoice(false); else if (!v && voice.on) voiceOff(); voiceIcon() } persist(); if (ui.panel) show() }); show() }
  if (what === 'report') { const e = ui.report(state(), async (k, x) => { const about = `${P.room ? P.room.def.name : regionAt(P.dir).name}, ${innerWidth}x${innerHeight}, ${touch ? 'touch' : 'mouse'}`; if (net.online) { net.send({ t: 'report', k, x, about }); ui.close() } else { try { const l = JSON.parse(localStorage.getItem('small-fry-reports')) || []; l.push({ at: new Date().toISOString(), kind: k, text: x, about }); localStorage.setItem('small-fry-reports', JSON.stringify(l.slice(-50))) } catch { /* private mode */ } let ok = false; try { await navigator.clipboard.writeText(`${k === 'idea' ? 'Idea' : 'Bug'}: ${x}\n(${about})`); ok = true } catch { /* no clipboard here */ } ui.close(); ui.toast(ok ? 'Saved and copied. Paste it wherever you like' : 'Saved on this device', 3600) } }); ui.on(e, '[data-back]', back) }
  if (what === 'style') { if (ui.panel) ui.close(); if (P.boat) return ui.toast('Get out of the boat first'); if (P.swim) return ui.toast('Get out of the water first'); G.mode = 'style'; P.vel.set(0, 0, 0); P.speed = 0; P.face.copy(camF).negate(); flat(P.face, P.dir); if (P.room) P.face.copy(P.room.Z); camK = 0.2; ui.prompt(''); ui.prompt2(''); document.body.classList.add('styling'); openStyle(() => { if (G.mode === 'style') G.mode = 'walk'; camK = 0.15; document.body.classList.remove('styling'); letGo(); if (ui.chatting) ui.chat(false); canvas.focus({ preventScroll: true }) }) }
}
// the notice board: today's requests, the town and your collections
function notice(tab = 'today') {
  const d = page(), here = P.dir.clone(), at = (id) => (id === 'open' ? OPEN.name : region[id].name), F = G.fest && G.fest.s !== 'end' ? G.fest : null, k = Math.floor((net.now() - FEST.first) / FEST.every) + 1
  ui.today({ tab, jobs: jobs().map((j) => ({ ...j, n: d.n[j.i], paid: d.paid[j.i], ready: isReady(j), pin: G.pin === j.i })), run: save.streak.n, doneToday: save.streak.last === d.day, next: nextBonus(), fest: F && { s: F.s, at: at(F.at), left: Math.max(0, (F.s === 'on' ? F.end : F.start) - net.now()) }, nextFest: Math.max(0, FEST.first + k * FEST.every - net.now()), wins: save.wins, town: G.town, online: net.online,
    map: save.map, gold: save.gold != null, goldPin: G.pin === 'gold', golds: save.golds, sky: forecast(here, G.now).map((f) => ({ ...f, at: f.at && at(f.at) })), sets: Object.entries(COLLECT).map(([id, c]) => { const l = setOf(id); return { id, name: at(id), prize: c.name, where: c.where, got: l.filter((f) => save.log[f.id]).length, all: l.length, done: !!save.sets[id] } }) },
  (what, v) => { if (what === 'tab') return notice(v); if (what === 'log') return go('log'); if (what === 'board') return go('board'); G.pin = what === 'job' ? (G.pin === +v ? null : +v) : G.pin === what ? null : what; hud(); if (G.pin != null) { ui.close(); ui.toast('Follow the arrow', 2200) } else notice(tab) })
}
// picture settings: a level sets everything, changing one thing makes it your own mix
function picture(k, v) { const g = save.gfx; if (k === 'level') { g.level = v; Object.assign(g, GFX[v === 'auto' ? 'high' : v]) } else if (k === 'fps') g.fps = v === 'true'; else { g[k] = +v; g.level = Object.keys(GFX).find((q) => ['res', 'shadow', 'grass', 'sky'].every((x) => GFX[q][x] === g[x])) || 'own' } applyPicture(); persist() }
function applyPicture() { const g = save.gfx; rr.sharp = g.res; rr.quality = 1; rr.shadows(g.shadow); world.lush(g.grass); drops(g.sky); ui.fps(g.fps ? '' : null); perf.done = g.level !== 'auto'; perf.n = perf.sum = perf.prev = 0; resize() }
function talk(n) {
  G.mode = 'talk'; G.who = n; G.view = null; camK = 0; P.vel.set(0, 0, 0); P.face.copy(n.dir).sub(P.dir); hold = false
  const q = n.quest && Q(n.id), j = jobs().find((x) => x.who === n.id && !page().paid[x.i]); let lines, after = () => {}
  if (j && isReady(j)) { lines = j.done; after = () => { const r = pay(j); sfx.win(true); ui.toast(`${n.name} gave you ${r.coins} coins${r.bonus ? `, and ${r.bonus} more for ${r.run} days in a row` : ''}`, 4600); if (G.pin === j.i) G.pin = null } }
  else if (n.shop) {
    lines = j && !told.has(j.i) ? [...n.hello, j.ask, `${j.task}. There are ${j.pay} coins in it.`] : n.hello; if (j) told.add(j.i)
    if (!tracked() && !save.legend) { lines = n.legend; after = () => { save.legend = true } }
    else after = () => store()
  } else if (q.s === 'new') { lines = n.ask; after = () => { q.s = 'on'; ui.toast(n.quest.task, 4200) } }
  else if (q.s === 'ready') { lines = n.done; after = () => { q.s = 'done'; save.coins += n.quest.reward; sfx.win(true); ui.toast(`${n.name} gave you ${n.quest.reward} coins`, 3600) } }
  else if (q.s === 'on') lines = n.wait
  else if (j) { lines = [j.ask, `${j.task}. There are ${j.pay} coins in it.`]; after = () => ui.toast(`${j.task}. It counts by itself`, 3600) }
  else lines = [n.done[n.done.length - 1]]
  ui.talk(n.name, lines, n.i, () => { G.mode = 'walk'; G.who = null; camK = 0.1; after(); persist(); hud() })
}
function store() {
  pause(() => ui.shop(save, (k, g, on, coins, back) => {
    if (k === 'sell') { save.coins += save.bag.reduce((s, b) => s + b.price, 0); save.bag = [] }
    else {
      const sum = on.reduce((s, i) => s + save.bag[i].price, 0), cost = g.part === 'gear' ? GEAR[g.k].cost[save.gear[g.k]] : g.cost; if (cost == null || sum + coins < cost || coins > save.coins) return
      save.bag = save.bag.filter((_, i) => !on.includes(i)); save.coins += back - coins; if (g.part === 'gear') save.gear[g.k]++; else save[g.part][g.k] = true; ui.toast(`${g.name} is yours`)
      if (g.part === 'tools') { save.item = g.k; me.a.take(g.k) }
    }
    sfx.coin(); persist(); hud(); store()
  }, resume))
}
const told = new Set()
const fade = (f) => { const h = ui.$('hurt'); h.classList.add('black'); setTimeout(() => { f(); setTimeout(() => h.classList.remove('black'), 90) }, 170) }
let going = false
function goIn(d) { if (going) return; going = true; sfx.door(); P.vel.set(0, 0, 0); fade(() => { going = false; if (G.mode !== 'walk') return; const r = enter(d); world.all.visible = false; for (const b of boats) b.g.visible = false; camF.copy(P.face); pitch = 0.42; step(1 / 60); camera(0, true); ui.place(r.def.name) }) }
function leaveRoom() { const r = exit(); world.all.visible = true; P.h = ground(P.dir).h; camF.copy(P.face); return r }
function goOut() { if (going) return; going = true; sfx.door(); fade(() => { going = false; if (!P.room) return; leaveRoom(); step(1 / 60); camera(0, true) }) }
function board(b) { net.send({ t: 'board', i: b.i, d: b.dir.toArray(), f: b.face.toArray() }) }
function leaveBoat(forced) { // forced: thrown out or disconnected
  const b = P.boat; if (!b) return; const d = landing(b); P.boat = null; b.v = 0; reset(); if (!forced) net.send({ t: 'ashore' }); if (G.mode === 'down') return
  const to = d || V().copy(b.dir).multiplyScalar(R).addScaledVector(V().crossVectors(b.face, b.dir), 1.75).normalize(); P.face.copy(to).sub(b.dir); P.dir.copy(to); P.h = ground(to).h; flat(P.face, P.dir) // nowhere to stand: over the side, and swim
  if (P.h < -1.02) { P.swim = true; P.h = -1.12; ui.toast(touch ? 'You are swimming. Hold Dive to go under' : 'You are swimming. Hold Q to dive', 3600) } if (P.h < -0.05) { splash(P.dir, 14, 0.9); sfx.splash() }
}
function pickFish(d, pow) {
  const r = watersAt(d).id, wants = (f) => questers.some((q) => q.quest.need === f.id && Q(q.id).s === 'on')
  const list = FISH.filter((f) => f.at === r && bitesNow(f, d) && (!f.legend || save.legend))
  // better lures and longer casts favour the rarer fish; a wanted fish is much keener
  const w = list.map((f) => { let k = RARITY[f.rare].w * (f.rare ? 1 + (save.gear.lure * 0.32 + pow * 0.35) * (1 + f.rare * 0.25) : 1); if (!['any', 'day', 'night'].includes(f.when)) k *= 3; if (wants(f)) k = Math.max(k, 45); if (f.legend && !save.log[f.id]) k = 34; return k })
  let k = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((k -= w[i]) <= 0) return list[i]
  return list[0]
}
const range = () => 5.2 + save.gear.rod * 1.6, aimDir = (p) => ahead(P.dir, P.face, 2 + p * range())
const newWait = () => { hunt.set(0, 0, 0); const near = fishNear(G.cast.to, 2.8); G.f = pickFish(G.cast.to, G.cast.power); hunter.be(G.f, looks(G.f, lerp(G.f.cm[0], G.f.cm[1], 0.35))); G.wait = (2.6 + Math.random() * 4.2) * (1 - save.gear.lure * 0.17) * (near ? 0.55 : 1); G.nib = Math.floor(Math.random() * 3); G.dip = 0 }
const PULL = [0.14, 0.34, 0.52, 0.7, 0.86] // how hard each rarity fights
function hook() { // hold to reel; when the fish runs, let go before the line snaps
  const f = G.f, s = Math.random(); G.fight = { f, cm: Math.round(lerp(f.cm[0], f.cm[1], Math.pow(s, 1.6))), p: clamp(PULL[f.rare] + (s - 0.5) * 0.1), dist: 1, tension: 0.4, run: false, next: 1.3 + Math.random(), slack: 0, metres: Math.max(3, G.cast.metres), sway: 0, tick: 0, time: 0 }
  G.mode = 'reel'; splash(G.cast.to, 10)
}
function pull(F, dt) {
  const p = F.p, tough = 1 - save.gear.line * 0.14, quick = 1 + save.gear.rod * 0.12; F.time += dt; const tire = Math.max(0.4, 1 - F.time / 45) // long fights wear the fish out
  F.next -= dt; if (F.next <= 0) { F.run = !F.run; F.since = 0; F.next = F.run ? (0.7 + p * 1.1 + Math.random() * 0.5) * tire : 1.3 + (1 - p) * 1.5 + Math.random(); if (F.run) { splash(bobDir(), 12, 1.2); sfx.splash(); if (touch) navigator.vibrate?.(40) } }
  F.since = (F.since || 0) + dt; const surge = F.run ? Math.min(1, F.since / 0.7) ** 1.5 : 0 // the pull builds up, so you have a moment to let go
  if (hold) { F.tension += lerp(0.17 + p * 0.13, 0.62 + p * 0.75, surge) * tough * dt; F.dist -= (F.run ? 0.03 : 0.25 - p * 0.13) * quick * dt; F.tick += dt; if (F.tick > 0.075) { F.tick = 0; sfx.reel() } }
  else { F.tension -= (F.run ? 0.16 : 0.5) * dt; F.dist += (F.run ? (0.05 + p * 0.05) * tire : 0.012) * dt }
  F.tension = clamp(F.tension); F.dist = Math.min(1.15, F.dist); F.slack = F.tension < 0.03 ? F.slack + dt : 0; F.sway += dt * (F.run ? 3.4 : 1.1); ui.fight(F, hold)
  const what = F.f.rare > 1 ? 'something rare' : `a ${F.f.name}`
  if (F.tension >= 1) { sfx.snap(); ui.toast(`Snap! It was ${what}. Let go when it runs`, 3200); G.stop() } else if (F.slack > 1.7) { ui.toast(`The line went slack and ${what} slipped off`, 3200); G.stop() } else if (F.dist <= 0) land(F)
}
// out of strength: you thrash, slip under, and wake up on the last dry ground you stood on
function drown() { if (G.mode === 'drown' || P.boat) return; if (ui.panel) ui.close(); if (ui.chatting) ui.chat(false); G.stop(); letGo(); G.mode = 'drown'; G.ct = 0; G.sunk = false; P.vel.set(0, 0, 0); P.speed = 0; sfx.gasp(save.look.gender) }
function drowning(dt) {
  const k = clamp((G.ct - 1.7) / 1.5), bed = height(P.dir) + 0.3; G.ct += dt; G.puff = (G.puff || 0) - dt
  if (G.ct < 1.7) { P.h = lerp(P.h, -1.14 + Math.sin(G.ct * 7.5) * 0.13 - G.ct * 0.09, 1 - Math.exp(-7 * dt)); P.under = false; if (G.puff < 0) { G.puff = 0.17; splash(offset(P.dir, (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.9), 5, 0.6); if (Math.random() < 0.45) sfx.stroke() } }
  else { if (!P.under) { P.under = true; splash(P.dir, 14, 0.9); sfx.splash(); ui.dim(true) } P.h = Math.max(Math.min(bed, -1.6), P.h - (0.5 + k * 0.75) * dt); if (G.puff < 0) { G.puff = 0.13 + k * 0.25; bubbles(P.dir, P.h + 1.3, 3); if (Math.random() < 0.5) sfx.bubble() } }
  if (G.ct > 4.1 && !G.sunk) { G.sunk = true; fade(() => { ui.dim(false); if (G.mode !== 'drown') return; put(P.shore || START); P.sta = 45; G.mode = 'ashore'; G.ct = 0; pitch = 0.42; step(1 / 60); camera(0, true); sfx.gasp(save.look.gender); ui.toast('You ran out of strength and washed ashore', 4200) }) }
  return ['drown', k]
}
function bagBird(k) { const isNew = !save.birds[k.id], full = save.bag.length >= bagSize(save.gear); save.birds[k.id] = (save.birds[k.id] || 0) + 1; if (!full) save.bag.push({ k: 'bird', id: k.id, price: k.price }); persist(); hud(); if (isNew && G.mode === 'walk') { sfx.win(false); P.vel.set(0, 0, 0); G.mode = 'talk'; letGo(); ui.card(k, { isNew, full }, resume) } else ui.toast(full ? `${k.name} got away. Your bag is full` : `${k.name}, into the bag`) }

let showFish = null
const tmp = V(), tmpA = [0, 0, 0]; let lastR = null, coolT = 0
function step(dt) {
  G.t += dt; const t = G.t; U.uTime.value = t; G.now = started ? net.now() + (G.shift || 0) : t
  G.sun = started ? G.now % DAY : 0; const sa = -1.1 + G.sun * (Math.PI * 2 / DAY); sunAt(G.sun, U.uSun.value); U.uSunV.value.set(Math.cos(sa), 0, -Math.sin(sa)) // the title waits at dawn
  if (!P.room) world.update(dt, t); updateWeather(dt, !started || !G.wxOn); G.wxOn = started
  const walking = G.mode === 'walk' && !ui.panel && !ui.chatting, room = P.room, boat = P.boat
  const near = room || boat || P.swim ? null : npcs.reduce((b, n) => { const d = angle(n.dir, P.dir) * R; return d < 2.3 && (!b || d < b.d) ? { n, d } : b }, null)?.n

  // --- movement ---
  let ix = 0, iy = 0
  if (walking) { ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x; iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + move.y }
  if (G.fishing() && G.mode !== 'charge' && !ui.chatting) { const a = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); if (a) turnView(a * dt * 270, 0) }
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il } if (il > 0.1) P.wave = 0
  flat(camF, P.dir); lookT -= dt
  const right = V().crossVectors(camF, P.dir), wade = !P.air && !room && !boat && P.h < -0.06 && !P.under
  if (G.mode === 'drown') { /* see drowning() */ } else if (boat) {
    if (P.seat === 0) { sail(boat, G.mode === 'walk' ? iy : 0, G.mode === 'walk' ? ix : 0, dt) } P.sta = Math.min(100, P.sta + 24 * dt); P.breath = Math.min(100, P.breath + 60 * dt)
    const s = seatOf(boat, P.seat); P.dir.copy(s.dir); P.h = s.h; P.speed = Math.abs(boat.v); P.air = false; if (G.mode === 'walk') P.face.lerp(s.face, 1 - Math.exp(-8 * dt)); flat(P.face, P.dir)
    if ((save.lock || Math.abs(boat.v) > 1) && lookT <= 0 && walking) camF.lerp(boat.face, 1 - Math.exp(-(save.lock ? 3.2 : 0.9) * dt))
  } else {
    const lock = save.lock && !room
    if (il > 0.05 && lock && iy > -0.3) { camF.applyAxisAngle(P.dir, -ix * dt * (P.swim ? 1.1 : 1.5)); lookT = Math.min(lookT, 0.25) } else if (lock && lookT > 0 && walking) lookT = 0.3 // walking towards the camera leaves it where it is
    jumpReq -= dt; walk(dt, { x: ix, y: iy, camF, right, room, t, touch, run: keys.ShiftLeft || keys.ShiftRight || (touch && il > 0.97), up: walking && !!keys.Space, down: walking && (!!keys.KeyQ || sink), jump: () => jumpReq > 0 && walking, used: () => (jumpReq = 0), drown })
  }
  P.mid = at(P.dir, P.h + 0.85)

  // --- what you can do here ---
  const hit = pressed, other = alt; pressed = alt = false; let pose = boat ? 'sit' : 'idle', pk = 0, bangOn = false; P.wave = Math.max(0, (P.wave || 0) - dt); if (P.wave) pose = 'wave'
  if (boat && P.seat === 0 && G.mode === 'walk') pose = 'row'
  if (P.swim) { pose = P.under ? 'dive' : P.sta <= 0 && P.speed < 0.7 ? 'drown' : 'swim'; pk = pose === 'drown' ? 0 : clamp(P.vy / 3, -1, 1) }
  coolT -= dt
  if (walking && room) {
    const u = useIn(room, P.dir); ui.prompt2(''); ui.prompt('E', u?.label || '', u?.short || ' '); if (u && hit) u.id === 'out' ? goOut() : u.id === 'store' ? store() : go('style')
  } else if (walking && P.swim) {
    const b = boatNear(P.dir), q = !b && ledge(), c = chestNear(); if (c && hit) loot(c); ui.prompt2(b ? 'Get in the boat' : touch ? 'Dive' : '', b ? 'Boat' : 'Dive'); if (other && b) board(b)
    c ? ui.prompt('E', save.gold === c.i ? 'Open the golden chest' : 'Open the chest', 'Open') : ui.prompt('Space', q ? 'Climb out' : P.under && P.breath < 45 ? 'Swim up for air' : '', ' ')
  } else if (walking) {
    const rod = save.item === 'rod', canFish = rod && !P.air && [0.15, 0.5, 0.9].some((p) => fishable(aimDir(p)))
    const b = boat ? null : boatNear(P.dir); ui.prompt2(boat ? 'Get out' : b ? (b.seats[0] ? 'Ride along' : 'Get in the boat') : '', boat ? 'Get out' : 'Boat'); if (other) { if (boat) leaveBoat(); else if (b) board(b) }
    const door = !boat && !P.air && doors.find((d) => angle(d.d, P.dir) * R < 1.5), use = !boat && !P.air && spots.find((s) => angle(s.d, P.dir) * R < s.r && s.d.clone().sub(P.dir).normalize().dot(P.face) > -0.2)
    // facing the water beats a neighbour standing behind you
    if (near && !P.air && (!canFish || near.dir.clone().sub(P.dir).normalize().dot(P.face) > 0.2)) { ui.prompt('E', `Talk to ${near.name}`, 'Talk'); if (hit) { sfx.ui(); talk(near) } }
    else if (door && !G.byMouse) { ui.prompt('E', 'Go inside', 'Go in'); if (hit) goIn(door) }
    else if (use && !G.byMouse) { ui.prompt('E', use.label, use.short); if (hit) use.id === 'board' ? go('today') : use.id === 'boom' ? net.send({ t: 'boom' }) : go('report') }
    else if (rod) {
      ui.prompt('E', canFish ? 'Hold to cast' : '', canFish ? 'Cast' : null)
      if (hit && !P.air) { if (canFish) { G.mode = 'charge'; G.power = 0; G.ct = 0; P.vel.set(0, 0, 0) } else ui.toast('Face some water to cast') }
    } else if (save.item === 'none') ui.prompt('', '', ' ')
    else if (save.item === 'paddle') { ui.prompt('E', '', 'Swing'); if (hit && coolT <= 0) { G.mode = 'swing'; G.ct = 0; G.hit = false } }
    else { ui.prompt('E', '', 'Aim'); if (hit && coolT <= 0) { G.mode = 'aim'; G.ct = 0; P.vel.set(0, 0, 0); camK = Math.min(camK, 0.55); aimUp = 0.08 } }
  } else if (G.mode === 'aim') {
    const T = TOOLS[save.item]; G.ct += dt; const k = Math.min(1, G.ct / (save.item === 'harpoon' ? 0.55 : 0.4)); P.face.lerp(camF, 1 - Math.exp(-14 * dt)); flat(P.face, P.dir); pose = 'aim'; pk = aimUp; ui.aim(true, k); ui.prompt2(''); ui.prompt(touch ? '' : 'Esc', touch ? '' : 'Drag to aim, let go to shoot', 'Let go')
    if (!hold) { const ray = V(); cam.getWorldDirection(ray); if (k > 0.35) { const from = at(P.dir, P.h + 1.45).addScaledVector(P.face, 0.55); fire(save.item, from, aimAt(save.item, cam, from, ray, P.dir), true); coolT = T.wait } G.stop(); camK = 0.6 }
  } else if (G.mode === 'swing') {
    G.ct += dt; pose = 'swing'; pk = smooth(0.1, 0.32, G.ct); if (!G.hit && G.ct > 0.16) { G.hit = true; swing() } if (G.ct > 0.42) { G.mode = 'walk'; coolT = TOOLS.paddle.wait - 0.42; hold = false }
  } else if (G.mode === 'charge') {
    // you can still turn while winding up
    const tx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x; P.face.applyAxisAngle(P.dir, -tx * dt * 1.5)
    G.ct += dt; G.power = 0.5 - 0.5 * Math.cos(Math.min(G.ct * 1.9, 100)); pose = 'charge'; pk = G.power
    ui.power(G.power); ui.prompt2(''); ui.prompt('E', 'Let go to cast', 'Let go')
    if (!hold) {
      const to = aimDir(G.power); ui.power(null)
      if (!fishable(to)) { ui.toast('That would land on dry ground'); G.stop() }
      else { me.a.tip.getWorldPosition(tmp); G.cast = { from: tmp.clone(), to, k: 0, metres: angle(to, P.dir) * R, power: G.power }; G.mode = 'fly'; bob.visible = line.visible = true; sfx.cast() }
    }
  } else if (G.mode === 'fly') {
    pose = 'wait'; ui.prompt(''); G.cast.k += dt / 0.65; const k = Math.min(1, G.cast.k)
    bob.position.lerpVectors(G.cast.from, tmp.copy(G.cast.to).multiplyScalar(R), k).addScaledVector(P.dir, Math.sin(k * Math.PI) * 2)
    if (k >= 1) { G.mode = 'wait'; splash(G.cast.to, 12, 0.8); sfx.plop(); newWait() }
  } else if (G.mode === 'wait') {
    pose = 'wait'; ui.prompt(touch ? '' : 'E', touch ? '' : 'Reel in', 'Strike'); G.wait -= dt; G.dip = Math.max(0, G.dip - dt * 3.5)
    const close = clamp(1 - G.wait / 2.4)
    hunter.show(close > 0); if (close > 0) { const a = t * 0.9, rad = 3.4 * (1 - close) + 0.42 + hunter.len * 0.35, hd = offset(G.cast.to, Math.cos(a) * rad, Math.sin(a) * rad); hunter.face.copy(hunt.lengthSq() ? hd : G.cast.to).sub(hunt.lengthSq() ? hunt : hd); if (hunter.face.lengthSq() < 1e-9) hunter.face.copy(G.cast.to).sub(hd); hunt.copy(hd); hunter.dir = hd; hunter.h = Math.max(height(hd) + 0.2, lerp(-1.7, -0.3 - hunter.len * 0.13, close)); hunter.place(U.uLight.value) }
    if (hit) { ui.toast(close > 0 ? 'Too soon, you scared it' : 'Reeled in'); sfx.plop(); splash(G.cast.to, 5, 0.5); G.stop() }
    else if (G.wait <= 0) {
      if (G.nib-- > 0) { G.dip = 0.45; sfx.nibble(); ring(G.cast.to, 0.35); G.wait = 0.55 + Math.random() * 1.1 }
      else { G.mode = 'bite'; G.bite = 1.45 - G.f.rare * 0.1; sfx.bite(); splash(G.cast.to, 16); if (touch) navigator.vibrate?.(60) }
    }
  } else if (G.mode === 'bite') {
    pose = 'wait'; bangOn = true; G.dip = 1.4; G.bite -= dt; ui.prompt('E', 'Strike!', 'Strike!')
    if (hit) hook(); else if (G.bite <= 0) { ui.toast('It got away. Strike when the float goes under'); G.stop() }
  } else if (G.mode === 'reel') { pose = 'reel'; pk = G.fight.tension; ui.prompt('', '', 'Reel'); pull(G.fight, dt) }
  else if (G.mode === 'show') pose = 'show'
  else if (G.mode === 'down') { pose = 'down'; ui.prompt(''); ui.prompt2('') }
  else if (G.mode === 'drown') { ui.prompt(''); ui.prompt2(''); [pose, pk] = drowning(dt) }
  else if (G.mode === 'ashore') { G.ct += dt; ui.prompt(''); ui.prompt2(''); pk = clamp((G.ct - 1.3) / 1.3); pose = pk ? 'rise' : 'down'; if (G.ct > 2.7) { G.mode = 'walk'; camK = 0.2 } }
  else if (G.mode === 'title') ({ pose, pk } = titleCast(t))
  else { ui.prompt(''); ui.prompt2('') }

  if (G.mode === 'wait' || G.mode === 'bite' || G.mode === 'reel') {
    const d = bobDir(); stand(bob, d, R + 0.04 + Math.sin(t * 2.4) * 0.03 - (G.mode === 'reel' ? 0.05 : G.dip * 0.22), P.face); U.uBob.value.set(d.x * R, d.y * R, d.z * R, G.mode === 'wait' ? 0.45 + G.dip : 1)
    if (G.mode === 'reel') { hunter.show(true); const a = Math.cos(G.fight.sway) > 0 ? 1 : -1, side = V().crossVectors(P.face, P.dir); hunter.dir = d; hunter.face.copy(side.multiplyScalar(a).add(P.face)); hunter.h = Math.max(height(d) + 0.12, -0.22 - hunter.len * 0.12); hunter.place(U.uLight.value); if (G.fight.run && Math.random() < dt * 14) splash(d, 3, 0.8) }
  }
  const bp = bangOn ? bob.position.clone().addScaledVector(P.dir, 0.5).project(cam) : null; ui.bang(bp && { x: (bp.x * 0.5 + 0.5) * innerWidth, y: (-bp.y * 0.5 + 0.5) * innerHeight })
  aimOk.visible = aimNo.visible = false
  if (G.mode === 'charge') { const d = aimDir(G.power), ok = fishable(d), a = ok ? aimOk : aimNo; a.visible = true; stand(a, d, R + (ok ? 0.05 : ground(d).h + 0.1), P.face) }

  // --- characters ---
  const a = me.a; P.pose = pose; P.k = pk; if (G.mode === 'title') a.take('rod'); else a.take(G.mode === 'style' ? 'none' : save.item)
  stand(a.root, P.dir, R + P.h, P.face); animate(a, dt, { speed: boat ? 0 : P.speed, air: P.air, pose, t, k: pose === 'row' ? 1 : pk, swim: P.h < -0.45 && !boat ? 1 : 0, lean: P.lean, push: P.push, ...(pose === 'row' && { grip: grips(boat), beat: boat.beat }) })
  for (const n of npcs) { const d = angle(n.dir, P.dir) * R; n.a.root.visible = d < 70; if (d > 70) continue; n.face.lerp(d < 5 ? P.dir.clone().sub(n.dir).normalize() : n.home, 1 - Math.exp(-5 * dt)); stand(n.a.root, n.dir, R + n.h, n.face); idle(n.a, dt, t + n.i * 3, d < 5); n.mark.position.y = 2.15 + Math.sin(t * 4) * 0.06; n.mark.rotation.y = t * 1.5 }
  if (!room) {
    updateShoal(dt, U.uLight.value); updateTreasure(dt)
    updateBoats(dt, t); updateFlock(dt, G.now, P.mid)
  } else { hideShoal(); for (const b of flock) if (b.b) b.b.g.visible = false }
  updateCrowd(dt, t); updateShots(dt); updateSplash(dt); updateTown(dt); updateVoice(dt); festival(); if (started) tellWorld(dt)

  // --- light, water, sound ---
  const L = U.uLight.value, e = P.dir.dot(U.uSun.value); L.copy(U.uSun.value).addScaledVector(P.dir, -e).addScaledVector(P.dir, 0.6 + Math.abs(e)).normalize()
  if (room) L.copy(room.Y).addScaledVector(room.Z, 0.45).addScaledVector(room.X, 0.3).normalize()
  if (G.mode === 'show' || G.mode === 'style') L.copy(P.dir).multiplyScalar(0.8).addScaledVector(G.mode === 'style' ? tmp.copy(cam.position).sub(P.mid).normalize() : P.face, 0.7).normalize() // light the catch from the front
  a.root.position.toArray(tmpA); U.uPlayer.value.set(tmpA[0], tmpA[1], tmpA[2], wade ? 0.55 + P.speed * 0.06 : 0)
  audio.mood.night = e < 0 ? 1 : 0; ui.sky(partOf(e, P.dir.dot(U.uSunV.value) > 0), wx.kind, KINDS[wx.kind].name); ui.life(P.hp, ['sling', 'harpoon', 'paddle'].includes(save.item), P.sta, P.breath, P.swim, P.under)
  camera(dt); drawLine(); placeStyle(); placeWeather()
  U.uUp.value.copy(cam.up)
  const here = watersAt(P.dir); if (started && !room && here !== lastR && (here === OPEN ? boat : angle(here.dir, P.dir) < here.r)) { lastR = here; ui.place(here.name) }
  if (started && !room) minimap(dt)
  if (started) { const go = goal(); if (go && !room) { const to = flat(go.clone().sub(P.dir), P.dir); ui.arrow(Math.atan2(to.dot(right), to.dot(camF)), angle(go, P.dir) * R < 3) } else ui.arrow(0, true) }
}
let festCall = ''
function festival() { // the contest's own corner of the screen
  const F = started && !P.room ? G.fest : null; if (F?.s === 'end' && net.now() > G.festGone) G.fest = null; if (!F) { if (festCall) { festCall = ''; ui.fest(null) } return }
  const left = Math.max(0, Math.ceil((F.s === 'on' ? F.end : F.start) - net.now())), key = `${F.s}${left}${JSON.stringify(F.top)}${F.me?.cm}`; if (key === festCall) return; festCall = key
  ui.fest({ s: F.s, at: region[F.at].name, left, top: F.top.map((q) => ({ ...q, n: q.id === net.id ? 'You' : q.n })), me: F.me && F.me.r > 3 ? `You are ${ORD(F.me.r)}, ${F.me.cm} cm` : F.me ? '' : F.s === 'on' ? 'Nothing from you yet' : '' })
}
function loot(c) {
  const r = openChest(c), first = r.gold && save.golds === 1; save.coins += r.coins; sfx.thud(); setTimeout(() => sfx.coin(), 380); if (G.pin === 'gold' && r.gold) G.pin = null; tally({ t: 'chest' }); persist(); hud()
  if (r.gold) { sfx.win(true); setTimeout(() => { if (first && G.mode === 'walk') prizes([{ over: 'The golden chest', name: 'Pirate hat', note: `It was in there under ${r.coins} coins. Find it under Change your look, Hat.`, pic: 't_pirate' }], resume); else ui.toast(`${r.coins} coins from the golden chest!`, 4600) }, 1100) }
  else if (r.whole) { G.pin = 'gold'; hud(); setTimeout(() => prizes([{ over: 'The map is whole', name: 'A golden chest', note: 'The last piece fits. The arrow and the red mark on your map show where to dive.', pic: 'scroll' }], resume), 900) }
  else ui.toast(r.piece ? `You found ${r.coins} coins and a piece of a map! ${r.piece} of ${PIECES}` : `You found ${r.coins} coins`, 3600)
}
function minimap(dt) {
  const m = []; for (const d of doors) m.push({ d: d.d, c: '#8a5a38', sq: 1 }); for (const b of boats) if (b !== P.boat && !b.off) m.push({ d: b.dir, c: '#2f8a9a', r: 3.6, rim: b === P.last && angle(b.dir, P.dir) * R < 140 }); for (const n of npcs) m.push({ d: n.dir, c: '#cf4a38', r: 4 }); for (const q of crowd.values()) if (q.dir && !q.room) m.push({ d: q.dir, c: '#8a4cc0', r: 4.4 })
  m.push(...chestMarks()); const gold = goldDir(); if (gold) m.push({ d: gold, c: '#c03a28', r: 4.6, rim: true }); const go = target(); if (go) m.push({ d: go, c: '#f6b820', r: 6, rim: true }); drawMap(ui.$('map').firstElementChild, dt, camF, m); ui.north(north(camF))
}
function bobDir() { if (G.mode !== 'reel') return G.cast.to; const F = G.fight, k = clamp(F.dist, 0, 1.15), s = V().crossVectors(P.face, P.dir), d = P.dir.clone().multiplyScalar(R).addScaledVector(G.cast.to.clone().sub(P.dir).multiplyScalar(R), 0.25 + 0.75 * k).addScaledVector(s, Math.sin(F.sway) * 1.1 * k).normalize(); return fishable(d) || k < 0.3 ? d : G.cast.to }
function land(F) {
  const f = F.f, cm = F.cm, old = save.log[f.id], best = !old || cm > old.best, full = save.bag.length >= bagSize(save.gear)
  splash(bobDir(), 24, 1.4); G.stop(); G.mode = 'show'; camK = 0.1; sfx.win(!old || f.rare > 2); if (!old || f.rare > 1) sfx.hoot(save.look.gender)
  save.log[f.id] = { n: (old?.n || 0) + 1, best: Math.max(cm, old?.best || 0) }; if (!full) save.bag.push({ k: 'fish', id: f.id, cm, price: worth(f, cm) }); caught(f); tally({ t: 'fish', f, cm, part: partAt(P.dir) }); const won = finish(); persist(); hud(); net.send({ t: 'caught', f: f.id, cm })
  const a = me.a; showFish = fishMesh(f); { const k = clamp(0.24 + cm / 260, 0.27, innerWidth < innerHeight ? 0.54 : 0.78) * Math.min(1, 1.35 / f.shape[0]); showFish.scale.setScalar(k / a.scale); showFish.rotation.y = Math.PI / 2; showFish.position.set(0, (1.92 + showFish.height * k * 0.5) / a.scale, 0.12) } a.body.add(showFish)
  ui.card(f, { cm, isNew: !old, best, full }, () => { showFish.removeFromParent(); showFish.traverse((o) => o.geometry?.dispose()); showFish = null; if (G.mode === 'show') G.mode = 'walk'; camK = 0.15; if (won.length) setTimeout(() => { if (G.mode === 'walk') prizes(won, resume) }, 350) })
}
// the title is a live scene: the angler casts off the end of the quay every so often
function titleCast(t) {
  const c = (t + 2.4) % 14, to = (G.cast ??= { from: V(), to: offset(P.dir, 0.1, 4.3) }).to, T0 = 1.3, T1 = 1.95, T2 = 13.2
  bob.visible = line.visible = c > T0; U.uBob.value.set(to.x * R, to.y * R, to.z * R, c > T1 && c < T2 ? 0.7 : 0)
  if (c <= T0) return { pose: 'charge', pk: smooth(0, 1, c) }
  const far = tmp.copy(to).multiplyScalar(R + 0.04 + Math.sin(t * 2) * 0.03).clone()
  if (c < T1) { if (!G.cast.out) { me.a.tip.getWorldPosition(G.cast.from); G.cast.out = true } const k = (c - T0) / (T1 - T0); bob.position.lerpVectors(G.cast.from, far, k).addScaledVector(P.dir, Math.sin(k * Math.PI) * 2) }
  else if (c < T2) { if (G.cast.out) { G.cast.out = false; splash(to, 10, 0.8) } stand(bob, to, R + 0.04 + Math.sin(t * 2) * 0.03, P.face) }
  else { const k = (c - T2) / (14 - T2); bob.position.lerpVectors(far, me.a.tip.getWorldPosition(V()), k); return { pose: 'reel', pk: 0.4 } }
  return { pose: 'wait', pk: 0 }
}
function drawLine() {
  if (!line.visible || !me.a.tip) return
  me.a.root.updateWorldMatrix(true, true); const lg = line.geometry, lp = lg.attributes.position.array, a = me.a.tip.getWorldPosition(V()), b = bob.position.clone().addScaledVector(P.dir, 0.24), sag = G.mode === 'reel' ? 0.5 * (1 - G.fight.tension) : G.mode === 'fly' ? 0.1 : 0.75, p = V(), s = V(), dir = b.clone().sub(a)
  for (let i = 0; i < LN; i++) { const k = i / (LN - 1); p.lerpVectors(a, b, k).addScaledVector(P.dir, -Math.sin(k * Math.PI) * sag * 0.5); s.copy(p).sub(cam.position); const w = 0.0011 * s.length() + 0.002; s.cross(dir).normalize().multiplyScalar(w); lp.set([p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z], i * 6) }
  lg.attributes.position.needsUpdate = true
}

// ---------- camera ----------
let camK = 0, fishK = 0, sideK = 0; const cp = V(), ct = V(), cu = V(0, 1, 0)
function clearance(from, dir, max) { // furthest the camera can sit without entering a canopy, a house or a hillside
  let best = max; if (P.room) return max
  if (!P.under) for (let m = 1.5; m < max; m += 1.1) { const q = tmp.copy(from).addScaledVector(dir, m), r = q.length(); if (r - R < Math.max(0, height(q.divideScalar(r))) + 0.3) { best = Math.max(2.2, m - 0.4); break } }
  for (const c of around(P.dir)) {
    if (!c.c) continue; const o = c.c.clone().sub(from), b = o.dot(dir), q = b * b - (o.lengthSq() - c.cr * c.cr)
    if (b < 0 || q < 0 || o.length() < c.cr) continue; best = Math.min(best, b - Math.sqrt(q) - 0.15)
  }
  return Math.max(1.7, best)
}
// two people talking: from the side, far enough back to see both, wherever nothing is in the way
function talkView(eye, n) {
  const m = eye.clone().lerp(n, 0.5), up = P.dir, to = n.clone().sub(eye), gap = to.length(), side = V().crossVectors(up, to).normalize(), back = to.clone().negate().addScaledVector(up, to.dot(up)).normalize(), tall = cam.aspect < 0.8, far = (tall ? 6.6 : 5.6) + gap * 0.5, from = m.clone().addScaledVector(up, 1.2); let best = null
  for (const turn of [0.55, 0.85, 0.3, 1.1, 0.05, -0.25]) for (const s of [G.side || 1, -(G.side || 1)]) for (const near of [1, 0.8]) {
    const d = side.clone().multiplyScalar(s * Math.cos(turn)).addScaledVector(back, Math.sin(turn)).addScaledVector(up, 0.3).normalize(); const free = clearance(from, d, far * near); let bad = 0
    for (const c of around(P.dir)) { if (angle(c.d, G.who.dir) * R < 0.5) continue; const o = (c.c ? c.c.clone() : at(c.d, height(c.d) + 1.1)).sub(from), b = o.dot(d); if (b < 0.3 || b > free + 0.4) continue; const r = (c.c ? c.cr : c.r + 0.2) + 1.4 * (1 - b / far * 0.7), m = Math.sqrt(Math.max(0, o.lengthSq() - b * b)); if (m < r) bad += c.c ? (r - m) * 3 : (r - m) * 1.6 } // posts, roofs and treetops that would stand in the picture
    const v = free - turn * 0.25 - bad; if (!best || v > best.v + 0.05) best = { v, d, free, s }
  }
  G.side = best.s; return { p: from.addScaledVector(best.d, best.free), l: m.addScaledVector(up, tall ? 0.55 : 0.8) }
}
let reach = 0
function wantCamera(p, l, u) {
  const eye = at(P.dir, P.h); u.copy(P.dir)
  if (G.mode === 'title') { // side on, low over the water, looking across the quay into the sunrise
    const f = frame(P.dir), wide = cam.aspect > 1, sway = Math.sin(G.t * 0.22) * 0.35
    p.copy(eye).addScaledVector(f.X, wide ? 8.6 : 10.5).addScaledVector(f.Z, (wide ? 4.4 : 3.6) + sway).addScaledVector(f.Y, 1.5)
    l.copy(eye).addScaledVector(f.Z, wide ? 2.7 : 0.9).addScaledVector(f.Y, wide ? 1.5 : 2.5); return
  }
  if (G.mode === 'talk' && G.who) { G.view ??= talkView(eye, at(G.who.dir, G.who.h)); p.copy(G.view.p); l.copy(G.view.l) }
  else if (G.mode === 'show') { const s = V().crossVectors(P.dir, P.face), off = cam.aspect > 1 ? 1.5 : 0; l.copy(eye).addScaledVector(P.dir, cam.aspect > 1 ? 1.35 : 0.65).addScaledVector(s, off); p.copy(eye).addScaledVector(P.face, 4.3).addScaledVector(s, 0.9 + off * 0.4).addScaledVector(P.dir, 1.7) }
  else if (G.mode === 'style') { G.front ??= P.face.clone(); const tall = cam.aspect < 0.9; l.copy(eye).addScaledVector(P.dir, tall ? 0.45 : 1.05); p.copy(eye).addScaledVector(G.front, tall ? 4.6 : 4.1).addScaledVector(P.dir, 1.35) }
  else if (G.mode === 'aim') { const ray = V().addScaledVector(camF, Math.cos(aimUp)).addScaledVector(P.dir, Math.sin(aimUp)), s = V().crossVectors(camF, P.dir), o = eye.clone().addScaledVector(P.dir, 1.75 + Math.max(0, aimUp) * 0.35).addScaledVector(s, 0.72 + Math.max(0, aimUp) * 0.35); p.copy(o).addScaledVector(camF, -2.5 * Math.cos(aimUp)).addScaledVector(P.dir, aimUp < 0 ? -2.5 * Math.sin(aimUp) : 0); l.copy(p).addScaledVector(ray, 12) }
  else {
    const fish = G.fishing(), z = fish ? Math.min(zoom, 5.6) : P.room ? Math.min(zoom, 5.4) : G.mode === 'drown' || G.mode === 'ashore' ? Math.min(zoom, 5.2) : zoom * (P.boat ? 1.35 : 1), turn = fish && !G.free, a = turn ? 0.56 : pitch + (P.boat ? 0.06 : 0)
    if (turn) { camF.lerp(P.face, 0.06); if (camF.lengthSq() < 0.02) camF.copy(P.face); flat(camF, P.dir) } fishK = lerp(fishK, turn ? 1 : 0, 0.08) // the camera looks out over the water until you move it yourself
    const up = 1.35 + (P.swim && !P.under ? 0.7 : 0); l.copy(eye).addScaledVector(P.dir, up); sideK = lerp(sideK, fish ? 1 : 0, 0.08); const rt = V().crossVectors(camF, P.dir); if (sideK > 0.001) l.addScaledVector(P.face, 3 * fishK).addScaledVector(rt, 0.5 * sideK + 0.4 * (sideK - fishK))
    const pivot = V().copy(eye).addScaledVector(P.dir, up), back = V().addScaledVector(P.dir, Math.sin(a)).addScaledVector(camF, -Math.cos(a))
    { const c = clearance(pivot, back, z); reach = c < reach || G.cut ? c : lerp(reach, c, 0.06) } // in at once when something is in the way, out again gently
    p.copy(pivot).addScaledVector(back, reach); if (!fish && !P.room && !P.swim && P.speed > 1) l.addScaledVector(P.vel, 0.07); if (sideK > 0.001) p.addScaledVector(rt, 0.9 * sideK)
  }
  if (P.room) return
  if (P.under) { const d = p.clone().normalize(), lo = R + height(d) + 0.4, r = Math.max(lo, Math.min(R - 0.32, p.length())); p.copy(d.multiplyScalar(r)); return } // stay under with the diver
  const d = p.clone().normalize(), min = R + Math.max(ground(d).h, 0) + (G.mode === 'aim' ? 0.25 : 0.45); if (p.length() < min) p.copy(d.multiplyScalar(min))
}
function camera(dt, snap) {
  if (G.mode !== 'style') G.front = null
  const p = V(), l = V(), u = V(); G.cut = snap; wantCamera(p, l, u); camK = Math.min(1, camK + dt * 0.55)
  const k = snap ? 1 : 1 - Math.exp(-lerp(1.6, G.mode === 'aim' ? 26 : 14, camK * camK) * dt); cp.lerp(p, k); ct.lerp(l, k); cu.lerp(u, k).normalize()
  const wide = (cam.aspect < 0.8 ? 64 : 50) + (G.mode === 'walk' && !P.boat ? clamp((P.speed - 5) / 3) * 4 : 0) + (P.under ? 6 : 0); if (Math.abs(cam.fov - wide) > 0.02) { cam.fov = lerp(cam.fov, wide, snap ? 1 : 1 - Math.exp(-4 * dt)); cam.updateProjectionMatrix() }
  cam.position.copy(cp); cam.up.copy(cu); cam.lookAt(ct); cam.updateMatrixWorld()
}
// pictures for the log, the bag and the store
{
  U.uUp.value.set(0, 1, 0); U.uLight.value.set(0.35, 0.8, 0.75).normalize(); U.uSun.value.set(0.2, 1, 0.3).normalize(); U.uShadowOn.value = 0
  const snap = (id, g, zoomTo, y = 0) => { const h = new THREE.Group(); h.add(g); h.position.set(0, R, 0); pics[id] = rr.picture(h, 300, 186, (c) => { c.zoom = zoomTo; c.position.set(0, R + y, 0) }) }
  for (const f of FISH) { const g = fishMesh(f); g.rotation.y = Math.PI / 2; snap(f.id, g, Math.min(300 / (2.76 * f.shape[0]), 186 / (g.height * 1.12))) }
  for (const k of BIRDS) { const b = bird(k.id), g = new THREE.Group(); b.wings.forEach((w) => { w.inner.rotation.z = w.s * 0.35; w.outer.rotation.z = w.s * -0.25 }); b.g.rotation.set(0.42, 0.7, 0, 'XYZ'); g.add(b.g); snap(k.id, g, 170, 0.04) }
  for (const [id, m, h] of [['rod', 'rod', 1.95], ['sling', 'slingshot', 0.66], ['harpoon', 'harpoon', 1.0], ['paddle', 'paddle', 1.75]]) { const g = new THREE.Group(), q = one(m), b = new THREE.Box3().setFromObject(q), o = new THREE.Group(); q.position.copy(b.getCenter(V())).negate(); o.add(q); o.rotation.z = -0.9; o.rotation.y = 0.35; g.add(o); if (id === 'rod') { o.scale.set(3.4, 1, 3.4); q.position.y += (b.max.y - b.min.y) * 0.27 } snap(id, g, 178 / (b.max.y - b.min.y) * (id === 'sling' ? 0.86 : id === 'rod' ? 1.9 : 1.12)); void h }
  for (const [id, tint, w] of [['scroll'], ['t_pirate', { 1: 0x2c2a3a }], ['t_frog', { 1: 0x7ab04a }]]) { const g = new THREE.Group(), q = one(id, tint), b = new THREE.Box3().setFromObject(q), s = b.getSize(V()); q.position.copy(b.getCenter(V())).negate(); g.add(q); g.rotation.set(0.2, 0.35, 0); snap(id, g, 160 / Math.max(s.x, s.y)); void w }
  U.uShadowOn.value = 1
}
cp.set(0, 0, 0); G.mode = 'title'; step(1 / 60); camera(0, true); world.garden(P.dir, 999)

function begin() {
  if (started) return; started = true; audio.start(); sfx.ui(); dawn(); G.stop(); camK = 0; ui.begin(); hud(); ui.$('chat').hidden = !save.chat
  { const w = finish(); if (w.length) { persist(); setTimeout(() => { if (G.mode === 'walk' && !ui.panel) prizes(w, resume) }, 4500) } }
  connect(() => ({ name: save.name, look: save.look, key: save.secret })).then((on) => { if (on) ui.line('', crowd.size ? `${crowd.size} other ${crowd.size === 1 ? 'player is' : 'players are'} here` : 'You are the first one here', 'news') }); persist()
  setTimeout(() => ui.toast(touch ? 'Left thumb walks, right thumb looks' : 'WASD to walk, drag to look, Shift to run, Space to jump', 5500), 2600)
}
ui.$('go').onclick = begin
if (Object.keys(save.quests).length || save.coins) ui.resume(() => { Object.assign(save, fresh(), { item: 'rod' }); persist(); begin() })

let last = performance.now()
const draw = () => { if (!P.room) { world.cull(P.dir); world.garden(P.dir, 1) } render() }
const render = () => rr.render(scene, cam, at(P.dir, P.h))
function loop(now) { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, 0, 0.05); tune(now - last); last = now; step(dt); draw() }
// If frames are slow, try a lower resolution; keep it only when it actually helps.
const perf = { n: 0, sum: 0, prev: 0, done: false, f: 0, t: 0 }; applyPicture()
function tune(ms) {
  if (save.gfx.fps) { perf.f++; perf.t += ms; if (perf.t > 500) { ui.fps(`${Math.round(perf.f * 1000 / perf.t)} pictures a second`); perf.f = perf.t = 0 } }
  if (perf.done || !started || document.hidden || ms > 200) return
  perf.sum += ms; if (++perf.n < 120) return
  const avg = perf.sum / perf.n; perf.n = perf.sum = 0
  if (perf.prev && avg > perf.prev * 0.9) { rr.quality /= 0.82; perf.done = true; resize(); return }
  if (avg < 21) { perf.prev = 0; return }
  if (rr.quality < 0.6) { perf.done = true; return }
  perf.prev = avg; rr.quality *= 0.82; resize()
}
requestAnimationFrame(loop); ui.ready()

if (import.meta.env.DEV) window.__game = { target, drown, chests, openChest, unlock, boom, jobs, page, pay, tally, notice, picture, forecast, pickFish, talk, bites, wake: (v) => (zoom = v), G, goal, P, U, save, npcs, step, draw, region, offset, ground, height, fishable, watersAt, regionAt, platformAt, camF, cam, rr, scene, world, angle, keys, begin, land, me, FISH, BIRDS, colliders, doors, spots, boats, flock, where, crowd, net, ui, wx, ledge, hunter, shoal, slots, sink: (v) => (sink = v), go, goIn, goOut, board, leaveBoat, wield, store, put, hook, tidy, voice, voiceOn, muted, press, release, alt: () => (alt = true), skip: (s) => (G.shift = (G.shift || 0) + s), aim: (v) => (aimUp = v), shut: () => ui.close(), snap: () => camera(0, true), look: (p, z) => { pitch = p; zoom = z }, thing, esc }

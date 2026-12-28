import './style.css'
import * as THREE from 'three'
import { R, V, Builder, T, angle, clamp, frame, lerp, offset, smooth } from './geo.js'
import { U, plain, swell } from './render.js'
import { cousins, load, parts } from './assets.js'
import { AUTO, G, GFX, P, SLOTS, at, cam, canvas, flat, wipe, veteran, indoors, me, persist, rr, save, scene, step as ahead } from './core.js'
import { LAVA, WAY, around, blocked, bodies, buildWorld, colliders, doors, fishable, fragile, footing, ground, height, level, molten, platformAt, region, regionAt, soil, pools, specialAt, spots, watersAt } from './world.js'
import { animate, bird, fishMesh, folk, holdUp, idle, mouth, person, player, react, soak, stand } from './actors.js'
import { busyHands, routine, settle } from './routine.js'
import { buildPrints, tread, under, updatePrints } from './prints.js'
import { ANIMALS, BIRDS, COLLECT, DAY, EXTRAS, FEST, FISH, RACE, GEAR, ITEMS, MUT, MUTS, OPEN, PEOPLE, PIECES, POWERS, RARITY, RECIPES, RIGS, RODS, TOOLS, TOWN_PAY, bites, order, partOf, setOf } from './data.js'
import { FURN, GIANT, GIANTS, TRIPS, SEASONS, seasonAt, seasonLeft, STAR_PRIZES, WAY_TIP, rankOf, starCount, starsOf, titleOf } from './data.js'
import { OUTFITS, tidy } from './look.js'
import { one } from './assets.js'
import { esc, pics, thing, touch, ui } from './ui.js'
import { bubbles, buildSplash, drip, ring, splash, updateSplash } from './splash.js'
import { boatNear, boats, buildBoats, cabin, grips, landing, sail, seatOf, setBoat, updateBoats } from './boats.js'
import { buildFlock, flock, shootDown, updateFlock, where } from './flock.js'
import { floater, hang, ribbon } from './line.js'
import { arrive, crowd, empty, heard, leave, muted, reshape, restyle, says, struck, updateCrowd } from './crowd.js'
import { aimAt, fire, swing, updateShots } from './arms.js'
import { enter, exit, keepIn, refresh, useIn } from './rooms.js'
import { cottage, decorate, furnish, house, stock, tellHouse, visit } from './home.js'
import { buildHaven, cook, updateHaven, useSpot } from './haven.js'
import { MADE, piece } from './made.js'
import { ISLE, buildPlaces, caveNear, isle, isleIn, updatePlaces, usePlace } from './places.js'
import { buildGiants, giant, giantAt, giantNear, haul, jaw, mine, setGiant, setTrip, startHaul, stopAt, atStop, trip, updateGiants, useTrip } from './giant.js'
import { again, begun, card, landed as brought, lesson, met, note, quit, teaching, way } from './lesson.js'
import { buildSeason, updateSeason } from './seasons.js'
import { MOONPATH, OPENED, tale } from './story.js'
import { boil, boilAt, boiling, raceFish, racing, updateHunts } from './hunts.js'
import { tank } from './tank.js'
import { LORE } from './data.js'
import { VOICE } from './words.js'
import { boost, boosted, fee, gain, priced, stat } from './stats.js'
import { arc, buildFx, burst, feel, hitstop, nudge, puff, punch, updateFx } from './fx.js'
import { give, have, hideForage, leave as lay, nearby, secretBodies, updateForage } from './forage.js'
import { buildAnimals, herd, hideAnimals, pet, scatter, updateAnimals } from './animals.js'
import { WHO, hurt, quarry, updateDangers, zones } from './danger.js'
import { buildAdrift, floats, stopped, updateAdrift } from './adrift.js'
import { foeSign } from './foe.js'
import { fightStep, startFight } from './fight.js'
import { LETTERS, hidden, landed, near as digNear, roll, spot as digSpot, unlockBox } from './haul.js'
import { REACHES, snags } from './snags.js'
import { cheer, hooked, rivals, updateRivals } from './rivals.js'
import { ev, eventSpot, felt, jolt, on as happening, setEvent, shake, updateEvents, world as skyWorld } from './events.js'
import { closer, openMap, turnTo, warmMap } from './bigmap.js'
import { dev, order as devOrder, panel as devPanel, refused, signIn } from './dev.js'
import { closeStyle, openStyle, placeStyle, styleRoom, styling, tapBody } from './wardrobe.js'
import { LISTS, READY, locked as lockedLook } from './look.js'
import { heardRelay, heardVoice, hush, talking as saying, updateVoice, voice, voiceOff, voiceOn } from './voice.js'
import { connect, dawn, hangUp, net } from './net.js'
import { ledge, move as walk, reset } from './move.js'
import { fillShoal, hideShoal, looks, shoal, near as fishNear, swimmer, updateShoal, frenzy, wild } from './shoal.js'
import { KINDS, bitesNow, buildWeather, drops, forecast, partAt, placeWeather, sunAt, updateWeather, wx } from './weather.js'
import { count, isReady, jobs, nextBonus, page, pay } from './daily.js'
import { buildTreasure, chestMarks, chestNear, chests, goldDir, openChest, updateTreasure } from './treasure.js'
import { boom, buildTown, unlock, updateTown } from './town.js'
import { drawMap, north } from './map.js'
import { bagSize, worth } from '../server/room.js'
import * as audio from './audio.js'
const { sfx } = audio

// ---------- scene ----------
try { await load(ui.loading, [OUTFITS[save.look.outfit].id]); cousins(FISH) } catch (e) { console.error(e); ui.failed(); await new Promise(() => {}) }
const world = buildWorld(scene); buildAdrift(world.all); buildSplash(); buildBoats(); buildFlock(); buildWeather(); fillShoal(); buildTreasure(); buildTown(world.all); buildHaven(world.all, () => hud()); buildPlaces(world.all); buildSeason(world.all); buildGiants(); buildFx(); buildPrints(); buildAnimals()
const resize = () => { rr.resize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 0.8 ? 64 : 50; cam.updateProjectionMatrix() }
addEventListener('resize', resize); resize()

me.a = await player(save.look); scene.add(me.a.root)
const START = offset(region.harbor.dir, 1.6, 23.9)
P.dir.copy(START); P.h = ground(P.dir).h; P.face.copy(frame(P.dir).Z)
const camF = P.face.clone(); let pitch = 0.27, zoom = save.zoom, aimUp = 0.05

const npcs = PEOPLE.map((d, i) => {
  const dir = offset(region[d.region].dir, ...d.at), a = d.look ? folk(d.look) : person(d.id), g = ground(dir).h, f = frame(dir)
  const home = f.Z.clone().multiplyScalar(Math.cos(d.yaw)).addScaledVector(f.X, Math.sin(d.yaw)); stand(a.root, dir, R + g, home); world.all.add(a.root)
  const mark = new THREE.Mesh(new Builder().add('taper', 0xe4503f, T(0, 0.3, 0, Math.PI, 0, 0, 0.1, 0.36, 0.1)).add('ball', 0xe4503f, T(0, 0, 0, 0, 0, 0, 0.09)).build(), plain); mark.position.y = 2.2; a.root.add(mark)
  return { ...d, i, dir, a, home, face: home.clone(), h: g, mark }
})
for (const n of npcs) settle(n)

// float, line, aim ring
const bob = floater(), line = ribbon()
const aimOk = new THREE.Mesh(new Builder().add('tor', 0xffffff, T(0, 0, 0, Math.PI / 2, 0, 0, 0.42), { glow: true }).build(), plain), aimNo = new THREE.Mesh(new Builder().add('box', 0xe4503f, T(0, 0, 0, 0, 0.785, 0, 0.8, 0.06, 0.14)).add('box', 0xe4503f, T(0, 0, 0, 0, -0.785, 0, 0.8, 0.06, 0.14)).build(), plain); scene.add(aimOk, aimNo)
await rr.warm(scene, cam)

// the fish that comes for your bait
const hunter = swimmer(); let hunt = V()

// ---------- input ----------
const keys = {}, move = { x: 0, y: 0 }; let hold = false, pressed = false, alt = false, jumpReq = 0, started = false
const tapping = () => save.opt.tap && (G.mode === 'reel' || G.mode === 'haul'), press = () => { if (touch && ui.advance) return ui.advance(); G.taps = (G.taps || 0) + 1; if (tapping()) { hold = !hold; if (hold) pressed = true; return } if (!hold) pressed = true; hold = true }, release = () => { if (!tapping()) hold = false }
const busy = () => !started || G.mode === 'talk' || ui.panel || ui.chatting
// what is in the five quick places right now: tools you own, and bait and food you still have
const owns = (k) => k === 'rod' || !!save.tools[k] || have(k) > 0, slots = () => save.belt.map((k) => (k && owns(k) ? k : null)), inSea = () => G.mode === 'walk' && P.swim
const panelKeys = () => ({ KeyL: 'log', KeyI: 'bag', KeyB: 'board', KeyC: 'style', KeyJ: 'today', KeyN: 'map', KeyK: 'craft', KeyU: 'skills', KeyO: dev.on ? 'dev' : null })
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea')) return
  if (e.repeat) { if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); return }
  if (ui.advance && ['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); return ui.advance() }
  if (e.code === 'Tab') { e.preventDefault(); if (styling()) return; return ui.$('sheet').dataset.kind === 'board' && ui.panel ? ui.close() : started && (ui.panel ? (ui.close(), go('board')) : go('board')) }
  if (mapping() && /^(Key[WASDQ]|Shift(Left|Right)|Space)$/.test(e.code)) { e.preventDefault(); keys[e.code] = true; if (e.code === 'Space') jumpReq = 0.12; return } // you can walk on while the map is open
  if (ui.panel) { const k = panelKeys()[e.code]; if (['Escape', 'KeyE'].includes(e.code) || (k && k === G.panel)) { e.preventDefault(); ui.close() } else if (k && G.mode === 'walk' && started) { ui.close(); go(k) } return } // the key that opened it closes it too
  if (styling()) { if (['Escape', 'KeyC'].includes(e.code)) closeStyle(); return }
  ctrlAlone = e.code === 'ControlLeft' || e.code === 'ControlRight'; if (e.ctrlKey && !ctrlAlone && started && /^(Key[ADEFGSPR]|Digit\d)$/.test(e.code)) e.preventDefault() // Ctrl held a moment too long must not bookmark or save the page: the key would then never be let go
  keys[e.code] = true
  if (!started || e.ctrlKey && !ctrlAlone) return
  if (steering() && !ctrlAlone) grab()
  if (e.code === 'KeyR') return useForce()
  if (G.spy && e.code === 'Escape') return spy(false)
  if (e.code === 'KeyP') return firstPerson(!save.first)
  if (e.code === 'KeyX') return nextBait()
  if (e.code === 'KeyE') press()
  if (e.code === 'KeyF') alt = true
  if (e.code === 'Space') { e.preventDefault(); if (G.fishing()) press(); else jumpReq = 0.12 }
  if (e.code === 'KeyM') toggleSound()
  if (e.code === 'KeyV') lockCamera(!save.lock)
  if (e.code === 'Enter' || e.key === '/') { e.preventDefault(); return openChat() }
  if (e.code === 'KeyT') talkKey(true)
  if (e.code === 'Escape' && (G.fishing() || G.mode === 'aim')) return G.stop()
  if (G.mode !== 'walk') return
  const open = e.code === 'Escape' ? 'menu' : panelKeys()[e.code]; if (open) return go(open)
  if (e.code === 'KeyG' && !P.boat && !P.swim) { P.wave = 2; sfx.hey(save.look.gender) }
  const n = +e.code.slice(5) - 1; if (e.code.startsWith('Digit') && n >= 0 && n < SLOTS) pickSlot(slots()[n] || 'none')
})
addEventListener('keyup', (e) => { keys[e.code] = false; if (ctrlAlone && e.key === 'Control' && started && !ui.panel && !ui.chatting) freeze(!frozen); if (e.key === 'Control') ctrlAlone = false; if (e.code === 'KeyT') talkKey(false); if (e.code === 'KeyE' || e.code === 'Space') release() })
const mapping = () => ui.panel && G.panel === 'map' && ui.$('card').hidden
const letGo = () => { talkKey(false); sink = false; for (const k in keys) keys[k] = false; release(); stick = look = null; move.x = move.y = 0; ui.stick(null) }
addEventListener('blur', letGo)
let stick = null, look = null, sink = false, ctrlAlone = false
// Ctrl hides the cursor and lets the mouse turn the view on its own. While you aim it is hidden too
let frozen = false; const locked = () => document.pointerLockElement === canvas, grab = () => { if (!locked() && !touch) canvas.requestPointerLock?.()?.catch?.(() => {}) }, ungrab = () => { if (locked() && !frozen) document.exitPointerLock() }
// browsers only lock the mouse after a click or an ordinary key, not Ctrl alone. Until then the cursor is hidden and the mouse still turns the view
const steering = () => locked() || (frozen && started && !ui.panel && !ui.chatting && !ui.advance && G.mode !== 'style' && G.mode !== 'show')
function freeze(v) { if (touch) return; frozen = v; if (v) { grab(); ui.toast('The mouse turns the view now. Press Ctrl again to get the cursor back', 3200) } else ungrab() }
let quietT = 0, lastMove = 0 // browsers send one wild jump when the mouse is locked, and now and then in between: those are left out
const calm = (e) => { const m = Math.hypot(e.movementX, e.movementY), ok = performance.now() > quietT && m < Math.max(140, lastMove * 4 + 60); lastMove = ok ? m : lastMove * 0.5; return ok }
document.addEventListener('pointerlockchange', () => { quietT = performance.now() + 140; lastMove = 0; if (!locked()) { look = null; if (frozen && !ui.panel && !ui.chatting && document.hasFocus()) frozen = false } })
const turnView = (dx, dy, raw) => {
  if (G.mode === 'reel' && hold && G.fight) { if (!raw) G.fight.drag = clamp((G.fight.drag || 0) + dx / 70, -1, 1); return } // while you reel, pulling sideways steers the fish
  if (!raw && G.mode !== 'style') { dx *= save.sens; dy *= save.sens * save.opt.upDown * (save.opt.flip ? -1 : 1) } if (G.spy) { const k = Math.tan(cam.fov * Math.PI / 360) * 0.55; dx *= k; dy *= k * 1.5 }
  if (G.mode === 'aim') { camF.applyAxisAngle(P.dir, -dx * 0.0035); aimUp = clamp(aimUp - dy * 0.003, -1.3, 1.45) }
  else if (G.mode === 'style') P.face.applyAxisAngle(P.dir, dx * 0.012)
  else if (G.mode === 'charge') { camF.applyAxisAngle(P.dir, -dx * 0.005); P.face.applyAxisAngle(P.dir, -dx * 0.005) } // aiming the cast
  else { if (G.fishing() && !G.free) { G.free = true; G.wasPitch ??= pitch; pitch = 0.5 } camF.applyAxisAngle(P.dir, -dx * 0.006); pitch = clamp(pitch + dy * 0.004, -1.5, 1.5); if (save.lock) lookT = 1.2 }
}
let lookT = 0, tapped = null
canvas.addEventListener('pointerdown', (e) => {
  try { canvas.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
  if (document.activeElement?.closest?.('input, textarea')) document.activeElement.blur()
  if (busy()) return
  tapped = { x: e.clientX, y: e.clientY }; if (G.spy && e.pointerType !== 'mouse') { pinch.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; look ??= { id: e.pointerId, x: e.clientX, y: e.clientY }; return }
  if (e.pointerType === 'mouse' && steering() && G.mode !== 'style') { grab(); if (e.button === 0) { press(); G.byMouse = G.mode === 'walk' && save.item !== 'rod' } return }
  if (G.mode === 'style') { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return }
  if (e.pointerType === 'mouse') { if (G.fishing()) { if (e.button === 0 && ['bite', 'reel', 'haul'].includes(G.mode)) press(); look = { id: e.pointerId, x: e.clientX, y: e.clientY } } else if (e.button === 0 && !P.swim && save.item !== 'none' && G.mode === 'walk' && save.item !== 'rod' && !P.room) { press(); G.byMouse = true; look = { id: e.pointerId, x: e.clientX, y: e.clientY } } else look = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  else if ((G.mode === 'reel' || G.mode === 'haul') && e.clientX >= innerWidth * 0.4) { press(); look = { id: e.pointerId, x: e.clientX, y: e.clientY } }
  else if (!stick && e.clientX < innerWidth * 0.5) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; ui.stick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 }) }
  else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }
})
const pinch = new Map(); let gap = 0 // two fingers on the telescope
addEventListener('pointermove', (e) => {
  if (G.spy && pinch.has(e.pointerId)) { pinch.set(e.pointerId, [e.clientX, e.clientY]); if (pinch.size > 1) { const [a, b] = [...pinch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) lens(gap / g); gap = g; if (look?.id === e.pointerId) { look.x = e.clientX; look.y = e.clientY } return } }
  if (steering() && e.pointerType === 'mouse') { if (calm(e) && (!busy() || G.mode === 'aim')) turnView(e.movementX, e.movementY); return }
  if (stick?.id === e.pointerId) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), k = l > 46 ? 46 / l : 1; dx *= k; dy *= k; move.x = dx / 46; move.y = -dy / 46; ui.stick({ x: stick.x, y: stick.y, dx, dy }) }
  if (look?.id === e.pointerId) { turnView(e.clientX - look.x, e.clientY - look.y); look.x = e.clientX; look.y = e.clientY }
  else if (G.mode === 'aim' && e.pointerType === 'mouse' && !G.byMouse && calm(e)) turnView(e.movementX, e.movementY)
})
const up = (e) => {
  pinch.delete(e.pointerId); gap = 0; if (look && G.spy && look.id === e.pointerId && pinch.size) { const [id, [x, y]] = [...pinch][0]; look = { id, x, y }; return }
  if (G.mode === 'style' && tapped && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 6) { const y0 = at(P.dir, P.h).project(cam).y, y1 = at(P.dir, P.h + 2).project(cam).y, y = ((1 - (e.clientY / innerHeight) * 2) - y0) / (y1 - y0) * 2; if (y > -0.1 && y < 2.4 && Math.abs(e.clientX / innerWidth - 0.5 - at(P.dir, P.h + 1).project(cam).x / 2) * cam.aspect < 0.25) tapBody(y) }
  if (G.mode === 'wait' && e.type === 'pointerup' && e.target === canvas && tapped && e.button === 0 && e.pointerType === 'mouse' && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 5) pressed = true // a click, not a drag: reel in
  if (stick?.id === e.pointerId) { stick = null; move.x = move.y = 0; ui.stick(null) } if (look?.id === e.pointerId) look = null; if ((e.pointerType === 'mouse' && !keys.KeyE) || (e.target === canvas && (G.mode === 'reel' || G.mode === 'haul'))) release(); if (!hold) G.byMouse = false
}
addEventListener('pointerup', up); addEventListener('pointercancel', up)
// the telescope: G.lens is how wide it sees, in degrees. The narrower, the closer things look
const LENS = [2.2, 26], lens = (k) => { G.lens = clamp(G.lens * k, ...LENS); ui.lens(50 / G.lens) }
canvas.addEventListener('wheel', (e) => { if (G.spy) return lens(Math.exp(clamp(e.deltaY, -240, 240) * 0.0016)); if (save.first) { if (e.deltaY > 0) firstPerson(false); return } if (e.deltaY < 0 && zoom <= 3.41) return firstPerson(true); save.zoom = zoom = clamp(zoom + e.deltaY * 0.004, 3.4, 14) }, { passive: true })
const act = ui.$('act'), jump = ui.$('jump')
act.addEventListener('pointerdown', (e) => { act.setPointerCapture(e.pointerId); if (busy()) return; press(); if (save.item !== 'rod') look = { id: e.pointerId, x: e.clientX, y: e.clientY } }); for (const t of ['pointerup', 'pointercancel']) act.addEventListener(t, release)
jump.addEventListener('pointerdown', (e) => { jump.setPointerCapture(e.pointerId); if (!busy()) { jumpReq = 0.12; keys.Space = true } }); for (const t of ['pointerup', 'pointercancel']) jump.addEventListener(t, () => (keys.Space = false))
for (const [id, z] of [['nearer', 1], ['wider', -1]]) { const b = ui.$(id); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); G.zooming = z }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => (G.zooming = 0)); b.addEventListener('click', (e) => { if (!e.detail) lens(z > 0 ? 0.7 : 1.43) }) }
ui.$('alt').addEventListener('pointerdown', (e) => { ui.$('alt').setPointerCapture(e.pointerId); if (busy()) return; if (ui.$('alt').textContent === 'Dive') sink = true; else alt = true }); for (const t of ['pointerup', 'pointercancel']) ui.$('alt').addEventListener(t, () => (sink = false))
addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, textarea')) e.preventDefault() })
function toggleSound(v = !save.muted) { save.muted = v; audio.setMuted(v); persist() }
function lockCamera(v) { save.lock = v; persist(); ui.toast(v ? 'Camera locked behind you' : 'Camera free. Drag to look around') }
function firstPerson(v) { if (v === save.first) return; save.first = v; persist(); pitch = v ? 0.05 : 0.27; camK = v ? 1 : 0.4; if (!v) zoom = Math.max(zoom, 5); ui.toast(v ? (touch ? 'Through your own eyes' : 'Through your own eyes. Press P to go back') : 'From behind') }
// bait: X takes the next one you have
const baits = () => Object.keys(ITEMS).filter((k) => ITEMS[k].bait && have(k) > 0)
function setBait(k) { save.bait = k; persist(); hud(); ui.toast(k ? `${ITEMS[k].name} on the hook. ${ITEMS[k].does}` : 'No bait on the hook', 2200) }
function nextBait() { const l = baits(), on = have(save.bait) ? save.bait : ''; if (!l.length) return ui.toast(`You have no bait. Face some water and ${touch ? 'press Dig' : 'press E'} to dig for worms, or buy some at a shop`, 4200); sfx.ui(); if (l.length === 1 && on) return ui.toast(`${ITEMS[on].name} is on your hook, ${have(on)} left. It is all the bait you have`, 2600); setBait(l[(l.indexOf(on) + 1) % l.length]) }
// out of bait? Worms are free, wherever there is ground to dig in, so nobody is ever stuck
let digging = false; function digWorms() {
  if (digging) return; if (P.boat || P.swim) return ui.toast('You have no bait left. Go ashore and dig for worms, or buy some at a shop', 4200)
  digging = true; hold = false; P.wave = 0; sfx.heave(save.look.gender, 0.4); for (let i = 0; i < 3; i++) setTimeout(() => { sfx.thud(); burst(at(ahead(P.dir, P.face, 0.5), P.h + 0.1), P.dir, 9, { pow: 2, s: 0.08, g: 7, c: 0x8a6a42 }) }, i * 230); setTimeout(() => { digging = false; give('worm', 3); setBait('worm'); sfx.pick(); ui.toast('Three worms. One is on your hook already', 2800) }, 760)
}
ui.$('bait').onclick = nextBait; ui.$('pow').onclick = () => useForce(); ui.$('map').onclick = () => go('map')
ui.$('quest').onclick = () => go('today'); ui.$('fest').onclick = () => { G.pin = 'fest'; hud() }; ui.$('bmenu').onclick = () => go('menu'); ui.$('rank').onclick = () => go('skills'); ui.$('hot').onclick = () => ui.toast(ui.$('hot').title, 4200); ui.$('event').addEventListener('click', () => { const g = giant.g?.d, e = eventSpot(), b = boilAt(), d = g || e || b; if (!d || mine()) return; const name = g ? GIANTS[giant.g.k].name : e ? (ev.e === 'race' ? raceFish()?.name || 'the race' : 'Ember Isle') : 'the frenzy'; G.pin = { d, name }; hud(); ui.toast(`The arrow points to ${name}`, 2200) }); ui.$('bbag').onclick = () => go('bag'); ui.$('bchat').onclick = () => (ui.chatting ? ui.chat(false) : openChat())
// voice: the microphone button starts it, then turns your microphone on and off; holding T talks only while held
const voiceIcon = () => { const b = ui.$('bvoice'), on = voice.on && !voice.quiet; b.innerHTML = on ? ui.ico.mic : ui.ico.mute; b.classList.toggle('live', on); b.title = voice.on ? 'Click to turn your microphone on or off. Hold T to talk' : 'Voice chat with players near you'; b.setAttribute('aria-label', on ? 'Microphone on' : 'Microphone off') }
let asking = false
async function startVoice(quiet) { if (!VOICE) return false; if (asking || voice.on) return voice.on; asking = true; const why = await voiceOn(); asking = false; if (why) ui.toast(why, 4500); else { hush(!!quiet); ui.toast(quiet ? 'Voice is on. Hold T while you talk' : 'Your microphone is on. Players near you can hear you', 3600) } voiceIcon(); return voice.on }
ui.$('bvoice').onclick = () => { if (!voice.on) return startVoice(false); hush(!voice.quiet); voiceIcon() }
let talking = false; async function talkKey(on) { if (!VOICE || on === talking) return; talking = on; if (!voice.on) { if (on) await startVoice(true); if (!voice.on) return } if (on || talked) { talked = on; hush(!talking); voiceIcon() } } let talked = false
audio.setMuted(save.muted); voiceIcon(); setTimeout(() => finer(), 0)

// ---------- chat ----------
function openChat() { if (!started || G.mode === 'title') return; if (!save.chat) { save.chat = true; ui.$('chat').hidden = false } letGo(); ui.chat(true) }
ui.$('say').onsubmit = (e) => { e.preventDefault(); const x = ui.$('say').firstElementChild.value.trim(); if (x) net.send({ t: 'chat', x }); ui.chat(false) }
ui.$('say').firstElementChild.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); ui.chat(false) } }
// clicking anywhere else puts the chat away. It used to stay open unseen, and then you could not walk
ui.$('say').addEventListener('focusout', (e) => { if (!ui.$('say').contains(e.relatedTarget)) setTimeout(() => { if (ui.chatting && !ui.$('say').contains(document.activeElement) && document.hasFocus()) ui.chat(false) }, 0) })

// ---------- the shared world ----------
const others = () => [...crowd.keys()].filter((id) => id > 0).length // people, without the ones who come for a contest
voice.trouble = (x) => { ui.toast(x, 5000); voiceIcon() }
const nameOf = (id) => (id === net.id ? 'You' : crowd.get(id)?.name || 'Someone')
let scores = null, tellBirds = 0
Object.assign(net.on, {
  welcome(m) { empty(); if (P.room?.def.mine) P.room.id = `own${m.id}`; else if (P.room?.id.startsWith('own')) goOut(); G.visit = 0; setTimeout(tellHouse, 0); for (const q of m.players) met2(arrive(q)); m.boats.forEach((b, i) => { if (b[0] || boats[i] !== P.last) setBoat(i, b, true); else boats[i].seats = b[2] }); m.birds.forEach((t, i) => { if (flock[i]) flock[i].back = t }); P.hp = 100; G.town = m.town; unlock(m.town?.n || 0); G.fest = m.fest; giant.g = null; trip.t = null; if (m.giant) setGiant(m.giant); if (m.trip) setTrip(m.trip); festCall = ''; dev.on = P.safe = false; G.power1 = null; P.fly = false; P.frozen = 0; me.a.form(''); world2(m.world || { grav: 1, wx: null }); setEvent(m.event, true); rivals(m.fest); if (P.boat) leaveBoat(true); if (m.name !== save.name && net.online) ui.line('', `You are ${m.name} here`, 'news') },
  join(m) { met2(arrive(m)); ui.line('', `${m.n} arrived`, 'news') }, left(m) { const q = crowd.get(m.id); if (q) { ui.line('', `${q.name} left`, 'news'); if (m.id > 0) { away.push({ id: m.id, u: q.u, name: q.name, gone: true, at: G.t }); if (away.length > 12) away.shift() } } muted.delete(m.id); leave(m.id) },
  s(m) { for (const p of m.p) if (p[0] !== net.id) heard(p); for (const [i, d, f, v] of m.b) { const b = boats[i]; if (!(P.boat === b && P.seat === 0)) { b.to = { dir: V(...d), face: V(...f) }; if (v != null) b.v = v } } },
  look(m) { if (m.id !== net.id) restyle(m.id, m.l, m.n); else net.name = m.n },
  chat(m) { if (muted.has(m.id)) return; if (save.chat) ui.line(m.id === net.id ? net.name : m.n, m.x); if (m.id !== net.id) { says(m.id, m.x); sfx.ui() } else G.lips = 0.5 + Math.min(4.5, m.x.length * 0.055) },
  race(m) { // somebody landed the legend
    const f = FISH.find((q) => q.id === m.f), mine2 = m.id === net.id; if (mine2) { save.coins += RACE.win; give('starpiece'); sfx.win(true); sfx.hoot(save.look.gender); setTimeout(() => ui.toast(`You were first! ${RACE.win} coins and a star piece for you`, 5000), 1600) } else tried(`${m.n} was first. ${RACE.tried} coins for trying`); if (G.raced) G.raced = 0; ui.line('', `${mine2 ? net.name : m.n} won the race for ${f.name}`, 'news'); persist(); hud()
  },
  story(m) { if (m.id !== net.id) ui.line('', `${m.n} has finished chapter ${m.c} of the story`, 'news') },
  note(m) { ui.toast(m.x) }, thanks(m) { ui.toast(m.p ? 'Thank you for telling us. The owner will look at it' : 'Thank you. It has been sent', 3600) }, full() { ui.toast('That world is full, so you are playing alone', 5000) },
  banned(m) { shutOut(m) }, relay: heardRelay,
  event(m) { if (!m.e && G.raced) tried(`It got away from everybody. ${RACE.tried} coins for trying`); setEvent(m) }, offer(m) { ui.line('', `${m.n} threw an ember stone into the volcano`, 'news') }, world(m) { world2(m) },
  dev(m) { if (m.no) return refused(m.no); if (m.on) { ui.banner('DEV HAS ARRIVED', m.n, 'dev', 5200); ui.line('', `${m.n} has turned Dev Mode on`, 'news'); sfx.dev(); jolt(0.5) } else ui.line('', `${m.n} has turned Dev Mode off`, 'news'); if (m.id === net.id) { dev.on = P.safe = m.on; if (m.on) { if (ui.panel) ui.close(); setTimeout(() => { if (dev.on && !ui.panel) go('dev') }, 5000) } else { P.fly = false; dev.form = ''; if (P.h > ground(P.dir).h + 1) P.air = true } } else { const q = crowd.get(m.id); if (q) { q.dev = m.on; q.el.classList.toggle('dev', m.on) } } },
  form(m) { if (m.id === net.id) { me.a.form(m.z); dev.form = m.z; sfx.magic(); burst(at(P.dir, P.h + 1), P.dir, 26, { pow: 4, s: 0.14, c: 0xffe9a0 }) } else reshape(m.id, m.z) }, power(m) { if (m.id !== net.id) { const q = crowd.get(m.id); if (q) q.power = m.w; return } G.power1 = m.w ? { id: m.w } : null; if (m.w) { sfx.magic(); ui.banner(`You have the power of ${POWERS[m.w].name.toLowerCase()}`, touch ? 'Press the coloured button to use it' : 'Press R to use it', 'good', 3600) } },
  boost(m) { boost(m.k, m.x, m.s); if (m.x) { sfx.magic(); ui.toast(`You feel ${{ speed: 'very fast', luck: 'very lucky', power: 'very strong', breath: 'full of air' }[m.k] || 'different'}`, 3000) } }, gift(m) { save.coins += m.coins; sfx.coin(); ui.toast(`A gift: ${m.coins} coins`, 3000); persist(); hud() },
  giant(m) { const r = setGiant(m); if (m.k) return; if (G.mode === 'haul') G.stop(); if (r?.mine) { const c = 120 + 20 * Math.min(6, r.n) + (r.trip ? 100 : 0); (save.giants ??= {})[r.k] = (save.giants[r.k] || 0) + 1; save.coins += c; give('starpiece', r.first ? 3 : 1); learn(45); gain('power', 30); sfx.win(true); sfx.hoot(save.look.gender); burst(at(P.dir, P.h + 1.8), P.dir, 40, { pow: 5, c: 0xffe08a }); ui.banner(`${GIANTS[r.k].name} is in!`, `Landed by ${r.who}. You pat its nose and let it swim home. ${c} coins`, 'good', 6500); persist(); hud() } else if (r?.lost && P.hauled) ui.toast('It swam off. It will be back, and so will you', 3600); P.hauled = false },
  trip(m) { const r = setTrip(m); if (r?.done) { save.trips = (save.trips || 0) + 1; save.coins += 100; persist() } hud() },
  pull(m) { if (G.mode === 'down') return; G.stop(); if (P.boat) leaveBoat(true); put(offset(V(...m.d), 1.6, 0)); camera(0, true); burst(at(P.dir, P.h + 1), P.dir, 20, { pow: 4 }) }, throw(m) { if (P.room || ['down', 'drown'].includes(G.mode)) return; G.stop(); if (P.boat) leaveBoat(true); P.swim = P.under = false; P.air = true; P.vy = m.v; sfx.jump() },
  froze(m) { if (m.id === net.id) { P.frozen = G.t + m.s; G.stop(); ui.toast('Frozen!') } else { const q = crowd.get(m.id); if (q) q.frozen = G.t + m.s } }, mend(m) { const q = m.id === net.id ? P.mid : crowd.get(m.id)?.mid; if (q) burst(q, q.clone().normalize(), 30, { pow: 6, c: 0xffe9b0, s: 0.16 }) }, banner(m) { ui.banner(m.x, '', 'dev', 6000); ui.line('', m.x, 'news'); sfx.win(true) }, clock(m) { const skew = m.clock - Date.now() / 1000; net.now = () => Date.now() / 1000 + skew }, kick(m) { shutOut({ ...m, kick: !m.ban }) },
  hp(m) { if (m.id !== net.id) { const q = crowd.get(m.id); if (q) { if (m.hp < q.hp) struck(q, crowd.get(m.by)?.dir || (m.by === net.id ? P.dir : null), clamp((q.hp - m.hp) / 22, 0.5, 1.4)); q.hp = m.hp } return } if (m.hp < P.hp) { const blow = clamp((P.hp - m.hp) / 22, 0.4, 1.4); hitstop(0.05 + 0.03 * blow); nudge(0.6 * blow); punch(-2.2 * blow); sfx.whack(0.45 * blow); const from = crowd.get(m.by)?.dir || G.blow, k = clamp((P.hp - m.hp) / 22, 0.5, 1.5); G.blow = null; react(me.a, 'hit', k, from, P.face, P.dir); if (from && !P.boat) { const v = P.dir.clone().sub(from); if (v.lengthSq() > 1e-9) P.vel.addScaledVector(flat(v, P.dir), 3.6 * k) } jolt(0.12 * k); ui.hurt(); sfx.hurt(); if (touch) navigator.vibrate?.(80) } P.hp = m.hp },
  ko(m) { const hit = crowd.get(m.id); if (hit) { hit.hp = 0; hit.mode = 'down' } sfx.ko(); ui.line('', m.id === net.id ? `${m.by ? nameOf(m.by) : WHO[m.w] || 'Something'} knocked you out` : `${m.by ? nameOf(m.by) : WHO[m.w] || 'Something'} knocked out ${nameOf(m.id)}`, 'news'); if (m.id === net.id) { if (ui.panel) ui.close(); if (styling()) closeStyle(); if (ui.chatting) ui.chat(false); ui.dim(false); G.stop(); if (P.boat) leaveBoat(true); P.vel.set(0, 0, 0); G.mode = 'down'; ui.toast('Knocked out. You will wake up at the quay', 3200) } },
  up(m) { const q = crowd.get(m.id); if (q) q.hp = 100; if (m.id === net.id) { P.hp = 100; fade(() => { G.mode = 'walk'; put(START); step(1 / 60); camera(0, true) }); ui.toast('Nobody can hurt you for a few seconds') } },
  boat(m) { setBoat(m.i, m.b); const b = boats[m.i], s = b.seats.indexOf(net.id); if (s >= 0) { if (P.boat !== b) { P.hop = { p: at(P.dir, P.h), k: 0 }; sfx.jump(); P.boat = P.last = b; reset(); camF.copy(b.face); if (s === 0) b.to = null; ui.toast(s ? 'You are along for the ride' : touch ? 'Steer with your left thumb' : 'W and S to row, A and D to steer') } P.seat = s } else if (P.boat === b) leaveBoat(true) },
  door(m) { const q = crowd.get(m.id); if (q) q.open = !!m.o },
  house(m) { // somebody's house: you asked to come in, or you are inside and it changed
    const inside = P.room?.id === `own${m.id}` && !P.room.def.mine, asked = G.visit === m.id; if (m.no) { if (inside) { goOut(); ui.toast(m.gone ? `${m.n} has gone, so the house is locked up` : `${m.n} has closed the door for now`, 3800) } else if (asked) { G.visit = 0; ui.toast(`${m.n} is not letting anyone in right now`, 3000) } return }
    if (inside) return refresh(P.room, cottage(m.h, m.n)); if (asked) { G.visit = 0; if (G.door && G.mode === 'walk' && !P.room) goIn(G.door, cottage(m.h, m.n), `own${m.id}`) }
  },
  shot(m) { const o = V(...m.o); if (o.distanceTo(at(P.dir)) < 110 && !P.room) fire(m.w, o, V(...m.v), false) },
  bird(m) { const b = flock[m.i]; if (!b) return; shootDown(m.i, m.back, G.now); if (m.by === net.id) bagBird(b.kind) },
  news(m) { const f = FISH.find((q) => q.id === m.f); if (m.id !== net.id) ui.line(m.n, `landed ${m.m ? `a ${MUTS[m.m].name.toLowerCase()} ` : ''}${f.name}, ${m.cm} cm`, 'news'); if (f.rare >= 4) setTimeout(() => { ui.banner(`${m.id === net.id ? 'You' : m.n} caught ${/^(the|old) /i.test(f.name) ? '' : 'a '}${f.name}!`, `${RARITY[f.rare].name} fish, ${m.cm} cm`, 'good', 6000); sfx.gong?.() }, m.id === net.id ? 900 : 0) }, scores(m) { scores = m; const e = ui.$('sheet'); if (!e.hidden && e.dataset.kind === 'board') ui.board(m, e.querySelector('nav .on').dataset.t, net.online) },
  fest(m) {
    const was = G.fest?.s, name = region[m.at]?.name; G.fest = m; if (m.s === 'end') cheer(); else rivals(m); if (m.s === 'soon' && was !== 'soon') { ui.line('', `${seasonAt().fest}: a fishing contest at ${name} in one minute`, 'news'); ui.toast(`${seasonAt().fest} starts in one minute`, 4200); sfx.bite() }
    if (m.s === 'on' && was !== 'on') { ui.line('', `The contest at ${name} has started`, 'news'); ui.toast('The contest has started!', 3600); sfx.win(false) }
    if (m.s === 'end') { const r = m.me?.r, won = !r ? 0 : net.online ? (m.n < 2 ? 30 : FEST.many[r - 1] || FEST.all) : FEST.prize[r - 1] || FEST.rest, top = m.top[0]; G.festGone = net.now() + 12; if (G.pin === 'fest') G.pin = null; if (won) { save.coins += won; const extra = r === 1 && (!net.online || m.n > 1) && Object.keys(FURN).find((k) => FURN[k].season === seasonAt().id && !save.furn?.[k]); if (extra) (save.furn ??= {})[extra] = 1; if (r === 1 && (!net.online || m.n > 1)) save.wins++; sfx.win(r < 4); ui.toast(net.online && m.n < 2 ? `Nobody else fished in the contest, so there is no winner. ${won} coins for turning up` : r === 1 ? `You won ${seasonAt().fest}! ${won} coins${extra ? `, and a ${FURN[extra].name.toLowerCase()} for your house` : ''}` : `You came ${ORD(r)} in the contest. ${won} coins`, 6000); persist(); hud() } else ui.toast(top ? `The contest is over. ${top.n} won with ${top.cm} cm` : 'The contest is over', 4000); if (top) ui.line('', `${top.id === net.id ? net.name : top.n} won the contest with ${top.cm} cm`, 'news') }
  },
  rival: hooked,
  town(m) {
    G.town = { n: m.n, got: m.got, need: m.need }; if (m.done == null) return; const o = order(m.done); unlock(m.n); save.coins += TOWN_PAY; sfx.win(true); ui.line('', `The town order is filled: ${o.name}`, 'news'); ui.toast(`The town order is filled! ${o.gives}, and ${TOWN_PAY} coins for you`, 6500); boom(m.n * 77 + 5); persist(); hud()
  },
  boom(m) { boom(m.seed); if (m.by !== net.id) ui.line('', `${m.n} set off the fireworks`, 'news') },
  voice(m) { const q = crowd.get(m.id); if (q) q.voice = m.on }, rtc: heardVoice,
  lost(why) { empty(); if (voice.on) { voiceOff(false); voiceIcon() } if (!why) ui.toast('Lost the connection. You are playing alone until it is back', 4500) }, back() { ui.toast('Back with everyone else') },
})
// muting: by who they are, not by name, so it still holds when they change their name or come back tomorrow
const away = [], met2 = (q) => { if (q?.u && save.hushed?.[q.u]) noise(q.id, true, true) }
function noise(id, on, quietly) { const q = crowd.get(id) || away.find((o) => o.id === id); if (!q) return; const l = (save.hushed ??= {}); if (on) { muted.add(id); l[q.u] = q.name; if (q.el) q.el.querySelector('p').hidden = true } else { muted.delete(id); delete l[q.u] } net.send({ t: 'mute', to: id, on }); if (!quietly) persist() }
function shutOut(m) { const words = `${m.kick ? 'You broke the rules, so you cannot play with others for ten minutes.' : `You broke the rules, so you cannot play with others ${m.until ? `until ${new Date(m.until).toLocaleString([], { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}` : 'any more'}.`} You can still play on your own, and nothing you have is lost. If you think this is a mistake, write to us: Menu, About, Support.`; setTimeout(() => { ui.close(); pause(() => ui.tell(m.kick ? 'Take a short break' : 'You are banned', words, resume)) }, 600) }
let sentT = 0, sentAt = '', still = 0
function tellWorld(dt) { // where you are, twelve times a second, and only when something changed
  if ((sentT += dt) < 0.083 || !net.id) return; sentT = 0; const r = (v) => v.toArray().map((x) => +x.toFixed(5)), b = P.boat
  const m = { t: 'p', d: r(P.dir), f: r(P.face).map((x) => +x.toFixed(2)), h: +P.h.toFixed(2), m: P.pose, k: +P.k.toFixed(2), i: G.mode === 'style' ? 'none' : save.item, b: b ? b.i : -1, r: P.room?.id || '', s: +P.speed.toFixed(1), a: P.air ? 1 : 0, c: save.gear.coat, ...(bob.visible && { o: [...r(bob.position.clone().normalize()), +(bob.position.length() - R).toFixed(2)] }), ...(G.mode === 'show' && G.shown && { w: G.shown }), ...(G.saying && { v: 1 }) }, j = JSON.stringify(m)
  if (j !== sentAt || (still += 1) > 24) { sentAt = j; still = 0; net.send(m) } if (b && P.seat === 0) net.send({ t: 'sail', i: b.i, d: r(b.dir), f: r(b.face), v: +b.v.toFixed(1) })
}
function put(d) { if (P.room) leaveRoom(); P.dir.copy(d); P.h = ground(d).h; reset(); camF.copy(P.face); flat(camF, P.dir); if (P.h < -1.02) { P.swim = true; P.h = -1.12 } }

// ---------- quests ----------
const called3 = (id) => npcs.find((n) => n.id === id).name, inFirst = () => save.story?.c === 0 && save.story.k === 0 // the lesson and the first favour go together; the rest waits until you can fish
let teachT = 0
const skip = () => { quit(); if (!save.taught) { save.taught = 1; if (!baits().length) give('worm', 5); save.bait ||= 'worm' } const jump2 = save.story?.c === 0; tale.skip(); persist(); hud(); if (jump2) { ui.banner('Chapter 2: The lake with no face', 'You may use the boats. Bram is waiting at Maple Mirror', 'good', 5600) } else ui.toast('Fine by me. You can start it again from the menu', 3200) }
// every step opens with a card in the middle of the screen. The note under the map stays for what happens while you do it
let shown = -1, idleAt = 0
function tutor(on) {
  if (!on || shown === save.lesson || G.mode !== 'walk' || ui.panel || ui.chatting) return void (idleAt = G.t); if (G.t - idleAt < 0.7) return
  shown = save.lesson; pause(() => ui.step(card(), () => { ui.close(); skip() }, resume))
}
function teach(now) { // keeps the note under the map in step with what you are doing
  if (!now && G.t - teachT < 0.12) return; teachT = G.t; const on = lesson.on && started && !mine(); ui.lesson(on, skip, G.mode === 'show' || G.mode === 'talk'); tutor(on); if (on) ui.quest(...note(!P.air && G.mode === 'walk' && !P.boat && !P.swim && water().canFish, bagFull()))
}
function taught(ok) { // one step done
  if (!ok) return; sfx.pick(); persist(); hud(); if (lesson.on) return; const once = !save.taught; if (once) { save.taught = 1; save.coins += 30; give('worm', 5) } sfx.win(true); persist(); hud(); setTimeout(() => { ui.banner('Now you can fish', once ? 'Thirty coins and five worms to start you off' : 'You have done this before, and it shows', 'good', 5600); hud() }, 300)
}
function hud() {
  if (save.bait && !have(save.bait)) save.bait = ''; ui.bait(save.bait, have(save.bait), save.item === 'rod'); ui.coins(save.coins); ui.bag(save.bag.length, bagSize(save.gear)); ui.belt(slots().map((id) => id && (ITEMS[id] ? { id, name: ITEMS[id].name, n: have(id) } : { id, name: TOOLS[id]?.name || 'Fishing rod' })), save.item, save.bait, pickSlot); ui.hot(save.hot || 0, heat()); const s = tale.note(called3)
  if (s) ui.quest(...s)
  else if (jobs().some(isReady)) { const j = jobs().find(isReady); ui.quest(`Back to ${j.name}`, j.title) }
  else { const c = FISH.filter((f) => save.log[f.id]).length; ui.quest(c === FISH.length ? 'Every fish found' : 'Fill the catch log', `${c} of ${FISH.length} kinds caught`) }
  for (const m of npcs) m.mark.visible = jobs().some((j) => j.who === m.id && isReady(j)) || (tale.wants(m.id) && (!lesson.on || inFirst()))
  const pin = pinned(); if (pin) ui.quest(pin.title, pin.task); teach(true); if (mine()) ui.quest(TRIPS[trip.t.r].name, trip.t.at === 2 ? 'Pull in the giant' : `${['First', 'Second'][trip.t.at]} stop: ${trip.t.got} of ${trip.t.need} fish`)
}
// something from the notice board you asked the arrow to show: 'gold', 'fest', 'town' or a daily request by number
function pinned() {
  const p = G.pin; if (p == null) return null
  if (p.d) { if (angle(p.d, P.dir) * R > 4) return { d: p.d, title: p.name, task: 'Follow the arrow' }; G.pin = null; ui.toast('Here you are'); return null }
  if (p === 'gold') { const d = goldDir(); if (d) return { d, title: 'Golden chest', task: 'Dive where the arrow leads' } }
  if (p === 'fest' && G.fest && G.fest.s !== 'end') return { d: region[G.fest.at].dir, title: 'Fishing contest', task: region[G.fest.at].name }
  if (typeof p === 'number') { const j = jobs()[p], d = page(); if (!d.paid[p]) { const who = npcs.find((n) => n.id === j.who); if (isReady(j)) return { d: who.dir, title: `Back to ${j.name}`, task: j.title }; return { d: j.at ? region[j.at].dir : j.chest ? chests.reduce((a, b) => (angle(b.d, P.dir) < angle(a.d, P.dir) ? b : a)).d : null, title: j.title, task: j.task + (j.need > 1 ? `, ${d.n[p]} of ${j.need}` : '') } } }
  G.pin = null; return null
}
// the regions form a chain, so the arrow leads along land instead of across the bay
const CHAIN = ['tropic', 'harbor', 'lake', 'frost'], STOPS = { harbor: region.harbor.dir, lake: npcs[2].dir.clone() }
function goal() {
  let d = target(); if (!d) return null; if (!CHAIN.includes(regionAt(d).id)) return d
  const a = Math.max(0, CHAIN.indexOf(CHAIN.includes(regionAt(P.dir).id) ? regionAt(P.dir).id : 'harbor')), b = CHAIN.indexOf(regionAt(d).id), lost = !CHAIN.includes(regionAt(P.dir).id)
  if (lost) return b === 1 ? d : STOPS.harbor
  if (CHAIN[a] === 'lake' && b < a && angle(P.dir, STOPS.harbor) > angle(STOPS.lake, STOPS.harbor) + 0.03) return STOPS.lake // round the bay, past Bram's camp
  if (Math.abs(b - a) > 1) d = STOPS[CHAIN[a + Math.sign(b - a)]]
  const crossing = (a === 0 && b > 0) || (a > 0 && b === 0 && a === 1); return crossing && angle(P.dir, d) > angle(WAY, d) - 0.02 && angle(P.dir, WAY) * R > 5 ? WAY : d
}
function target() { if (mine()) return stopAt(); if (lesson.on) return way(npcs); const pin = pinned(); if (pin) return pin.d; if (!tale.done()) return tale.target(npcs); const j = jobs().find(isReady); return j ? npcs.find((q) => q.id === j.who).dir : null }
const ORD = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th')
function tally(e) { const l = count(e); for (const j of l) setTimeout(() => ui.toast(`Today's request is done. Go and see ${j.name}`, 3800), 900); if (l.length) sfx.coin() }
// finished every fish of one place? Returns the prizes you have just earned
function finish() { const out = []; for (const id in COLLECT) if (!save.sets[id] && setOf(id).every((f) => save.log[f.id])) { save.sets[id] = 1; out.push({ over: 'Collection complete', name: COLLECT[id].name, note: `You have caught every fish of ${id === 'open' ? OPEN.name : region[id].name}. This is yours now. Find it under ${COLLECT[id].where}.`, pic: id === 'fen' ? 't_frog' : null }) } return out }
function prizes(l, done) { if (!l.length) return done(); pause(() => { sfx.win(true); ui.prize(l[0], () => prizes(l.slice(1), done)) }) }
// something the story may be waiting for: a catch, something you made, a chest
function onward(e) { const t = tale.task(); if (!tale.event(e)) return; const who = called3(t.who); setTimeout(() => ui.toast(`${who} will want to see this`), 700); told2(`${t.title}: done. Go back to ${who}`); persist(); hud() }
// a favour is handed in
function turned(r) {
  if (!r?.title) { if (r?.on) { ui.toast(r.on.task, 4200); told2(`New favour: ${r.on.task}`) } return }
  learn(40); sfx.win(true); ui.toast(`${r.title} is done. ${r.paid} coins`, 3600); told2(`${r.title} is done. You got ${r.paid} coins`); if (r.on) told2(`New favour: ${r.on.task}`); const news = [], now = tale.chapter()
  if (r.open) news.push([...OPENED[r.open]]); if (r.turned) { net.send({ t: 'story', c: r.turned }); news.push(r.over ? ['The end, and not at all', 'The moon is back. Moonlit fish, legends and harder favours are waiting'] : [`Chapter ${r.turned + 1}: ${now.name}`, `Next stop: ${region[now.at].name}`]) }
  news.forEach(([a, b], i) => setTimeout(() => ui.banner(a, b, 'good', 5400), 900 + i * 5800)); if (r.open === 'moonrod' || r.open === 'lava') swapRod(RODS.findIndex((q) => q.extra === (r.open === 'lava' ? 'lavarod' : 'moonrod')))
}
// which rod you fish with
function swapRod(i) { save.look.rod = i; if (me.a.look) me.a.look.rod = i; if (me.a.hold === 'rod') { me.a.hold = null; me.a.take('rod') } net.send({ t: 'look', look: save.look, name: save.name }); persist() }
// catches in a row. A snapped line, or a fish that slips off, and it starts again
const HEAT = [[10, 'Nothing can stop you'], [5, 'On fire'], [3, 'Warm hands']], heat = () => HEAT.find(([n]) => (save.hot || 0) >= n)?.[1] || ''
function hotter() { save.hot = (save.hot || 0) + 1; save.hotBest = Math.max(save.hotBest || 0, save.hot); const h = HEAT.find(([n]) => n === save.hot); if (h || (save.hot > 10 && save.hot % 5 === 0)) { const c = save.hot * 4; save.coins += c; setTimeout(() => ui.toast(`${save.hot} fish in a row! ${h ? `${h[1]}. ` : ''}Rarer fish are coming closer. ${c} coins`, 4200), 1500) } }
function colder() { const n = save.hot || 0; save.hot = 0; tally({ t: 'lost' }); persist(); hud(); return n > 1 ? ` Your ${n} in a row are over` : '' }
const tried = (x) => { if (!G.raced) return; G.raced = 0; save.coins += RACE.tried; sfx.coin(); setTimeout(() => ui.toast(x, 5000), 700); persist(); hud() } // everybody who went after the legend gets something

// ---------- game ----------
// modes: title | walk | talk | style | charge | fly | wait | bite | reel | show | aim | swing | down | drown | ashore
G.fishing = () => ['charge', 'fly', 'wait', 'bite', 'reel', 'haul'].includes(G.mode)
G.stop = () => { if (G.mode === 'aim') pitch = clamp(save.first ? -aimUp : 0.35 - aimUp, -1.5, 1.5); if (G.wasPitch != null) { pitch = G.wasPitch; G.wasPitch = null } document.body.classList.remove('aiming'); ungrab(); G.mode = 'walk'; hold = false; G.free = false; bob.visible = line.visible = false; hunter.show(false); ui.power(null); ui.fight(null); ui.bang(null); ui.aim(false); U.uBob.value.w = 0; camK = 0.25 }
function pickSlot(id) { if (!ITEMS[id]) return wield(id); if (G.mode !== 'walk') return; if (ITEMS[id].bait) { sfx.ui(); setBait(save.bait === id ? '' : id) } else { useItem(id); persist(); hud() } }
function wield(id) { if (G.mode !== 'walk' || (id !== 'rod' && id !== 'none' && !save.tools[id])) return; save.item = id; me.a.take(id); sfx.ui(); persist(); hud() }
const pause = (f) => { G.mode = 'talk'; P.vel.set(0, 0, 0); P.speed = 0; letGo(); f() }, resume = () => { if (G.mode === 'talk') { G.mode = 'walk'; camK = 0.1 } }
// a way out of anything: here = the nearest free spot, home = the quay
function unstick(home) {
  if (ui.panel) ui.close(); if (styling()) closeStyle(); if (ui.chatting) ui.chat(false); if (['down', 'drown', 'title'].includes(G.mode)) return
  if (showFish) { showFish.drop(); showFish = null; G.shown = null } if (G.spy) spy(false); G.stop(); letGo(); G.who = G.view = null; frozen = false; ungrab(); if (P.boat) leaveBoat(true), net.send({ t: 'ashore' }); P.fly = false; P.frozen = 0; pitch = save.first ? 0.05 : 0.27; going = false; ui.dim(false); ui.$('hurt').classList.remove('black')
  if (P.room) leaveRoom(); let d = START; if (!home) { const far = P.shore && angle(P.shore, P.dir) * R < 40 ? P.shore : START; d = null; for (let m = 0.8; m < 14 && !d; m += 0.8) for (let i = 0; i < 16 && !d; i++) { const q = offset(P.dir, Math.cos(i * 0.393) * m, Math.sin(i * 0.393) * m), g = ground(q); if (g.h > 0.1 && g.h < 9 && !blocked(q, V(0, 0, 0), 0.3) && !molten(q)) d = q } d ??= far }
  put(d); step(1 / 60); camera(0, true); ui.toast(home ? 'Back at Pelican Quay' : 'There. You can move again', 3000)
}
// nothing on screen, yet the game still waits for something to be closed: carry on. This should never happen, but nobody should have to reload
let lone = 0
function watch(dt) {
  const stuck = (['talk', 'show'].includes(G.mode) && !ui.panel && !ui.advance) || (G.mode === 'style' && !styling()); lone = stuck || G.mode === 'down' ? lone + dt : 0
  if (stuck && lone > 1) { lone = 0; if (showFish) { showFish.drop(); showFish = null; G.shown = null } G.stop(); G.who = G.view = null; letGo(); document.body.classList.remove('styling') }
  if (G.mode === 'down' && lone > 9) { lone = 0; P.hp = 100; G.mode = 'walk'; put(START) }
}
// your level as an angler goes up with everything you do
function rise() { const r = rankOf(save.xp); if (save.ranked == null) { save.ranked = 1; save.rank = r.lv; persist() } ui.rank(r); if (r.lv <= save.rank) return; const n = 20 + r.lv * 10; save.rank = r.lv; save.coins += n; sfx.win(false); ui.toast(`Level ${r.lv}! ${(r.lv - 1) % 3 ? '' : `You are now called: ${titleOf(r.lv)}. `}${n} coins for you`, 4200); persist(); hud() }
const learn = (n) => (save.xp.catch = +((save.xp.catch || 0) + n).toFixed(1)) // counts for your level only, not for a skill
// a line in the chat, so that you can read it again later
const told2 = (x) => ui.line('', x, 'quest')
const bagFull = () => save.bag.length >= bagSize(save.gear)
const state = () => ({ far: zoom < 6 ? 5 : zoom < 8.6 ? 7 : 10, gfx: save.gfx, today: page().paid.filter(Boolean).length, online: net.online, solo: net.solo, players: others(), name: net.name || save.name, lock: save.lock, muted: save.muted, chat: save.chat, voice: voice.on, first: save.first, sens: save.sens, dev: dev.on, level: save.gfx.level, ...Object.fromEntries(Object.entries(save.opt).map(([k, v]) => [`o_${k}`, v])) })
function finer() { const o = save.opt; audio.loud(o); const r = document.documentElement; r.style.setProperty('--zoom', o.size); document.body.classList.toggle('nohints', !o.hints); ui.quiet = !o.news }
function setPlace({ id, i, from }) { const b = save.belt; if (i == null) { if (from != null) b[from] = null; return } if (!id) return; const was = b.indexOf(id); if (was >= 0) b[was] = b[i]; b[i] = id }
// your progress as a file, and back again
function keepCopy() { persist(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ game: 'small-fry', at: new Date().toISOString(), save })], { type: 'application/json' })); a.download = 'moonjaw-progress.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); ui.toast('A copy of your progress is in your downloads', 3600) }
function bringCopy() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { try { const d = JSON.parse(await f.files[0].text()), s = d.save; if (d.game !== 'small-fry' || !s || typeof s.gear !== 'object' || typeof s.log !== 'object' || !Array.isArray(s.bag)) throw 0; if (!confirm('Replace what you have now with this copy?')) return; Object.assign(save, fresh(), s); persist(); location.reload() } catch { ui.toast('That file is not a copy of Moonjaw', 3600) } }; f.click() }
// carry something out of the bag and it lies at your feet. Only you can see it, so nobody can hand anything to a stranger or have it taken away
function dropIt(k) {
  if (k === 'rod' || TOOLS[k]) return ui.toast('You keep that one. You can take it out of a quick place, though', 3200); if (!have(k)) return; if (ITEMS[k].keep) return ui.toast('Better keep that. You will need it', 2600)
  if (P.boat || P.swim || P.room) return ui.toast(P.room ? 'Not in here. Go outside first' : 'It would sink. Go ashore first', 2800); spend(k); const d = ahead(P.dir, P.face, 1), ok = Math.abs(ground(d).h - P.h) < 1 && ground(d).h > -0.2 && !blocked(d, P.dir, 0.2); lay(ok ? d : P.dir.clone(), k, 180); sfx.plop(); ui.toast(`${ITEMS[k].name} is on the ground. It stays there for three minutes, and only you can see it`, 3600)
}
function goHome() { persist(); hangUp(); if (voice.on) voiceOff(); location.reload() } // back to the start screen: everything is saved on this device
function go(what) { // every panel and the editor
  if (!started || !['walk', 'talk'].includes(G.mode) || ui.advance) return
  if (!ui.$('card').hidden) { ui.close(); if (G.mode !== 'walk' || ui.panel) return } // finish what the card was for first
  if (ui.chatting) ui.chat(false); sfx.ui(); if (what !== 'map') letGo(); else { stick = look = null; move.x = move.y = 0; ui.stick(null); release() } G.panel = what; const back = () => go('menu')
  if (what === 'menu') ui.menu(state(), go)
  if (what === 'log') ui.log(save)
  if (what === 'today' || what === 'town') notice(what)
  if (what === 'graphics') { const show = () => ui.graphics(save.gfx, (k, v) => { if (k === 'back') return go('settings'); picture(k, v); ui.keep = true; show() }); show() }
  if (what === 'resume') return ui.close()
  if (what === 'home') return goHome()
  if (what === 'stuck') return ui.stuck((k) => (k === 'back' ? back() : unstick(k === 'home')))
  if (what === 'bag' || what === 'craft' || what === 'skills') { const act = (k, v) => { if (k === 'cheap' && save.bag.length) { const i = save.bag.reduce((a, b, j) => (b.price < save.bag[a].price ? j : a), 0), [b] = save.bag.splice(i, 1); ui.toast(`${ui.called(b)} swims free`); if (P.room == null && height(P.dir) < 0) splash(P.dir, 8, 0.6) } if (k === 'free') { const [b] = save.bag.splice(v, 1); if (b) { ui.toast(`${ui.called(b)} ${b.k === 'bird' ? 'flies' : 'swims'} free`); sfx.pick() } } if (k === 'drop') dropIt(v); if (k === 'rod') { swapRod(v); wield('rod'); ui.toast(`You fish with the ${v ? RODS[v].extra ? RODS[v].name.toLowerCase() : 'usual' : 'usual'} rod now`, 2200) } if (k === 'hold') wield(v); if (k === 'belt') setPlace(v); if (k === 'bait') setBait(save.bait === v ? '' : v); if (k === 'use') useItem(v); if (k === 'craft') craft(RECIPES[v]); persist(); hud() }; act.boost = boosted; act.locked = { craft: !tale.open('craft') }; if (what === 'craft' && act.locked.craft) return ui.toast(tale.why('craft'), 3800); ui.bagPanel(save, bagSize(save.gear), act, what === 'bag' ? 'items' : what) }
  if (what === 'map') openMap(ui.map((g) => (g === 'me' ? turnTo(P.dir) : closer(g === 'near' ? 1.45 : 1 / 1.45))), places, (d, name) => { if (dev.on && G.devMap) { G.devMap = false; ui.close(); return teleport(d) } G.pin = { d, name }; hud(); ui.close(); ui.toast(`The arrow points to: ${name}`, 2600) })
  if (what === 'dev') dev.on ? devPanel(devHere) : signIn(() => go('settings'))
  if (what === 'board') { net.send({ t: 'scores' }); ui.board(scores, 'score', net.online) }
  if (what === 'about') ui.about('credits', back)
  if (what === 'welcome') welcome()
  if (what === 'lesson') { ui.close(); if (P.room) goOut(); G.pin = null; again(); shown = -1; persist(); hud(); return }
  if (what === 'keys') ui.on(ui.keys(), '[data-back]', back)
  if (what === 'players') { const list = () => [...crowd.values()].filter((q) => q.id > 0).map((q) => ({ id: q.id, name: q.name, muted: muted.has(q.id) })), show = () => ui.players(list(), state(), (id, who) => { if (id === 'back') return back(); if (id === 'tell') return go2report(who); noise(id, !muted.has(id)); show() }); show() }
  if (what === 'settings') { const show = () => ui.settings(state(), async (k, v) => { if (k === 'back') return back(); if (['graphics', 'dev', 'players'].includes(k)) return go(k); if (k === 'sens') { save.sens = v; return persist() } if (k === 'copy') return keepCopy(); if (k === 'bring') return bringCopy(); if (k.startsWith('o_')) { const slid = typeof v === 'number'; save.opt[k.slice(2)] = slid ? v : v === 'true' ? true : v === 'false' ? false : +v; finer(); persist(); if (!slid) show(); return } if (k === 'level') { picture(k, v); return show() } if (k === 'far') { save.zoom = zoom = +v; persist(); return show() } v = v === 'true'; if (k === 'lock') save.lock = v; if (k === 'first') firstPerson(v); if (k === 'muted') toggleSound(v); if (k === 'chat') { save.chat = v; ui.$('chat').hidden = !v } if (k === 'voice') { if (v && !voice.on) await startVoice(false); else if (!v && voice.on) voiceOff(); voiceIcon() } persist(); if (ui.panel) show() }, ui.$('sheet').dataset.tab || 'easy'); show() }
  if (what === 'boat') { const list = (k) => LISTS[k].map((q, i) => ({ name: q.name, col: q.col, lock: lockedLook(k, i, save), pic: q.model && `x_${q.extra}` })), show = () => ui.boat({ boat: list('boat'), rig: list('rig') }, save.look, (k, v) => { if (k === 'back') return back(); const no = lockedLook(k, v, save); if (no) ui.said = `${LISTS[k][v].name}: ${no}`; else { save.look[k] = v; persist(); net.send({ t: 'look', look: save.look, name: save.name }) } show() }); show() }
  if (what === 'report') { const e = ui.report(state(), async (k, x) => { const about = `${P.room ? P.room.def.name : regionAt(P.dir).name}, ${innerWidth}x${innerHeight}, ${touch ? 'touch' : 'mouse'}`; if (net.online) { net.send({ t: 'report', k, x, about }); ui.close() } else { try { const l = JSON.parse(localStorage.getItem('small-fry-reports')) || []; l.push({ at: new Date().toISOString(), kind: k, text: x, about }); localStorage.setItem('small-fry-reports', JSON.stringify(l.slice(-50))) } catch { /* private mode */ } let ok = false; try { await navigator.clipboard.writeText(`${k === 'idea' ? 'Idea' : 'Bug'}: ${x}\n(${about})`); ok = true } catch { /* no clipboard here */ } ui.close(); ui.toast(ok ? 'Saved and copied. Paste it wherever you like' : 'Saved on this device', 3600) } }, () => go2report()); ui.on(e, '[data-back]', back) }
  if (what === 'style') { if (ui.panel) ui.close(); if (P.boat) return ui.toast('Get out of the boat first'); if (P.swim) return ui.toast('Get out of the water first'); G.mode = 'style'; P.vel.set(0, 0, 0); P.speed = 0; P.face.copy(camF).negate(); flat(P.face, P.dir); if (P.room) P.face.copy(P.room.Z); camK = 0.2; ui.prompt(''); ui.prompt2(''); document.body.classList.add('styling'); openStyle(() => { if (G.mode === 'style') G.mode = 'walk'; camK = 0.15; document.body.classList.remove('styling'); letGo(); if (ui.chatting) ui.chat(false); canvas.focus({ preventScroll: true }) }) }
}
function go2report(who) {
  const list = [...[...crowd.values()].filter((q) => q.id > 0), ...away.filter((q) => G.t - q.at < 840)].map((q) => ({ id: q.id, name: q.name, gone: q.gone }))
  ui.on(ui.reportPlayer(list, state(), who, (id, why, x, mute) => { net.send({ t: 'report', k: 'player', who: id, why, x, about: P.room ? P.room.def.name : regionAt(P.dir).name }); if (mute) noise(id, true); ui.close() }), '[data-back]', () => go(who ? 'players' : 'report'))
}
// the notice board: today's requests, the town and your collections
function notice(tab = 'today') {
  const d = page(), here = P.dir.clone(), at = (id) => (id === 'open' ? OPEN.name : region[id].name), F = G.fest && G.fest.s !== 'end' ? G.fest : null, k = Math.floor((net.now() - FEST.first) / FEST.every) + 1
  ui.today({ tab, jobs: jobs().map((j) => ({ ...j, n: d.n[j.i], paid: d.paid[j.i], ready: isReady(j), pin: G.pin === j.i })), run: save.streak.n, doneToday: save.streak.last === d.day, next: nextBonus(), fest: F && { s: F.s, at: at(F.at), left: Math.max(0, (F.s === 'on' ? F.end : F.start) - net.now()) }, nextFest: Math.max(0, FEST.first + k * FEST.every - net.now()), wins: save.wins, town: G.town, online: net.online,
    season: seasonAt(), left: seasonLeft(), after: SEASONS[(SEASONS.indexOf(seasonAt()) + 1) % 4], isle: isleIn(), giant: giant.g ? 0 : nextGiant(), map: save.map, gold: save.gold != null, goldPin: G.pin === 'gold', golds: save.golds, sky: forecast(here, G.now).map((f) => ({ ...f, at: f.at && at(f.at) })), sets: Object.entries(COLLECT).map(([id, c]) => { const l = setOf(id); return { id, name: at(id), prize: c.name, where: c.where, got: l.filter((f) => save.log[f.id]).length, all: l.length, done: !!save.sets[id] } }) },
  (what, v) => { if (what === 'tab') return notice(v); if (what === 'log') return go('log'); if (what === 'board') return go('board'); G.pin = what === 'job' ? (G.pin === +v ? null : +v) : G.pin === what ? null : what; hud(); if (G.pin != null) { ui.close(); ui.toast('Follow the arrow', 2200) } else notice(tab) })
}
// picture settings: a level sets everything, changing one thing makes it your own mix
function picture(k, v) { const g = save.gfx; if (k === 'level') { g.level = v; Object.assign(g, v === 'auto' ? AUTO : GFX[v]) } else if (k === 'fps') g.fps = v === 'true'; else { g[k] = +v; g.level = Object.keys(GFX).find((q) => ['res', 'shadow', 'grass', 'sky'].every((x) => GFX[q][x] === g[x])) || 'own' } applyPicture(); persist() }
function applyPicture() { const g = save.gfx; rr.sharp = g.res; rr.quality = 1; rr.lite = g.shadow < 2048; perf.cut = 0; rr.shadows(g.shadow); world.lush(g.grass); drops(g.sky); ui.fps(g.fps ? '' : null); perf.done = g.level !== 'auto'; perf.n = perf.sum = perf.prev = 0; resize() }
function talk(n) {
  G.mode = 'talk'; G.who = n; G.view = null; camK = 0; P.vel.set(0, 0, 0); P.face.copy(n.dir).sub(P.dir); hold = false
  const T = (!lesson.on || inFirst()) && tale.hear(n.id, !!(n.shop || n.opens)), j = !lesson.on && jobs().find((x) => x.who === n.id && !page().paid[x.i]); let lines, after = () => {}
  if (T) { lines = T.lines; after = () => turned(T.after()) }
  else if (j && isReady(j)) { lines = j.done; after = () => { const r = pay(j); learn(25); told2(`${j.title} is done. ${n.name} gave you ${r.coins} coins`); sfx.win(true); ui.toast(`${n.name} gave you ${r.coins} coins${r.bonus ? `, and ${r.bonus} more for ${r.run} days in a row` : ''}`, 4600); if (G.pin === j.i) G.pin = null } }
  else if (n.shop) {
    lines = j && !told.has(j.i) ? [...n.hello, j.ask, `${j.task}. There are ${j.pay} coins in it.`] : n.hello; if (j && !told.has(j.i)) { told.add(j.i); told2(`${n.name} asks: ${j.task}. ${j.pay} coins`) }
    after = () => store(n.id)
  } else if (n.opens === 'house' && !tale.open('house')) lines = ['Welcome to Little Haven! We are building something at the back there. Several somethings.', 'Come back when the story of the moon has got a little further. There may be a front door in it for you.']
  else if (n.opens) { lines = j && !told.has(j.i) ? [...n.hello, j.ask, `${j.task}. There are ${j.pay} coins in it.`] : save.met?.[n.id] ? [n.hello[n.hello.length - 1]] : n.hello; if (j && !told.has(j.i)) { told.add(j.i); told2(`${n.name} asks: ${j.task}. ${j.pay} coins`) } (save.met ??= {})[n.id] = 1; after = (s) => (n.opens === 'house' ? pause(() => furnish(hud, resume)) : n.opens === 'cook' ? pause(() => cook(resume)) : n.opens === 'board' ? !s && !lesson.on && go('today') : ui.toast('Stand by a garden bed to plant something', 3000))
  }
  else if (j) { lines = [j.ask, `${j.task}. There are ${j.pay} coins in it.`]; after = () => { ui.toast(`${j.task}. It counts by itself`, 3600); if (!told.has(j.i)) { told.add(j.i); told2(`${n.name} asks: ${j.task}. ${j.pay} coins`) } } }
  else lines = [n.hello[Math.floor(Math.random() * n.hello.length)]]
  ui.talk(n.name, lines, n.i, () => { G.mode = 'walk'; G.who = null; camK = 0.1; const step = met(n.id); if (step && n.id === 'ines') { give('worm', 5); if (!have(save.bait)) save.bait = 'worm' } after(step); persist(); hud(); taught(step) })
}
const sold = (n) => { save.coins += n; gain('trade', n * 0.06); sfx.coin() }
function store(who = 'marlow') {
  const shut = (k) => (k === 'fins' || k === 'tank' ? !tale.open('dive') && tale.why('dive') : k === 'lavarod' ? !tale.open('lava') && tale.why('lava') : k === 'moonrod' ? !tale.open('moonrod') && tale.why('moonrod') : '') || '', deal = (k, g, on, coins, back) => {
    if (k === 'trade' && shut(g.k)) return
    if (k === 'sell') { sold(save.bag.reduce((s, b) => s + priced(b.price), 0)); save.bag = [] } else if (k === 'sellone') { const [b] = save.bag.splice(g, 1); if (b) sold(priced(b.price)) }
    else if (k === 'sellitem') { if (have(g)) { spend(g); sold(priced(ITEMS[g].price)) } } else if (k === 'sellitems') { let n = 0; for (const q in save.items) if (!ITEMS[q]?.keep) { n += priced(ITEMS[q]?.price || 0) * save.items[q]; delete save.items[q] } sold(n) } else if (k === 'bait') { if (save.coins >= on) { save.coins -= on; give(g); sfx.coin() } }
    if (k !== 'trade') { persist(); return hud() } else {
      const sum = on.reduce((s, i) => s + priced(save.bag[i].price), 0), cost = g.part === 'gear' ? GEAR[g.k].cost[save.gear[g.k]] : g.cost; if (cost == null || sum + coins < cost || coins > save.coins) return
      save.bag = save.bag.filter((_, i) => !on.includes(i)); save.coins += back - coins; if (g.part === 'gear') save.gear[g.k]++; else save[g.part][g.k] = true; ui.toast(`${g.name} is yours`)
      if (g.part === 'tools') { save.item = g.k; me.a.take(g.k); if (!save.belt.includes(g.k)) { const e = slots().indexOf(null); if (e >= 0) save.belt[e] = g.k; else ui.toast('It is in your bag. Drag it into a quick place to use it with a key', 4200) } }
    }
    sfx.coin(); persist(); hud(); if (g.k === 'moonrod' || g.k === 'lavarod') swapRod(RODS.findIndex((q) => q.extra === g.k)); store(who)
  }; deal.shut = shut; pause(() => ui.shop(save, deal, resume, who, 'buy', fee()))
}
const spend = (k, n = 1) => { save.items[k] = have(k) - n; if (save.items[k] <= 0) delete save.items[k] }
function craft(r) { if (!r || (r.extra && save.extras[r.extra]) || !Object.entries(r.from).every(([k, n]) => have(k) >= n)) return; for (const k in r.from) spend(k, r.from[k]); sfx.craft(); gain('luck', 2); if (r.extra) { save.extras[r.extra] = true; ui.toast(`${r.name} is yours. Find it under Your look`, 4200) } else { give(...r.give); onward({ t: 'made', id: r.give[0] }); ui.toast(`You made ${r.give[1]} of: ${ITEMS[r.give[0]].name}`) } }
function readLetters() { if (ui.panel) ui.close(); const l = LETTERS.slice(0, save.letters).flat(); if (l.length) pause(() => ui.talk('Edda', l, 3, resume)) }
function dig() { give('brasskey'); save.coins += 150; learn(60); sfx.win(true); burst(at(P.dir, P.h + 0.4), P.dir, 26, { pow: 3.4, s: 0.1, g: 7, c: 0x8a6a42 }); persist(); hud(); told2('You found the brass key Edda hid'); prizes([{ over: 'Buried by the campfire', name: 'A small brass key', note: `It opens every one of Edda's locked boxes. ${have('lockbox') ? 'You have one in your bag already.' : 'They come up on the hook now and then.'} There were 150 coins with it, too.`, pic: 'brasskey' }], resume) }
function useItem(k) { // eat it, drink it or open it
  const u = ITEMS[k]?.use; if (!u || !have(k)) return; if (u.read) return readLetters(); if (u.box && !have('brasskey')) { sfx.miss(); return ui.toast('Locked. There must be a key for it somewhere', 3400) } spend(k); if (u.box) { sfx.win(false); return ui.toast(unlockBox(), 4600) } if (u.open) { sfx.pick(); const n = Math.random(); if (n < 0.45) { const c = 12 + Math.floor(Math.random() * 40); save.coins += c; ui.toast(`Inside: ${c} coins, and a note that says "Good for you"`, 4000) } else if (n < 0.75) { give('pearl'); ui.toast('Inside: a pearl, wrapped in a shopping list', 4000) } else { const z = zones.length && Math.random() < 0.5 ? 'The Old Wreck' : 'The Long Drop'; ui.toast(`Inside: a note. "The best fish of all are at ${z}." It is marked on the world map`, 5500) } return }
  sfx.chomp(); for (const s of ['luck', 'speed', 'power', 'breath']) if (u[s]) boost(s, u[s], u.for); if (u.rest) P.sta = P.breath = 100; if (u.heal) net.send({ t: 'eat' }); ui.toast(`${ITEMS[k].name}. ${{ luck: 'You feel lucky', speed: 'You feel quick', power: 'You feel strong', breath: 'You feel you could swim all day' }[Object.keys(u).find((s) => ['luck', 'speed', 'power', 'breath'].includes(s))] || 'Tasty'}`)
}
const places = () => { const m = npcs.map((n) => ({ d: n.dir, c: '#cf4a38', r: 4, name: n.name })); for (const b of boats) if (!b.off) m.push({ d: b.dir, c: '#2f8a9a', r: 3 }); for (const q of crowd.values()) if (q.dir) m.push({ d: q.dir, c: q.id > 0 ? '#8a4cc0' : '#c88a2a', r: q.id > 0 ? 5 : 3.6, name: q.name }); const e = eventSpot(), g = goldDir(), p = target(); if (giant.g) m.push({ d: giant.g.d, c: '#2f6fae', r: 7, name: GIANTS[giant.g.k].name }); if (isle.on) m.push({ d: ISLE.d, c: '#58b0a0', r: 6, name: 'The Wandering Isle' }); if (e) m.push({ d: e, c: '#ff5a2a', r: 7, name: ev.e === 'race' ? `${raceFish()?.name}, the race` : 'Where it is happening' }); if (boilAt()) m.push({ d: boilAt(), c: '#2fae9a', r: 7, name: 'Feeding frenzy' }); if (g) m.push({ d: g, c: '#c03a28', r: 5, name: 'Golden chest' }); if (p) m.push({ d: p, c: '#f6b820', r: 6, name: 'Where the arrow leads' }); return m }
function teleport(d) { if (P.boat) leaveBoat(true); G.stop(); const f = P.fly; put(d); P.fly = f; step(1 / 60); camera(0, true); burst(at(P.dir, P.h + 1), P.dir, 30, { pow: 5, c: 0xffe9a0 }); sfx.magic() }
function devHere(k, v) { if (!dev.on) return; if (k === 'fly') { P.fly = v === '1'; if (P.fly) { if (P.boat) leaveBoat(true); if (P.room) leaveRoom(); P.swim = P.under = false; P.h = Math.max(P.h, 0) + 0.5; P.vy = 0 } else P.air = true } if (k === 'place') { ui.close(); teleport(offset(region[v].dir, 2, 9)) } if (k === 'goto') { const q = crowd.get(+v); if (q?.dir) { ui.close(); teleport(offset(q.dir, 1.6, 0)) } } if (k === 'map') { G.devMap = true; go('map') } if (k === 'event') devOrder({ do: 'event', x: v, at: regionAt(P.dir).id }) }
function world2(m) { skyWorld.grav = m.grav ?? 1; skyWorld.wx = m.wx || null; dev.grav = skyWorld.grav; dev.wx = skyWorld.wx || '' }
let forceT = 0
function useForce() { // the power somebody gave you
  const p = G.power1 && POWERS[G.power1.id]; if (!p || G.t < forceT || G.mode !== 'walk' || ui.panel || P.room) return; forceT = G.t + p.wait
  if (p.leap) { P.swim = P.under = false; if (P.boat) leaveBoat(true); P.air = true; P.vy = p.leap; P.vel.addScaledVector(P.face, 6); sfx.magic(); return burst(at(P.dir, P.h + 0.3), P.dir, 24, { pow: 6, c: p.col, s: 0.18 }) } if (p.heal) { sfx.magic(); return net.send({ t: 'mend' }) }
  const ray = V(); cam.getWorldDirection(ray); P.face.copy(camF); flat(P.face, P.dir); const from = at(P.dir, P.h + 1.3).addScaledVector(P.face, 0.6); fire(G.power1.id, from, aimAt(G.power1.id, cam, from, ray, P.dir), true)
}
// everything solid that moves, near enough to bump into
const HULL = [-1.15, 0, 1.15]
function solids() {
  bodies.length = 0; if (P.room) return; const near = (d, m) => d.dot(P.dir) > 0.995 && angle(d, P.dir) * R < m
  for (const b of boats) if (!b.off && b !== P.boat && near(b.dir, 6)) for (const m of HULL) bodies.push({ d: ahead(b.dir, b.face, m), r: 0.66, lo: -0.4, hi: 0.75, deck: 0.34 })
  for (const a of herd) if (a.g?.visible && near(a.d, 4)) bodies.push({ d: a.d, r: a.size, lo: a.h - 0.1, hi: a.h + Math.max(0.65, a.tall) })
  for (const q of crowd.values()) if (q.solid && q.dir && !(q.boat >= 0) && near(q.dir, 4)) bodies.push({ d: q.dir, r: 0.3, lo: q.h, hi: q.h + 1.7 })
  for (const n of npcs) if (near(n.dir, 4)) bodies.push({ d: n.dir, r: 0.36, lo: n.h, hi: n.h + 1.8 })
  for (const c of chests) if (P.swim && c.g?.visible && near(c.d, 4)) bodies.push({ d: c.d, r: 0.5, lo: c.h, hi: c.h + 0.5 })
  for (const b of secretBodies()) if (near(b.d, 8)) bodies.push(b)
}
// a stone or an arrow lands: whoever stands close jumps
G.struck = (d) => { scatter(d, 6); for (const n of npcs) if (angle(n.dir, d) * R < 2.4) { react(n.a, angle(n.dir, d) * R < 0.9 ? 'hit' : 'jump', 0.9, d, n.face, n.dir); sfx.hey(n.look?.gender) } }
// a shot that meets a neighbour: they jump, and nobody is the worse for it
G.bump = (a, b) => { for (const n of npcs) { if (angle(n.dir, P.dir) * R > 70) continue; const m = at(n.dir, n.h + 0.95), d = b.clone().sub(a), k = clamp(m.clone().sub(a).dot(d) / Math.max(1e-6, d.lengthSq())); if (a.clone().addScaledVector(d, k).distanceTo(m) < 0.6) { react(n.a, 'hit', 1, a.clone().normalize(), n.face, n.dir); sfx.hey(n.look?.gender); return true } } return false }
G.earn = (n, x) => { save.coins += n; gain('power', 6); learn(12); sfx.coin(); ui.toast(x, 3200); persist(); hud() }
// into the lava: it hurts, and throws you back towards the rim
function burn() {
  if (G.mode === 'down' || P.fly) return; const u = region.ember.dir, out = P.dir.clone().sub(u); if (out.lengthSq() < 1e-9) out.copy(P.face); flat(out, P.dir); G.stopFor?.(); if (G.fishing()) G.stop()
  P.air = P.leapt = P.sure = true; P.vy = 12.6; P.vel.copy(out).multiplyScalar(6.8); P.h = Math.max(P.h, LAVA + 0.05); P.hot = 1; burst(at(P.dir, LAVA + 0.2), P.dir, 34, { pow: 6, s: 0.22, c: 0xff7a2a, g: 9 }); sfx.fizz(); sfx.hurt(); jolt(0.35)
  if (hurt(OUTFITS[save.look.outfit]?.buy === 'fireparka' ? 10 : 20, 'lava')) ui.toast('Hot, hot, hot! Lava burns', 2400)
}
const told = new Set()
const fade = (f) => { const h = ui.$('hurt'); h.classList.add('black'); setTimeout(() => { f(); setTimeout(() => h.classList.remove('black'), 90) }, 170) }
let going = false
function goIn(d, def, id) { if (!def && d.room === 'cottage') { def = cottage(house()); id = `own${net.id}` } if (going) return; going = true; sfx.door(); P.vel.set(0, 0, 0); fade(() => { going = false; if (G.mode !== 'walk') return; reset(); const r = enter(d, def, id); if (!r.open) { world.all.visible = false; for (const b of boats) b.g.visible = false } camF.copy(P.face); pitch = r.open ? 0.2 : 0.42; step(1 / 60); camera(0, true); ui.place(r.def.name) }) }
function leaveRoom() { spy(false); const r = exit(); world.all.visible = true; P.h = ground(P.dir).h; camF.copy(P.face); return r }
// what you can do in the rooms
const stairs = (to) => { if (going) return; const d = P.room.door; leaveRoom(); goIn({ ...d, room: to }) }
const DO = {
  moss: () => { usePlace('moss'); persist(); hud() }, tank: (u) => pause(() => stock(hud, resume, u.k)), nell: () => (tale.open('house') ? pause(() => furnish(hud, resume)) : ui.toast(tale.why('house'), 4000)), cook: () => pause(() => cook(resume)),
  out: () => goOut(), store: () => store(), style: () => go('style'), fish: () => go('log'), up: () => stairs('lamp'), down: () => stairs('light'), spy: () => spy(true),
  read() { const n = LORE[Math.floor(Math.random() * LORE.length)]; sfx.ui(); ui.toast(n, 3200 + n.length * 45) },
  bun() { if (G.now - (G.ate ?? -99) < 90) return ui.toast('The next tray is still in the oven'); G.ate = G.now; sfx.chomp(); P.sta = P.breath = 100; net.send({ t: 'eat' }); boost('breath', 2, 120); ui.toast('Warm, with a lot of butter. You last longer for 2 minutes', 3400) },
  rest() { if (going) return; going = true; P.vel.set(0, 0, 0); const h = ui.$('hurt'); h.classList.add('black'); setTimeout(() => { going = false; P.sta = P.breath = 100; net.send({ t: 'eat' }); setTimeout(() => h.classList.remove('black'), 90); ui.toast('A good nap. You feel much better', 3000) }, 1300) },
}
function spy(v) { if (!!G.spy === v) return; G.spy = v; camK = 1; pinch.clear(); if (v) { G.lens = 12; lens(1); ui.toast(touch ? 'Pinch, or press + and −, to look closer' : 'Roll the wheel, or press + and −, to look closer', 3600) } pitch = v ? 0.4 : 0.2; if (v) camF.copy(P.room.Z); if (P.room) P.room.g.visible = !v; me.a.hand.visible = !v; U.uHaze.value = v ? 0.3 : 1; document.body.classList.toggle('spy', v); sfx.ui() }
function goOut() { if (going) return; going = true; sfx.door(); fade(() => { going = false; if (!P.room) return; leaveRoom(); step(1 / 60); camera(0, true) }) }
function board(b) { if (!b.seats[0] && !tale.open('boat')) { sfx.miss(); return ui.toast(tale.why('boat'), 4200) } if (!b.seats[0] && b.fast > 1 && !tale.open('fast')) { sfx.miss(); return ui.toast(tale.why('fast'), 4200) } net.send({ t: 'board', i: b.i, d: b.dir.toArray(), f: b.face.toArray() }) }
function leaveBoat(forced) { // forced: thrown out or disconnected
  const b = P.boat; if (!b) return; const d = landing(b); P.boat = null; b.v = 0; reset(); if (!forced) net.send({ t: 'ashore' }); if (G.mode === 'down') return
  const to = d || V().copy(b.dir).multiplyScalar(R).addScaledVector(V().crossVectors(b.face, b.dir), 1.75).normalize(); P.face.copy(to).sub(b.dir); P.dir.copy(to); P.h = ground(to).h; flat(P.face, P.dir) // nowhere to stand: over the side, and swim
  if (P.h < -1.02) { P.swim = true; P.h = -1.12; ui.toast(touch ? 'You are swimming. Hold Dive to go under' : 'You are swimming. Hold Q to dive', 3600) } if (P.h < -0.05) { splash(P.dir, 14, 0.9); sfx.splash() }
}
function pickFish(d, pow) {
  const r = watersAt(d).id, own = specialAt(d)?.id, B = ITEMS[save.bait]?.bait || {}, luck = stat('luck') + (B.luck || 0), mad = happening('frenzy') || boiling(d), hot = Math.min(12, save.hot || 0), late = d.dot(U.uSun.value) < 0 || height(d) < -9, wants = (f) => tale.keen(f), strong = sturdy()
  if (strong && racing(d) && Math.random() < 0.4) return raceFish(); if (strong && tale.finale() && d.dot(U.uSun.value) < 0 && angle(d, MOONPATH) * R < 26) { if (Math.random() < 0.65) return FISH.find((f) => f.id === 'moonjaw') }
  let list = FISH.filter((f) => (own === 'lava' || own === 'grotto' || own === 'sky' ? f.at === own : f.at === r || f.at === own) && bitesNow(f, d) && (!f.legend || save.log[f.id] || tale.done()))
  // better lures and longer casts favour the rarer fish; a wanted fish is much keener
  const pick = () => { const w = list.map((f) => { let k = RARITY[f.rare].w * (f.at === own ? 2.4 : 1) * (f.rare ? 1 + (save.gear.lure * 0.32 + pow * 0.35 + (B.rare || 0) + (late ? B.deep || 0 : 0) + luck * 0.06 + hot * 0.07 + (mad ? 1.3 : 0) + (tale.open('house') && save.look.rig === HOUSEBOAT && P.boat ? 0.2 : 0)) * (1 + f.rare * 0.25) : 1); if (own !== 'lava' && !['any', 'day', 'night'].includes(f.when)) k *= 3; if (wants(f)) k = Math.max(k, 45); return k })
    let k = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((k -= w[i]) <= 0) return list[i]; return list[0] }
  const f = pick(); if (f?.rare !== 4 || strong) return f; list = list.filter((q) => q.rare < 4); G.shy = f; return pick() // an ordinary rod cannot hold a legend: it has a look and swims on
}
const sturdy = () => !!RODS[save.look.rod || 0]?.legend, HOUSEBOAT = RIGS.findIndex((q) => q.extra === 'houserig')
const range = () => (pools.some((p) => p.on() && angle(p.d, P.dir) * R < p.r + 4) ? 1.9 : 5.2 + save.gear.rod * 1.6), aimDir = (p) => ahead(P.dir, P.face, 2 + p * range())
const newWait = () => { easyFish.on = teaching(); if (racing(G.cast.to) && !G.raced) { G.raced = 1; if (!sturdy()) ui.toast('It is here! But this rod cannot hold it. You need a moonsilver or obsidian one', 5000) }  hunt.set(0, 0, 0); const near = fishNear(G.cast.to, 2.8); G.f = pickFish(G.cast.to, G.cast.power); G.bait = have(save.bait) ? save.bait : ''; const B = ITEMS[G.bait]?.bait || {}; hunter.be(G.f, looks(G.f, lerp(G.f.cm[0], G.f.cm[1], 0.35)) * (molten(G.cast.to) ? 0.72 : 1)); G.wait = (2.6 + Math.random() * 4.2) * (1 - save.gear.lure * 0.17) * (near ? 0.55 : 1) * (1 - (B.quick || 0)) * (happening('frenzy') || boiling(G.cast.to) || racing(G.cast.to) || atStop() ? 0.35 : 1) * (P.boat && save.look.rig === HOUSEBOAT ? 0.8 : 1); if (G.shy && !easyFish.on) { if (G.t - (G.shyT ?? -999) > 150) { G.shyT = G.t; ui.toast(`${tale.open('moonrod') || save.extras.moonrod ? 'A legend looked at your bait and swam on. Fish with the moonsilver rod to hold one' : 'Something enormous looked at your bait and swam on. An ordinary rod would not hold it'}`, 4600) } G.shy = null } G.nib = Math.floor(Math.random() * 3); G.dip = 0; if (easyFish.on) { G.f = FISH.find((f) => f.id === (easyFish.on === 1 ? 'sardine' : 'mackerel')); hunter.be(G.f, looks(G.f, G.f.cm[0])); G.wait = 2.2; G.nib = 1 } }
const easyFish = { on: 0 }
const hotRod = () => !!RODS[save.look.rod || 0]?.lava, plunge = (d, s) => (molten(d) ? sfx.fizz() : sfx[s]())
function hook() { // hold to reel; when the fish runs, let go before the line snaps
  const f = G.f, haul = !teaching() && !molten(G.cast.to) && Object.keys(save.log).length > 1 && !f.legend && !G.big ? G.next ?? roll() : '', B = ITEMS[G.bait]?.bait || {}, perfect = G.biteT < 0.42, s = Math.min(1, Math.random() ** (B.big ? 0.55 : 1) + (perfect ? 0.14 : 0)); let mut = ''
  if (!haul && !teaching() && Math.random() < MUT * (1 + (stat('luck') + (B.luck || 0)) * 0.13) * (f.legend ? 0.5 : 1)) { let k = Math.random() * Object.values(MUTS).reduce((a, m) => a + (m.tale ? 0 : m.w), 0); for (const id in MUTS) if (!MUTS[id].tale && (k -= MUTS[id].w) <= 0) { mut = id; break } } if (!haul && !mut && !teaching() && tale.done() && f.id !== 'moonjaw' && P.dir.dot(U.uSun.value) < 0 && Math.random() < 0.06) mut = 'moon' // a fish that came out different
  if (perfect) { ui.toast('Perfect strike!', 1300); sfx.pick() } if (G.bait) { spend(G.bait); hud() }
  G.fight = startFight(f, { mut, perfect, haul, size: s - 0.5, hot: molten(G.cast.to), ...(haul && { way: 'run', p: 0.12 }), ...(teaching() && { way: teaching() === 1 ? 'run' : 'leap', p: teaching() === 1 ? 0.1 : 0.3 }), metres: Math.max(3, G.cast.metres), sway: 0, tick: 0, drag: 0, cm: Math.round(lerp(f.cm[0], f.cm[1], Math.pow(s, 1.6)) * (mut === 'giant' ? 1.5 : 1)) }); G.taps = 0; const F0 = G.fight, met = (save.ways ??= {}); if (!haul && F0.way !== 'run' && !met[F0.way] && !F0.hot) { met[F0.way] = 1; ui.toast(WAY_TIP[F0.way], 5200) } else if (G.fight.hot) ui.toast('It is furious! Let go the moment it runs', 2200)
  G.mode = 'reel'; splash(G.cast.to, perfect ? 22 : 14, perfect ? 1.4 : 1.1); sfx.set(perfect ? 1.3 : 1); hitstop(perfect ? 0.1 : 0.06); punch(perfect ? 3.6 : 2.2); nudge(perfect ? 0.6 : 0.42); ring(G.cast.to, 0.9); if (perfect) burst(at(G.cast.to, level(G.cast.to) + 0.3), P.dir, 16, { pow: 3.4, s: 0.06, l: 0.6, c: 0xffe08a, g: 4 })
}
function pull(F, dt) {
  const p = F.p, now = (x) => got.includes(x); F.drag = hold ? F.drag * Math.exp(-1.6 * dt) : 0; const steer = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x + F.drag, -1, 1), got = fightStep(F, dt, { hold, steer, taps: G.taps }, { line: save.gear.line, rod: save.gear.rod, power: stat('power') }); G.taps = 0; F.steer = lerp(F.steer || 0, steer, 1 - Math.exp(-8 * dt))
  if (now('run')) { splash(bobDir(), 12, 1.2); plunge(bobDir(), 'splash'); if (touch) navigator.vibrate?.(40); if (F.hot) jolt(0.16 + p * 0.14) } if (now('leap')) splash(bobDir(), 16, 1.4); if (now('land')) { splash(bobDir(), 20, 1.5); plunge(bobDir(), 'splash') } if (now('miss')) sfx.miss(); if (now('nice')) sfx.pick()
  if (now('last')) { sfx.strain(1); nudge(0.8); punch(3.2); splash(bobDir(), 34, 2.2); ring(bobDir(), 1); hitstop(0.08); if (touch) navigator.vibrate?.([50, 40, 90]) }
  if (F.tension > 0.8 && !F.haul && (F.beat = (F.beat || 0) - dt) < 0) { F.beat = 0.62 - (F.tension - 0.8) * 1.6; sfx.heart(F.tension); if (touch) navigator.vibrate?.(18) } // your heart, when the line is about to go
  if (now('perfect')) { sfx.pick(); sfx.set(1.3); hitstop(0.07); burst(at(bobDir(), level(bobDir()) + 0.8), P.dir, 18, { pow: 3.4, s: 0.07, l: 0.7, c: 0xffe08a, g: 3 }) } if (now('dive')) { sfx.thud(); nudge(0.5); splash(bobDir(), 8, 0.7) } if (now('tug')) { nudge(0.3); sfx.creak?.(); ring(bobDir(), 0.4); me.a.ow = 0.1 } if (now('wrap')) { sfx.strain(0.8); splash(bobDir(), 8, 0.7) } if (now('free') || now('loose')) { sfx.pick(); splash(bobDir(), 14, 1.1) }
  if (hold) { F.tick += dt; if (F.tick > (F.stuck || F.wrap ? 0.2 : 0.075)) { F.tick = 0; sfx.reel() } }
  { // the strain of it: grunts, sweat, dust under your heels, the rod creaking
    const k = F.tension, me3 = (h) => at(P.dir, P.h + h), a = me.a, side = V().crossVectors(P.face, P.dir); F.puff = (F.puff ?? 0.6) - dt * (0.5 + k); if (F.puff < 0 && (hold || F.run)) { F.puff = 0.75 + Math.random() * 0.7; if (k > 0.3) { sfx.heave(save.look.gender, k); a.ow = 0.22 } }
    if (F.run && F.since <= dt * 1.001) { nudge(0.45 + p * 0.3); punch(-1.6 - p * 1.6); sfx.heave(save.look.gender, 1) } if (k > 0.55) nudge((k - 0.55) * 0.75); if (k > 0.6 && hold && (F.creak = (F.creak || 0) - dt) < 0) { F.creak = 0.1 + (1 - k) * 0.3; sfx.strain(k) }
    if (k > 0.45 && Math.random() < dt * 15 * k) drip(me3(1.35).addScaledVector(side, (Math.random() - 0.5) * 0.3), side.multiplyScalar((Math.random() - 0.5) * 2.6).addScaledVector(P.dir, 1.4 + Math.random()).addScaledVector(P.face, -0.8 * Math.random()), P.dir, 0.55, 0.62)
    if (a.stomp && !P.boat && !P.air) { const wet = P.h < -0.05, q = P.dir.clone().addScaledVector(V().crossVectors(P.face, P.dir), a.stomp * 0.16 / R).addScaledVector(P.face, 0.22 / R).normalize(); if (wet) splash(q, 4, 0.5); else for (let i = 0; i < 4; i++) puff(at(q, P.h + 0.06), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.8).addScaledVector(P.face, -0.7).addScaledVector(P.dir, 0.4), P.dir, { l: 0.45, s: 0.07, grow: 1.4, c: 0xcdb891, glow: false, drag: 3 }) } a.stomp = 0
  }
  F.sway += dt * (F.run ? 3.4 : 1.1); ui.fight(F, hold)
  const what = F.haul ? 'something heavy' : F.f.rare > 1 ? 'something rare' : `a ${F.f.name}`
  if (F.end === 'snap') { sfx.snap(); hitstop(0.09); nudge(0.95); punch(-3); react(me.a, 'hit', 1.15, at(P.dir, 0).addScaledVector(P.face, 2).normalize(), P.face, P.dir); me.a.flash = 0; for (let i = 0; i < 4; i++) arc(tipAt(), tipAt().addScaledVector(P.dir, 0.4 + Math.random() * 0.7).addScaledVector(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 1.2), { l: 0.25, w: 0.014, c: 0xffffff, jag: 0.3 }); ui.toast(`Snap! It was ${what}. Let go when it runs.${colder()}`, 3600); G.stop() } else if (F.end === 'slack') { ui.toast(`The line went slack and ${what} slipped off.${colder()}`, 3600); G.stop() } else if (F.end === 'land') F.haul ? pulledUp(F) : land(F)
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
function bagBird(k) { // the first of its kind always fits
  gain('power', 5); learn(6); const isNew = !save.birds[k.id], full = bagFull() && !isNew; if (full) { sfx.miss(); return ui.toast(`${k.name} flew on: your bag is full. Sell something first`, 3800) }
  save.birds[k.id] = (save.birds[k.id] || 0) + 1; save.bag.push({ k: 'bird', id: k.id, price: k.price }); persist(); hud(); if (isNew && G.mode === 'walk') { sfx.win(false); P.vel.set(0, 0, 0); G.mode = 'talk'; letGo(); ui.card(k, {}, resume) } else ui.toast(`${k.name}, into the bag`); packed()
}
const packed = () => { if (bagFull()) { ui.toast('Your bag is full now. Sell at a shop, or let some go from the bag', 4600); told2('Your bag is full. You cannot fish until there is room') } }

// is there water (or lava) to cast into, right where you look?
const water = () => { const seen = save.item === 'rod' && !P.air ? [0.15, 0.5, 0.9].map(aimDir).filter(fishable) : [], burns = seen.length && !hotRod() && seen.every(molten); return { seen, burns, canFish: seen.length > 0 && !burns } }
function castHere(hit) {
  if (P.room && save.item !== 'rod') return ui.prompt('', '', ' '); const { seen, burns, canFish } = water()
  const packed = canFish && bagFull(), bare = canFish && !packed && !have(save.bait) && !(lesson.on && save.lesson === 0), some = bare && baits().length > 0; if (bare) { ui.prompt('E', some ? 'Nothing on your hook. Put bait on it first' : P.boat ? 'You have no bait' : 'No bait. Dig for worms', some || P.boat ? 'No bait' : 'Dig'); if (hit && !P.air) { hold = false; if (some) { ui.nobait(); sfx.miss(); ui.toast(touch ? 'No bait, no bite. Press the red button at the bottom to put some on' : 'No bait, no bite. Press X to put some on your hook', 3400) } else digWorms() } return }
  ui.prompt('E', packed ? 'Your bag is full' : canFish ? (molten(seen[0]) ? 'Hold to cast into the lava' : 'Hold to cast') : burns ? 'Too hot for this rod' : '', packed ? 'Bag full' : canFish ? 'Cast' : null)
  if (hit && !P.air) { if (packed) { hold = false; sfx.miss(); ui.toast('Your bag is full. Sell some at a shop, or open your bag and drag one out to let it go', 4600) } else if (canFish) { G.mode = 'charge'; G.power = 0; G.ct = 0; P.vel.set(0, 0, 0) } else ui.toast(burns ? (save.extras.lavarod ? 'This rod would burn. Choose the obsidian one in your bag' : 'This rod would burn. Cole sells an obsidian one that can take it') : 'Face some water to cast', burns ? 4200 : 2200) }
}

let showFish = null
const tmp = V(), tmpA = [0, 0, 0]; let lastR = null, coolT = 0
function step(dt) {
  G.t += dt; const t = G.t; U.uTime.value = t; G.now = started ? net.now() + (G.shift || 0) : t
  G.sun = started ? G.now % DAY : 0; const sa = -1.1 + G.sun * (Math.PI * 2 / DAY); sunAt(G.sun, U.uSun.value); U.uSunV.value.set(Math.cos(sa), 0, -Math.sin(sa)) // the title waits at dawn
  const shut = indoors(); P.room?.tick(t); if (!shut) world.update(dt, t); updateWeather(dt, !started || !G.wxOn); G.wxOn = started
  if ((G.riseT = (G.riseT || 0) - dt) < 0 && started) { G.riseT = 0.7; rise() }
  const walking = G.mode === 'walk' && (!ui.panel || mapping()) && !ui.chatting, room = P.room, boat = P.boat
  if (G.spy) { move.x = move.y = 0; const z = (keys.Equal || keys.NumpadAdd || keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.Minus || keys.NumpadSubtract || keys.KeyS || keys.ArrowDown ? 1 : 0) + (G.zooming || 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); if (z) lens(Math.exp(-z * dt * 1.4)); if (s) camF.applyAxisAngle(P.dir, -s * dt * cam.fov * 0.012) } watch(dt); const near = room || boat || P.swim ? null : npcs.reduce((b, n) => { const d = angle(n.dir, P.dir) * R; return d < 2.3 && (!b || d < b.d) ? { n, d } : b }, null)?.n

  // --- movement ---
  solids()
  let ix = 0, iy = 0
  if (walking) { ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x; iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + move.y }
  if (G.fishing() && !['charge', 'reel', 'haul'].includes(G.mode) && !ui.chatting && !steering()) { const a = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); if (a) turnView(a * dt * 270, 0, true) }
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il } if (il > 0.1) P.wave = 0
  flat(camF, P.dir); lookT -= dt
  const right = V().crossVectors(camF, P.dir), wade = !P.air && !room && !boat && P.h < -0.06 && !P.under
  if (P.frozen > t || G.spy) { ix = iy = 0; jumpReq = 0 }
  if (G.mode === 'drown') { /* see drowning() */ } else if (boat) {
    const old = boat.face.clone(); if (P.seat === 0) { sail(boat, G.mode === 'walk' ? iy : 0, G.mode === 'walk' ? ix : 0, dt) } P.sta = Math.min(100, P.sta + 24 * dt); P.breath = Math.min(100, P.breath + 60 * dt)
    const s = seatOf(boat, P.seat); P.dir.copy(s.dir); P.h = s.h; P.speed = Math.abs(boat.v); P.air = false; if (P.hop) { const H = P.hop, k = Math.min(1, (H.k += dt / 0.55)), p = H.p.clone().lerp(at(s.dir, s.h), smooth(0, 1, k)); P.h = p.length() - R + Math.sin(k * Math.PI) * 1.15; P.dir.copy(p.normalize()); if (k < 1) P.air = true; else { P.hop = null; boat.v += 0.15; boat.bob += 1.2; sfx.thud(); splash(s.dir, 14, 0.9); sfx.splash() } } if (G.mode === 'walk') P.face.lerp(s.face, 1 - Math.exp(-8 * dt)); flat(P.face, P.dir)
    if (save.first) camF.applyAxisAngle(P.dir, Math.atan2(V().crossVectors(old, boat.face).dot(P.dir), old.dot(boat.face))) // your head turns with the boat, and otherwise only when you turn it
    else if (!steering() && (save.lock || Math.abs(boat.v) > 1) && lookT <= 0 && walking) camF.lerp(boat.face, 1 - Math.exp(-(save.lock ? 3.2 : 0.9) * dt))
  } else {
    const lock = save.lock && !room && !save.first && !steering()
    if (il > 0.05 && lock && iy > -0.3) { camF.applyAxisAngle(P.dir, -ix * dt * save.opt.steer * (P.swim ? 1.1 : 1.5)); lookT = Math.min(lookT, 0.25) } else if (lock && lookT > 0 && walking) lookT = 0.3 // walking towards the camera leaves it where it is
    jumpReq -= dt; const I = { x: ix, y: iy, camF, right, room, t, touch, eyes: save.first && started && !G.spy && ['walk', 'swing', 'aim'].includes(G.mode), run: keys.ShiftLeft || keys.ShiftRight || (touch && il > 0.97), up: walking && !!keys.Space, down: walking && (!!keys.KeyQ || sink), jump: () => jumpReq > 0 && walking, used: () => (jumpReq = 0), drown, burn }, was = G.mode, n = Math.ceil(dt / 0.035); for (let i = 0; i < n && G.mode === was; i++) walk(dt / n, I) // in small steps, so a slow computer jumps exactly as high and as quickly
  }
  flat(camF, P.dir); if (save.first && started && G.cast && G.fishing() && G.mode !== 'charge' && !boat) { const to = flat(G.cast.to.clone().sub(P.dir), P.dir), a = Math.atan2(V().crossVectors(to, camF).dot(P.dir), to.dot(camF)); P.face.copy(to.applyAxisAngle(P.dir, clamp(a, -1.1, 1.1))) } // through your own eyes the body turns with you, as far as the line allows
  P.mid = at(P.dir, P.h + 0.85)

  // --- what you can do here ---
  const hit = pressed, other = alt; pressed = alt = false; let pose = boat ? 'sit' : 'idle', pk = 0, bangOn = false; P.wave = Math.max(0, (P.wave || 0) - dt); if (P.wave) pose = 'wave'
  if (boat && P.seat === 0 && G.mode === 'walk') pose = 'row'; if (P.hop) pose = 'idle'
  if (P.swim) { pose = P.under ? 'dive' : P.sta <= 0 && P.speed < 0.7 ? 'drown' : 'swim'; pk = pose === 'drown' ? 0 : clamp(P.vy / 3, -1, 1) }
  coolT -= dt
  if (walking && G.spy) { ui.prompt2(''); ui.prompt('E', 'Step back', 'Back'); if (hit) spy(false) }
  else if (walking && room) {
    const u = useIn(room, P.dir), deco = room.def.mine; ui.prompt2(deco ? 'Decorate' : '', 'Decorate'); if (deco && other) pause(() => decorate(hud, resume)); else if (room.def.cave && !u) castHere(hit); else { ui.prompt('E', u?.label || '', u?.short || ' '); if (u && hit) DO[u.id](u) }
  } else if (walking && P.swim) {
    const b = boatNear(P.dir), q = !b && ledge(), c = chestNear(), v = !c && caveNear(), x = !c && !v && nearby(); if (c && hit) loot(c); if (v && hit) goIn(v); if (x && hit) x.go(); ui.prompt2(b ? 'Get in the boat' : touch ? 'Dive' : '', b ? 'Boat' : 'Dive'); if (other && b) board(b)
    c ? ui.prompt('E', save.gold === c.i ? 'Open the golden chest' : 'Open the chest', 'Open') : v ? ui.prompt('E', 'Swim into the cave', 'Go in') : x ? ui.prompt('E', x.label, x.short) : ui.prompt('Space', q ? 'Climb out' : P.under && P.breath < 45 ? 'Swim up for air' : '', ' ')
  } else if (walking) {
    const rod = save.item === 'rod', { canFish } = water()
    const b = boat ? null : boatNear(P.dir); ui.prompt2(boat ? 'Get out' : b ? (b.seats[0] ? 'Ride along' : 'Get in the boat') : '', boat ? 'Get out' : 'Boat'); if (other) { if (boat) leaveBoat(); else if (b) board(b) }
    const door = !boat && !P.air && doors.find((d) => angle(d.d, P.dir) * R < 1.5), use = !boat && !P.air && spots.find((s) => (!s.on || s.on()) && angle(s.d, P.dir) * R < s.r && s.d.clone().sub(P.dir).normalize().dot(P.face) > -0.2)
    // facing the water beats a neighbour standing behind you
    const find = !near && !door && !G.byMouse && (digNear() ? { label: 'Dig here', short: 'Dig', go: dig } : nearby() || (!(rod && canFish) && pet())) // an animal at your feet must not stop you fishing
    if (near && !P.air && (!canFish || near.dir.clone().sub(P.dir).normalize().dot(P.face) > 0.2)) { ui.prompt('E', `Talk to ${near.name}`, 'Talk'); if (hit) { sfx.ui(); talk(near) } }
    else if (door && !G.byMouse) { const own = door.room === 'cottage', pals = own ? [...crowd.values()].filter((q) => q.id > 0 && q.open).map((q) => [q.id, q.name]) : []; ui.prompt('E', own ? (tale.open('house') ? 'Go home' : 'A cottage, not finished yet') : 'Go inside', own && !tale.open('house') ? ' ' : 'Go in'); if (pals.length) { ui.prompt2('Visit a friend', 'Visit'); if (other) { pause(() => visit(pals, (id) => { G.visit = id; G.door = door; net.send({ t: 'visit', to: id }) }, resume)) } } if (hit) own && !tale.open('house') ? (sfx.miss(), ui.toast(tale.why('house'), 4200)) : goIn(door) }
    else if (use && !G.byMouse) { const say = (v) => (typeof v === 'function' ? v() : v); ui.prompt('E', say(use.label), say(use.short)); if (hit) use.id === 'trip' ? useTrip() : ['bell', 'driftchest'].includes(use.id) ? (usePlace(use.id), persist(), hud()) : ['bed', 'pots', 'taste'].includes(use.id) ? useSpot(use, resume) && pause(() => {}) : use.id === 'board' ? go('today') : use.id === 'boom' ? net.send({ t: 'boom' }) : go('report') }
    else if (giantNear() && !G.byMouse) { ui.prompt('E', `Throw your line to ${GIANTS[giant.g.k].name}`, 'Throw'); if (hit) { if (!rod) wield('rod'); startHaul(); P.hauled = true; ui.$('banner').hidden = true; G.cast = { to: giantAt().clone(), from: tipAt(), k: 0, metres: 20, power: 1 }; G.fight = null; G.mode = 'haul'; hold = false; bob.visible = line.visible = true; bob.position.copy(tipAt()); sfx.cast() } }
    else if (find) { ui.prompt('E', find.label, find.short); if (hit) find.go() }
    else if (rod) {
      castHere(hit)
    } else if (save.item === 'none') ui.prompt('', '', ' ')
    else if (save.item === 'paddle') { ui.prompt('E', '', 'Swing'); if (hit && coolT <= 0) { G.mode = 'swing'; G.ct = 0; G.hit = false; sfx.windup() } }
    else { ui.prompt('E', '', 'Aim'); if (hit && coolT <= 0) { G.mode = 'aim'; document.body.classList.add('aiming'); if (G.byMouse) grab(); G.ct = 0; P.vel.set(0, 0, 0); camK = Math.min(camK, 0.55); aimUp = clamp(save.first ? -pitch : 0.35 - pitch, -1.3, 1.45) } }
  } else if (G.mode === 'aim') {
    const T = TOOLS[save.item]; G.ct += dt; const k = Math.min(1, G.ct / ({ harpoon: 0.55, bow: 0.6, crossbow: 0.5 }[save.item] || 0.4)); P.face.lerp(camF, 1 - Math.exp(-14 * dt)); flat(P.face, P.dir); pose = 'aim'; pk = aimUp; ui.aim(true, k); ui.prompt2(''); ui.prompt(touch ? '' : 'Esc', touch ? '' : 'Drag to aim, let go to shoot', 'Let go')
    if (!hold) { const ray = V(); cam.getWorldDirection(ray); if (k > 0.35) { const from = at(P.dir, P.h + 1.45).addScaledVector(P.face, 0.55); fire(save.item, from, aimAt(save.item, cam, from, ray, P.dir), true); react(me.a, 'hit', clamp(T.dmg / 90, 0.16, 0.5), at(P.dir, 0).addScaledVector(P.face, 2).normalize(), P.face, P.dir); me.a.flash = me.a.ow = me.a.wince = 0; coolT = T.wait } G.stop(); camK = 0.6 }
  } else if (G.mode === 'swing') {
    G.ct += dt; pose = 'swing'; pk = G.ct < 0.14 ? -0.38 * Math.sin(G.ct / 0.14 * 1.57) : G.ct < 0.23 ? lerp(-0.38, 1.16, ((G.ct - 0.14) / 0.09) ** 1.4) : lerp(1.16, 1, smooth(0.23, 0.36, G.ct)); if (!G.hit && G.ct > 0.18) { G.hit = true; swing() } if (G.ct > 0.44) { G.mode = 'walk'; coolT = TOOLS.paddle.wait - 0.44; // wind back, whip through, settle
      hold = false }
  } else if (G.mode === 'charge') {
    // you can still turn while winding up
    const tx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x; P.face.applyAxisAngle(P.dir, -tx * dt * 1.5); if (save.first) camF.copy(P.face)
    G.ct += dt; G.power = 0.5 - 0.5 * Math.cos(Math.min(G.ct * 1.9, 100)); pose = 'charge'; pk = G.power
    ui.power(G.power); ui.prompt2(''); ui.prompt('E', 'Let go to cast', 'Let go')
    if (!hold) {
      const to = aimDir(G.power); ui.power(null)
      if (!fishable(to)) { ui.toast('That would land on dry ground'); G.stop() }
      else if (!have(save.bait)) { ui.nobait(); ui.toast(lesson.on && save.lesson === 0 ? 'Say hello to Ines first. She has worms for you' : 'There is no bait on your hook', 3400); G.stop() }
      else if (molten(to) && !hotRod()) { ui.toast('This rod would burn in there'); G.stop() }
      else { me.a.tip.getWorldPosition(tmp); G.cast = { from: tmp.clone(), to, k: 0, metres: angle(to, P.dir) * R, power: G.power }; G.mode = 'fly'; if (save.bait && !have(save.bait)) save.bait = ''; bob.visible = line.visible = true; sfx.cast() }
    }
  } else if (G.mode === 'fly') {
    pose = 'wait'; ui.prompt(''); G.cast.k += dt / 0.65; const k = Math.min(1, G.cast.k)
    bob.position.lerpVectors(G.cast.from, tmp.copy(G.cast.to).multiplyScalar(R + level(G.cast.to)), k).addScaledVector(P.dir, Math.sin(k * Math.PI) * 2)
    if (k >= 1) { G.mode = 'wait'; splash(G.cast.to, 12, 0.8); plunge(G.cast.to, 'plop'); newWait() }
  } else if (G.mode === 'wait') {
    pose = 'wait'; ui.prompt(touch ? '' : 'E', touch ? '' : 'Reel in', 'Strike'); G.wait -= dt; G.dip = Math.max(0, G.dip - dt * 3.5)
    const close = clamp(1 - G.wait / 2.4)
    hunter.show(close > 0); if (close > 0) { const a = t * 0.9, rad = 3.4 * (1 - close) + 0.42 + hunter.len * 0.35, hot = molten(G.cast.to); let hd = offset(G.cast.to, Math.cos(a) * rad, Math.sin(a) * rad); if (hot && angle(hd, region.ember.dir) * R > 2.6) hd = offset(region.ember.dir, Math.cos(a) * 2.6, Math.sin(a) * 2.6); hunter.face.copy(hunt.lengthSq() ? hd : G.cast.to).sub(hunt.lengthSq() ? hunt : hd); if (hunter.face.lengthSq() < 1e-9) hunter.face.copy(G.cast.to).sub(hd); hunt.copy(hd); hunter.dir = hd; hunter.h = hot ? LAVA + lerp(-0.7, -0.05, close) : Math.max(height(hd) + 0.2, lerp(-1.7, -0.3 - hunter.len * 0.13, close)); if (level(G.cast.to) && !hot) hunter.h = level(G.cast.to) - 0.7; hunter.place(U.uLight.value); if (hot || level(G.cast.to)) hunter.s.visible = false; hunter.beat(dt, 1) }
    if (hit) { ui.toast(close > 0 ? 'Too soon, you scared it' : 'Reeled in'); sfx.plop(); splash(G.cast.to, 5, 0.5); G.stop() }
    else if (G.wait <= 0) {
      if (G.nib-- > 0) { G.dip = 0.45; sfx.nibble(); ring(G.cast.to, 0.35); G.wait = 0.55 + Math.random() * 1.1 }
      else { G.mode = 'bite'; G.biteT = 0; G.bite = easyFish.on ? 3 : 1.45 - G.f.rare * 0.1; sfx.bite(); splash(G.cast.to, 16); if (touch) navigator.vibrate?.(60) }
    }
  } else if (G.mode === 'bite') {
    pose = 'wait'; bangOn = true; G.dip = 1.4; G.bite -= dt; G.biteT += dt; ui.prompt('E', 'Strike!', 'Strike!')
    if (hit) hook(); else if (G.bite <= 0) { ui.toast('It got away. Strike when the float goes under'); G.stop() }
  } else if (G.mode === 'reel') { pose = 'reel'; pk = G.fight.tension; ui.prompt('', '', 'Reel'); pull(G.fight, dt) }
  else if (G.mode === 'haul') { // your end of the giant
    pose = 'reel'; ui.prompt('', '', 'Pull'); ui.prompt2(''); const h = haul(dt, hold); if (!h || h.gone) { if (h) ui.toast('Too far away. Your line slipped off'); G.stop() } else if (h.snap) { sfx.snap?.(); nudge(0.7); ui.toast('Your line snapped. Tie a new one and throw it again', 3200); G.stop() }
    else { pk = h.tension; G.cast.to.copy(giantAt()); const to = flat(giantAt().clone().sub(P.dir), P.dir); P.face.lerp(to, 1 - Math.exp(-5 * dt)); flat(P.face, P.dir); bob.position.lerp(jaw(), 1 - Math.exp(-7 * dt)); ui.haul(h); G.fight = { run: h.run, sway: 0, leap: 0, tension: h.tension } } }
  else if (G.mode === 'show') pose = 'show'
  else if (G.mode === 'down') { pose = 'down'; ui.prompt(''); ui.prompt2('') }
  else if (G.mode === 'drown') { ui.prompt(''); ui.prompt2(''); [pose, pk] = drowning(dt) }
  else if (G.mode === 'ashore') { G.ct += dt; ui.prompt(''); ui.prompt2(''); pk = clamp((G.ct - 1.3) / 1.3); pose = pk ? 'rise' : 'down'; if (G.ct > 2.7) { G.mode = 'walk'; camK = 0.2 } }
  else if (G.mode === 'title') ({ pose, pk } = titleCast(t))
  else { ui.prompt('', '', ui.advance ? 'Next' : ' '); ui.prompt2('') }

  if (G.mode === 'wait' || G.mode === 'bite' || G.mode === 'reel') {
    let d = bobDir(); if (G.mode === 'reel') d = G.fight.spot = (G.fight.spot || G.cast.to).clone().lerp(d, 1 - Math.exp(-12 * dt)).normalize(); stand(bob, d, R + level(d) + (level(d) ? 0 : swell(d, -height(d))) + 0.04 + Math.sin(t * 2.4) * 0.03 - (G.mode === 'reel' ? 0.05 : G.dip * 0.22), P.face); U.uBob.value.set(d.x * R, d.y * R, d.z * R, G.mode === 'wait' ? 0.45 + G.dip : 1)
    if (G.mode === 'bite' && hunter.dir) { hunter.show(true); hunter.tilt = 0; const was = hunter.dir.clone(), k = 1 - Math.exp(-16 * dt); hunter.face.lerp(flat(d.clone().sub(was), was), k * 0.3); flat(hunter.face, d); hunter.hang(d); hunter.dir.lerpVectors(was, hunter.dir, k).normalize(); hunter.place(U.uLight.value); if (level(d)) hunter.s.visible = false; hunter.beat(dt, 2.4) } // it takes the bait in its mouth
    if (G.mode === 'reel') { hunter.show(!G.fight.haul); const a = G.fight.dir || 1, side = V().crossVectors(P.face, P.dir); hunter.face.lerp(side.multiplyScalar(a).addScaledVector(P.face, G.fight.run ? -0.15 : -1.1).normalize(), 1 - Math.exp(-7 * dt)); flat(hunter.face, d); const h0 = hunter.h, t0 = hunter.tilt; hunter.h = G.fight.hot ? LAVA - 0.02 : Math.max(height(d) + 0.12, -0.22 - hunter.len * 0.12); { const L = G.fight.leap > 0 ? 1 - G.fight.leap / 0.95 : 0; if (G.fight.stuck) hunter.h = Math.max(height(d) + 0.1, -1.4 - hunter.len * 0.1); hunter.tilt = L ? (L - 0.5) * 2 : 0; if (L) hunter.h = level(d) - 0.3 + Math.sin(L * Math.PI) * (1 + Math.min(1.3, hunter.len)) } if (level(d) && !G.fight.hot && !(G.fight.leap > 0)) hunter.h = level(d) - 0.7; { const k = 1 - Math.exp(-13 * dt); hunter.h = lerp(h0, hunter.h, k); hunter.tilt = lerp(t0, hunter.tilt, k) } hunter.hang(d); hunter.place(U.uLight.value); if (level(d)) hunter.s.visible = false; hunter.beat(dt, G.fight.leap > 0 ? 4 : G.fight.run ? 3.2 : 1.6); if (G.fight.run && Math.random() < dt * 14) splash(d, 3, 0.8) }
  }
  snags(G.mode === 'reel' && !(level(G.cast.to) > 1) ? G.fight : null, G.cast?.to, dt)
  const bp = bangOn ? bob.position.clone().addScaledVector(P.dir, 0.5).project(cam) : null; ui.bang(bp && { x: (bp.x * 0.5 + 0.5) * innerWidth, y: (-bp.y * 0.5 + 0.5) * innerHeight })
  aimOk.visible = aimNo.visible = false
  if (G.mode === 'charge') { const d = aimDir(G.power), ok = fishable(d), a = ok ? aimOk : aimNo; a.visible = true; stand(a, d, R + (ok ? level(d) + 0.05 : ground(d).h + 0.1), P.face) }

  // --- characters ---
  const a = me.a; P.pose = pose; P.k = pk; if (G.mode === 'title') a.take('rod'); else a.take(G.mode === 'style' ? G.trying : save.item)
  stand(a.root, P.dir, R + P.h + (P.swim && !P.under && !boat && !room ? swell(P.dir, -height(P.dir)) : 0), P.face); animate(a, dt, { speed: boat ? 0 : P.speed, air: P.air, pose, t, k: pose === 'row' ? 1 : pk, swim: P.h < -0.45 && !boat ? 1 : 0, lean: P.lean, push: P.push, ...(pose === 'row' && { grip: grips(boat), beat: boat.beat }), ...(pose === 'reel' && G.fight && { fight: (G.pull = { run: G.fight.run, hold, side: clamp(Math.sin(G.fight.sway) * 1.25, -1, 1), leap: G.fight.leap }) }) })
  { // your lips, your wet clothes, your footsteps
    G.lips = Math.max(0, (G.lips || 0) - dt); mouth(a, dt, G.saying || G.lips > 0, t); const damp = soak(a, dt, { swim: P.swim, wade: P.h < -0.3 && !boat && !P.air, rain: room ? 0 : U.uWx.value.y, warm: !!room || P.hot > 0 }); P.hot = Math.max(0, (P.hot || 0) - dt)
    if (a.plant && !boat && !P.air) tread(P.dir, P.face, a.plant, { h: P.h, on: under(P.dir, P.h, P.on, room), speed: P.speed, damp, room: !!room, size: a.shape === 'giant' ? 3 : a.shape === 'tiny' ? 0.4 : 1, vol: seeing() ? 0.8 : 1 })
    if (damp > 0.35 && !P.swim && Math.random() < dt * damp * 16) { const q = at(P.dir, P.h + 0.5 + Math.random() * 0.8).addScaledVector(P.face, (Math.random() - 0.5) * 0.5).addScaledVector(right, (Math.random() - 0.5) * 0.7); drip(q, V(), P.dir, 0.5, 0.42) } updatePrints(dt)
    if (felt.k > 0.3) { const k = felt.k; if (!P.air && !P.swim && !boat && G.mode === 'walk') react(a, 'brace', Math.min(1.3, k * 1.6)); for (const q of crowd.values()) if (q.a?.dressed && q.solid && !q.a.jar) react(q.a, 'brace', k * 1.4); for (const n of npcs) if (!(n.a.own || n.a).jar) react(n.a, 'brace', k * 1.4); if (k > 0.33) scatter(P.dir, 40); for (const b of boats) b.bob += k * 2 } felt.k = 0
  }
  for (const n of npcs) { const d = angle(n.dir, P.dir) * R; n.a.root.visible = d < 70; const v = routine(n, dt, d); if (d > 70) continue; stand(n.a.root, n.dir, R + n.h, n.face); idle(n.a, dt, t + n.i * 3, d < 5, v); busyHands(n, d); { const f = (n.a.own || n.a).plant; if (f && v > 0.4) tread(n.dir, n.face, f, { h: n.h, on: under(n.dir, n.h, platformAt(n.dir) && { wood: true }), speed: v, vol: clamp(1 - d / 13) * 0.45, damp: 0 }) } mouth(n.a, dt, G.who === n && ui.speaking, t); soak(n.a, dt, { rain: U.uWx.value.y }); n.mark.position.y = 2.15 + Math.sin(t * 4) * 0.06; n.mark.rotation.y = t * 1.5 }
  if (!shut || !P.room) {
    updateShoal(dt, U.uLight.value); { const b = boilAt(); frenzy(dt, U.uLight.value, b && angle(b, P.dir) * R < 90 ? b : started && happening('frenzy') ? wild() : null) } updateTreasure(dt)
    updateBoats(dt, t); updateFlock(dt, G.now, P.mid); updateAnimals(dt); if (started) updateForage(dt)
  } else { hideShoal(); hideAnimals(); hideForage(); for (const b of flock) if (b.b) b.b.g.visible = false }
  G.saying = saying(dt); ownSign(); updateFx(dt); if (started) { updateDangers(dt); updateEvents(dt); forceSign(); updateRivals(dt) } if (!P.room) updateAdrift(dt); foeSign(); updateCrowd(dt, t); updateShots(dt); updateSplash(dt); updateTown(dt); updateHaven(dt); updatePlaces(dt); updateSeason(dt); updateGiants(dt); if (started) updateHunts(dt, lesson.on); teach(); updateVoice(dt); festival(); if (started) tellWorld(dt)

  // --- light, water, sound ---
  const L = U.uLight.value, e = P.dir.dot(U.uSun.value); L.copy(U.uSun.value).addScaledVector(P.dir, -e).addScaledVector(P.dir, 0.6 + Math.abs(e)).normalize()
  if (indoors()) L.copy(room.Y).addScaledVector(room.Z, 0.45).addScaledVector(room.X, 0.3).normalize()
  if (G.mode === 'show' || G.mode === 'style') L.copy(P.dir).multiplyScalar(0.8).addScaledVector(G.mode === 'style' ? tmp.copy(cam.position).sub(P.mid).normalize() : P.face, 0.7).normalize() // light the catch from the front
  a.root.position.toArray(tmpA); U.uPlayer.value.set(tmpA[0], tmpA[1], tmpA[2], wade ? 0.55 + P.speed * 0.06 : 0)
  audio.mood.night = e < 0 ? 1 : 0; ui.sky(partOf(e, P.dir.dot(U.uSunV.value) > 0), wx.kind, KINDS[wx.kind].name); ui.life(P.hp, !!TOOLS[save.item], P.sta, P.breath, P.swim, P.under)
  camera(dt); showBody(!seeing()); drawLine(); placeStyle(); placeWeather()
  U.uUp.value.copy(cam.up); { const s = started && !P.room ? specialAt(P.dir) : null; if (s !== lastS) { lastS = s; if (s) ui.banner(s.name, 'Fish live here that live nowhere else', 'good', 3000) } }
  const here = watersAt(P.dir); if (started && !room && here !== lastR && (here === OPEN ? boat : angle(here.dir, P.dir) < here.r)) { lastR = here; ui.place(here.name) }
  if (started && !shut && !(ui.panel && G.panel === 'map')) minimap(dt)
  if (started) { const go = goal(); if (go && !room) { const to = flat(go.clone().sub(P.dir), P.dir); ui.arrow(Math.atan2(to.dot(right), to.dot(camF)), angle(go, P.dir) * R < 3) } else ui.arrow(0, true) }
}
let lastS = null, forceTold = ''
function forceSign() { const p = G.power1 && POWERS[G.power1.id], left = Math.ceil(forceT - G.t), k = p ? `${G.power1.id}${Math.max(0, left)}` : ''; if (k === forceTold) return; forceTold = k; ui.force(p?.name, left > 0 ? `${left}` : 'Ready', p ? '#' + p.col.toString(16).padStart(6, '0') : '') }
function ownSign() { document.body.classList.toggle('steer', steering()); const e = ui.$('selfspk'), v = !!G.saying && !seeing() && started; if (e.hidden === v) e.hidden = !v; if (!v) return; const p = at(P.dir, P.h + (P.boat ? 1.8 : 2.15)).project(cam); e.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px,${(0.5 - p.y * 0.5) * innerHeight}px) translate(-50%,-100%)` }
// your own eyes: the body steps out of the picture, what you hold stays in it
const seeing = () => (save.first || G.spy) && started && ['walk', 'charge', 'fly', 'wait', 'bite', 'reel', 'haul', 'aim', 'swing'].includes(G.mode)
let bodyOn = true, bodyFor = null; const HID = 9
function showBody(v) { const a = me.a, near = indoors() && cam.position.distanceTo(at(P.dir, P.h + 1.5)) < 1.25; v &&= !near; if (v === bodyOn && bodyFor === a.dressed) return; bodyOn = v; bodyFor = a.dressed; const walk = (o, held) => { held ||= o === a.hand; if (o.isMesh && !held) { if (!v) { o.userData.mask ??= o.layers.mask; o.layers.set(HID) } else if (o.userData.mask != null) { o.layers.mask = o.userData.mask; delete o.userData.mask } } for (const c of o.children) walk(c, held) }; walk(a.root, false) }
let festCall = ''
function festival() { // the contest's own corner of the screen
  const F = started && !P.room ? G.fest : null; if (F?.s === 'end' && net.now() > G.festGone) { G.fest = null; rivals(null) } if (!F) { if (festCall) { festCall = ''; ui.fest(null) } return }
  const left = Math.max(0, Math.ceil((F.s === 'on' ? F.end : F.start) - net.now())), key = `${F.s}${left}${JSON.stringify(F.top)}${F.me?.cm}`; if (key === festCall) return; festCall = key
  ui.fest({ s: F.s, at: region[F.at].name, left, top: F.top.map((q) => ({ ...q, n: q.id === net.id ? 'You' : q.n })), me: F.me && F.me.r > 3 ? `You are ${ORD(F.me.r)}, ${F.me.cm} cm` : F.me ? '' : F.s === 'on' ? 'Nothing from you yet' : '' })
}
function loot(c) {
  gain('luck', 14); const r = openChest(c, inside), first = r.gold && save.golds === 1; save.coins += r.coins; if (G.pin === 'gold' && r.gold) G.pin = null; tally({ t: 'chest' }); onward({ t: 'chest' }); persist(); function inside() {
  hud(); setTimeout(() => sfx.coin(), 260); setTimeout(() => sfx.coin(), 420)
  if (r.gold) { sfx.win(true); setTimeout(() => { if (first && G.mode === 'walk') prizes([{ over: 'The golden chest', name: 'Pirate hat', note: `It was in there under ${r.coins} coins. Find it under Change your look, Hat.`, pic: 't_pirate' }], resume); else ui.toast(`${r.coins} coins from the golden chest!`, 4600) }, 1100) }
  else if (r.whole) { G.pin = 'gold'; hud(); setTimeout(() => prizes([{ over: 'The map is whole', name: 'A golden chest', note: 'The last piece fits. The arrow and the red mark on your map show where to dive.', pic: 'scroll' }], resume), 900) }
  else ui.toast(r.piece ? `You found ${r.coins} coins and a piece of a map! ${r.piece} of ${PIECES}` : `You found ${r.coins} coins`, 3600)
  }
}
function minimap(dt) {
  const m = []; for (const d of doors) m.push({ d: d.d, c: '#8a5a38', sq: 1 }); for (const b of boats) if (b !== P.boat && !b.off) m.push({ d: b.dir, c: '#2f8a9a', r: 3.6, rim: b === P.last && angle(b.dir, P.dir) * R < 140 }); for (const n of npcs) m.push({ d: n.dir, c: '#cf4a38', r: 4 }); for (const q of crowd.values()) if (q.dir && !q.room) m.push({ d: q.dir, c: '#8a4cc0', r: 4.4 })
  m.push(...chestMarks()); const gold = goldDir(); if (gold) m.push({ d: gold, c: '#c03a28', r: 4.6, rim: true }); if (boilAt()) m.push({ d: boilAt(), c: '#2fae9a', r: 5.4, rim: true }); if (ev.e === 'race' && ev.d) m.push({ d: eventSpot(), c: '#ff9a2a', r: 6, rim: true }); if (hidden()) m.push({ d: digSpot(), c: '#c03a28', r: 4.6, rim: true }); const go = target(); if (go) m.push({ d: go, c: '#f6b820', r: 6, rim: true }); drawMap(ui.$('map').firstElementChild, dt, camF, m); ui.north(north(camF))
}
function bobDir() { if (G.mode !== 'reel') return G.cast.to; const F = G.fight, k = clamp(F.dist, 0, 1.15), s = V().crossVectors(flat(G.cast.to.clone().sub(P.dir), P.dir), P.dir), d = P.dir.clone().multiplyScalar(R).addScaledVector(G.cast.to.clone().sub(P.dir).multiplyScalar(R), 0.25 + 0.75 * k).addScaledVector(s, (F.lat * REACHES + Math.sin(F.sway) * 0.4) * (0.35 + 0.65 * k)).normalize(); if (F.hot) { for (let i = 0; i < 20 && !molten(d); i++) d.lerp(G.cast.to, 0.12).normalize(); return d } return fishable(d) || k < 0.3 ? d : G.cast.to }
function pulledUp(F) { // not a fish at all
  splash(bobDir(), 24, 1.4); nudge(0.4); sfx.pick(); G.stop(); learn(10); const got = landed(F.haul); persist(); hud(); if (got.toast) return ui.toast(got.toast, 4600)
  prizes([got.card], () => { if (got.read) { ui.talk('Edda', got.read, 3, resume); if (hidden()) told2('Edda remembers now. Look by the campfire at Maple Mirror') } else resume() })
}
function land(F) {
  const f = F.f, cm = F.cm, mut = F.mut, old = save.log[f.id], best = !old || cm > old.best, had = starsOf(f, old)
  const log = save.log[f.id] = { n: (old?.n || 0) + 1, best: Math.max(cm, old?.best || 0), ...((old?.m || mut) && { m: { ...old?.m, ...(mut && { [mut]: 1 }) } }) }, now = starsOf(f, log), fresh3 = now.filter((s, i) => s && !had[i]).length, price = Math.round(worth(f, cm, mut) * (1 + now.filter(Boolean).length * 0.1) * (F.bonus || 1))
  splash(bobDir(), 34, 1.7); hitstop(0.1, 0.12); punch(3.4); nudge(0.5); sfx.set(1.2); G.stop(); sfx.win(!old || f.rare > 2 || !!mut); gain('power', 6 + f.rare * 7); learn(8 + f.rare * 9); if (mut) burst(at(P.dir, P.h + 2.2), P.dir, 34, { pow: 4, s: 0.13, c: { gold: 0xffc93a, glow: 0x8fffc8, rainbow: 0xff9ad0 }[mut] || 0xcfe0ff }); if (!old || f.rare > 1) sfx.hoot(save.look.gender)
  const end = f.id === 'moonjaw' && tale.finale(); if (teaching()) taught(brought()); hotter(); if (!end) save.bag.push({ k: 'fish', id: f.id, cm, price, ...(mut && { m: mut }) }); onward({ t: 'fish', f }); tally({ t: 'fish', f, cm, part: partAt(P.dir) }); const won = finish(), more = () => { if (won.length) setTimeout(() => { if (G.mode === 'walk') prizes(won, resume) }, 350) }
  if (fresh3) { const n = fresh3 * (10 + f.rare * 10); save.coins += n; starPrize(`${f.name}: ${now.filter(Boolean).length} of 3 stars. ${n} coins`) } persist(); hud(); net.send({ t: 'caught', f: f.id, cm, m: mut })
  if (old && !end) { ui.toast(`${mut ? `${MUTS[mut].name} ` : ''}${f.name}, ${cm} cm${best ? ', your biggest yet' : ''}. Worth ${price} coins`, 3400); packed(); return more() } // one you know goes straight into the bag, and you can cast again
  G.mode = 'show'; camK = 0.1; G.shown = [f.id, cm, mut]; showFish = holdUp(me.a, f, cm, mut, innerWidth < innerHeight ? 0.54 : 0.78)
  ui.card(f, { cm, mut, perfect: F.perfect, price: end ? 0 : price, go: end && 'Let it go' }, () => { if (end) return moonBack(); showFish?.drop(); showFish = null; G.shown = null; if (G.mode === 'show') G.mode = 'walk'; camK = 0.15; packed(); more() })
}
// the end of the story: it gives the moon back, and you let it swim home
function moonBack() {
  showFish?.drop(); showFish = null; G.shown = null; G.mode = 'talk'; const d = G.cast?.to?.clone() || MOONPATH.clone(); splash(d, 44, 2.4); sfx.splash(); sfx.gong?.(); let n = 0
  const glow = setInterval(() => { if (++n > 26) return clearInterval(glow); const a = Math.random() * 6.283, q = offset(d, Math.cos(a) * n * 0.35, Math.sin(a) * n * 0.35); puff(at(q, 0.2), q.clone().multiplyScalar(2), q, { l: 2.2, s: 0.18, c: 0xcfe0ff }); ring(q, 0.7) }, 90); U.uMoon.value = 1
  ui.talk('The sea', ['You hold it for a moment. It is as long as a boat, and it is not angry. It is tired.', 'It opens its mouth, very slowly, and something round and white floats out.', 'The moon lies on the water again, just where it always was. Old Moonjaw looks at it once more, and sinks.'], 2, () => { G.mode = 'walk'; camK = 0.1; sfx.win(true); ui.banner('The moon is back', 'Every island can see it. Go and tell Marlow', 'good', 6500); tale.moon(); persist(); hud() })
}
// stars add up over the whole log, and every so many pay a prize
function starPrize(x) { const n = starCount(save.log); setTimeout(() => ui.toast(x, 3800), 500); told2(x); while (save.starred < STAR_PRIZES.length && n >= STAR_PRIZES[save.starred][0]) { const [k, c] = STAR_PRIZES[save.starred++]; save.coins += c; setTimeout(() => { sfx.win(true); ui.toast(`${k} stars in your log! ${c} coins`, 4600) }, 900) } }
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
const nextGiant = () => { const t = net.now() - GIANT.first; return t < 0 ? -t : GIANT.every - t % GIANT.every }
const tipAt = () => (me.a.tip ? me.a.tip.getWorldPosition(V()) : at(P.dir, P.h + 1.4))
const lip = V(), pullUp = V(), UP = V(0, 1, 0)
function drawLine() {
  if (!line.visible || !me.a.tip) return
  me.a.root.updateWorldMatrix(true, true); const tip = tipAt(), sag = G.mode === 'reel' || G.mode === 'haul' ? 0.5 * (1 - (G.fight?.tension || 0)) : G.mode === 'fly' ? 0.1 : 0.75
  if (G.mode === 'reel' && !G.fight.haul && hunter.dir) { // hooked: the line ends in its mouth, whatever it does, and the float rides on the line just above
    hunter.mouth(lip); const l = pullUp.copy(tip).sub(lip).length(), k = Math.min(0.5, (0.8 + hunter.len * 0.5) / l); bob.position.copy(lip).addScaledVector(pullUp, k).addScaledVector(P.dir, -Math.sin(k * Math.PI) * sag * 0.5); bob.quaternion.setFromUnitVectors(UP, pullUp.divideScalar(l)); return hang(line, tip, lip, P.dir, sag)
  }
  hang(line, tip, bob.position.clone().addScaledVector(P.dir, 0.24), P.dir, sag)
}

// ---------- camera ----------
let fov = 50, camK = 0, fishK = 0, sideK = 0; const cp = V(), ct = V(), cu = V(0, 1, 0)
function clearance(from, dir, max) { // furthest the camera can sit without entering a canopy, a house or a hillside
  let best = max; if (indoors()) return max
  if (!P.under) for (let m = 1.5; m < max; m += 1.1) { const q = tmp.copy(from).addScaledVector(dir, m), r = q.length(); if (r - R < Math.max(0, height(q.divideScalar(r))) + 0.3) { best = Math.max(2.2, m - 0.4); break } }
  const roof = P.room?.open ? [{ c: P.room.g.position.clone().addScaledVector(P.room.Y, 1.7), cr: 1.4 }] : []
  for (const c of [...around(P.dir), ...roof]) {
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
  else if (G.mode === 'style') { G.front ??= P.face.clone(); const tall = cam.aspect < 0.9; const far = tall ? 4.6 : 4.1, rt = V().crossVectors(P.dir, G.front), dx = far * Math.tan(cam.fov * Math.PI / 360) * cam.aspect * styleRoom(); l.copy(eye).addScaledVector(P.dir, tall ? 0.45 : 1.05).addScaledVector(rt, dx); p.copy(eye).addScaledVector(G.front, far).addScaledVector(P.dir, 1.35).addScaledVector(rt, dx) }
  else if (seeing()) { const a = G.mode === 'aim' ? -aimUp : pitch, up = P.boat ? 1.12 : P.swim ? (P.under ? 0.75 : 1.32) : 1.58, k = me.a.root.scale.x; p.copy(eye).addScaledVector(P.dir, up * k + (P.air || P.swim ? 0 : Math.sin(P.stepD * 3.6) * Math.min(1, P.speed / 5) * 0.025)).addScaledVector(camF, G.spy ? 1.1 : 0.12); l.copy(p).addScaledVector(camF, Math.cos(a) * 10).addScaledVector(P.dir, -Math.sin(a) * 10); G.rigid = true; return }
  else if (G.mode === 'aim') { const ray = V().addScaledVector(camF, Math.cos(aimUp)).addScaledVector(P.dir, Math.sin(aimUp)), s = V().crossVectors(camF, P.dir), o = eye.clone().addScaledVector(P.dir, 1.75 + Math.max(0, aimUp) * 0.35).addScaledVector(s, 0.72 + Math.max(0, aimUp) * 0.35); p.copy(o).addScaledVector(camF, -2.5 * Math.cos(aimUp)).addScaledVector(P.dir, aimUp < 0 ? -2.5 * Math.sin(aimUp) : 0); l.copy(p).addScaledVector(ray, 12) }
  else {
    const fish = G.fishing(), z = fish ? Math.min(zoom, 5.6) : P.room ? Math.min(zoom, P.room.open ? 4.4 : 5.4) : G.mode === 'drown' || G.mode === 'ashore' ? Math.min(zoom, 5.2) : zoom * (P.boat ? 1.35 : 1), turn = fish && !G.free, a = turn ? 0.56 : pitch + (P.boat ? 0.06 : 0)
    if (turn) { camF.lerp(P.face, 0.06); if (camF.lengthSq() < 0.02) camF.copy(P.face); flat(camF, P.dir) } fishK = lerp(fishK, turn ? 1 : 0, 0.08) // the camera looks out over the water until you move it yourself
    const up = 1.35 + (P.swim && !P.under ? 0.7 : 0); l.copy(eye).addScaledVector(P.dir, up); sideK = lerp(sideK, fish ? 1 : 0, 0.08); const rt = V().crossVectors(camF, P.dir); if (sideK > 0.001) l.addScaledVector(P.face, 3 * fishK).addScaledVector(rt, 0.5 * sideK + 0.4 * (sideK - fishK))
    // the camera swings round you as far down as there is room for. Past that it stays low, comes closer and tilts up at the sky
    const low = P.under || P.fly ? -1.2 : P.h > 3 && P.air ? -0.5 : 0.05, orb = Math.max(a, low), sky = orb - a, pivot = V().copy(eye).addScaledVector(P.dir, up), back = V().addScaledVector(P.dir, Math.sin(orb)).addScaledVector(camF, -Math.cos(orb))
    { const c = clearance(pivot, back, z * (1 - 0.5 * smooth(0, 1.1, sky))); reach = c < reach || G.cut ? c : lerp(reach, c, 0.06) } // in at once when something is in the way, out again gently
    p.copy(pivot).addScaledVector(back, reach); if (sky > 0) { l.copy(p).addScaledVector(camF, Math.cos(a) * reach).addScaledVector(P.dir, -Math.sin(a) * reach); if (P.room) l.addScaledVector(P.dir, 0.001) } if (!fish && !P.room && !P.swim && P.speed > 1) l.addScaledVector(P.vel, 0.07); if (sideK > 0.001) p.addScaledVector(rt, 0.9 * sideK)
    if (fish && G.cast && molten(G.cast.to)) { l.lerp(at(G.cast.to, LAVA), 0.62 * fishK); p.addScaledVector(rt, 1.3 * fishK).addScaledVector(P.dir, 1.1 * fishK) } // down into the crater
  }
  if (indoors()) { if (G.mode === 'walk') { const far = V().copy(p).sub(eye).dot(camF); keepIn(P.room, p); const lost = Math.max(0, V().copy(p).sub(eye).dot(camF) - far); l.addScaledVector(camF, lost * 1.1); p.addScaledVector(P.dir, -Math.max(0, lost - 1.5) * 0.12) } return } // back against the wall: look over the shoulder into the room, not down on the hair
  if (P.under) { const d = p.clone().normalize(), lo = R + height(d) + 0.4, r = Math.max(lo, Math.min(R - 0.32, p.length())); p.copy(d.multiplyScalar(r)); return } // stay under with the diver
  const d = p.clone().normalize(), min = R + Math.max(ground(d).h, 0) + (G.mode === 'aim' ? 0.25 : 0.45); if (p.length() < min) { const up = min - p.length(); p.copy(d.multiplyScalar(min)); if (G.mode === 'walk' && pitch < 0.05) l.addScaledVector(P.dir, up) }
}
function camera(dt, snap) {
  if (G.mode !== 'style') G.front = null
  const p = V(), l = V(), u = V(); G.cut = snap; const was = G.rigid; G.rigid = false; wantCamera(p, l, u); if (G.rigid) snap = true; else if (was) camK = Math.max(camK, 0.3); camK = Math.min(1, camK + dt * 0.55)
  const k = snap ? 1 : 1 - Math.exp(-lerp(1.6, G.mode === 'aim' ? 26 : 14, camK * camK) * dt); cp.lerp(p, k); ct.lerp(l, k); cu.lerp(u, k).normalize()
  let wide = (cam.aspect < 0.8 ? 64 : 50) + (G.mode === 'walk' && !P.boat ? clamp((P.speed - 5) / 3) * 4 : 0) + (P.under ? 6 : 0) + (G.rigid && !G.spy ? 16 : 0) ; if (G.spy) wide = G.lens; feel.kick = Math.abs(feel.kick) < 0.02 ? 0 : feel.kick * Math.exp(-9 * dt); if (Math.abs(fov - wide) > 0.005 || cam.fov !== fov - feel.kick) { fov = lerp(fov, wide, G.spy ? 1 - Math.exp(-11 * dt) : snap ? 1 : 1 - Math.exp(-4 * dt)); cam.fov = fov - feel.kick; cam.updateProjectionMatrix() }
  cam.position.copy(cp); if (indoors()) keepIn(P.room, cam.position); if (shake > 0) { const s = shake * shake * 0.5 * save.opt.shake; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s } cam.up.copy(cu)
  if (G.dread > 0 && !G.spy) { const w = Math.sin(G.t * 0.83) * 0.7 + Math.sin(G.t * 1.37 + 1) * 0.3; tmp.crossVectors(cu, V().copy(ct).sub(cp)).normalize(); cam.up.addScaledVector(tmp, w * G.dread * (P.boat ? 0.075 : 0.03)) } // a heavy sea under you
  cam.lookAt(ct); if (feel.shake > 0.01 && !G.spy) { const T = performance.now() / 1000, k = feel.shake * feel.shake * save.opt.shake; feel.shake *= Math.exp(-7.5 * Math.min(0.05, Math.max(dt, 0.004))); cam.rotateX(Math.sin(T * 83) * 0.011 * k); cam.rotateY(Math.sin(T * 71 + 2) * 0.011 * k); cam.rotateZ(Math.sin(T * 59 + 1) * 0.008 * k); cam.translateX(Math.sin(T * 97) * 0.03 * k); cam.translateY(Math.sin(T * 89 + 3) * 0.03 * k) } cam.updateMatrixWorld()
}
// pictures for the log, the bag and the store
{
  U.uUp.value.set(0, 1, 0); U.uLight.value.set(0.35, 0.8, 0.75).normalize(); U.uSun.value.set(0.2, 1, 0.3).normalize(); U.uShadowOn.value = 0
  const snap = (id, g, zoomTo, y = 0) => { const h = new THREE.Group(); h.add(g); h.position.set(0, R, 0); pics[id] = rr.picture(h, 300, 186, (c) => { c.zoom = zoomTo; c.position.set(0, R + y, 0) }) }
  for (const f of FISH) { const g = fishMesh(f); g.rotation.y = Math.PI / 2; snap(f.id, g, Math.min(300 / (2.76 * f.shape[0]), 186 / (g.height * 1.12))) }
  for (const k of BIRDS) { const b = bird(k.id), g = new THREE.Group(); b.wings.forEach((w) => { w.inner.rotation.z = w.s * 0.35; w.outer.rotation.z = w.s * -0.25 }); b.g.rotation.set(0.42, 0.7, 0, 'XYZ'); g.add(b.g); snap(k.id, g, 170, 0.04) }
  // anything else, turned so its best side shows. rod: long thin things, drawn closer and fatter
  const shot = (id, q, { turn = 0.5, tip = 0.32, lean = 0, rod } = {}) => { const g = new THREE.Group(), b = new THREE.Box3().setFromObject(q), o = new THREE.Group(), c = b.getCenter(V()), s = b.getSize(V()); q.position.sub(c); o.add(q); o.rotation.set(tip, turn, lean, 'XYZ'); g.add(o); if (rod) { o.rotation.set(0, 0.35, -0.9); o.scale.set(3.4, 1, 3.4); q.position.y += s.y * 0.27; return snap(id, g, 178 / s.y * 1.9) } g.updateMatrixWorld(true); const z = new THREE.Box3().setFromObject(o).getSize(V()); snap(id, g, Math.min(262 / Math.max(z.x, 0.01), 164 / Math.max(z.y, 0.01))) }
  const S = (f) => { const B = new Builder(); f(B); return new THREE.Mesh(B.build(), plain) }, leanTool = { turn: 0.35, tip: 0, lean: -0.9 }
  shot('rod', one(RODS[0].model), { rod: 1 }); for (const [k, t] of Object.entries(TOOLS)) shot(k, one(t.model), k === 'bow' ? { ...leanTool, turn: 1.45 } : leanTool)
  for (const k in FURN) if (k !== 'tank' && k !== 'bigtank') shot(`f_${k}`, piece(FURN[k]), { turn: FURN[k].wall ? 0.25 : 0.55, tip: FURN[k].wall ? 0 : 0.28 }); for (const k of ['tank', 'bigtank']) shot(`f_${k}`, tank(1, [[FISH[0]], [FISH[8]]].slice(0, k === 'tank' ? 1 : 2)), { turn: 0.4, tip: 0.2 })
  for (const k in ITEMS) shot(k, MADE[k] ? MADE[k]() : one(k), k === 'brasskey' ? { tip: 0.1, lean: 0.6, turn: 0.2 } : k === 'skewer' || k === 'carrot' ? { tip: 0, lean: -0.8 } : k === 'sunflower' ? { tip: 0, turn: 0.2 } : { tip: 0.5 }); for (const k of ANIMALS) shot(k.id, one(k.id), { turn: 0.9, tip: 0.12 })
  shot('scroll', one('scroll')); shot('t_pirate', one('t_pirate', { 1: 0x2c2a3a })); shot('t_frog', one('t_frog', { 1: 0x7ab04a }))
  // gear without a model of its own: a spool of line, a lure, the bag, an oar and a raincoat
  shot('g_line', S((B) => B.add('cyl', 0xe8eef2, T(0, 0, 0, 0, 0, 0, 0.3, 0.34, 0.3)).add('cyl', 0xcf4a38, T(0, 0.22, 0, 0, 0, 0, 0.42, 0.09, 0.42)).add('cyl', 0xcf4a38, T(0, -0.22, 0, 0, 0, 0, 0.42, 0.09, 0.42))), { tip: 0.5, lean: 0.35 }); shot('g_lure', S((B) => B.add('ball', 0xf6c453, T(0, 0, 0, 0, 0, 0, 0.5, 0.2, 0.2)).add('ball', 0xcf4a38, T(0.18, 0.02, 0, 0, 0, 0, 0.32, 0.19, 0.19)).add('ball', 0x2a3048, T(0.27, 0.05, 0.085, 0, 0, 0, 0.05)).add('cone', 0xcf4a38, T(-0.33, 0, 0, 0, 0, -1.57, 0.14, 0.2, 0.05)).add('tor', 0x8a93a8, T(-0.02, -0.2, 0, 0, 0, 0, 0.09))), { turn: 0.3 })
  shot('g_bag', one('backpack', { 1: 0x8a6a42, 2: 0xcf4a38 }), { turn: 3.7 }); shot('g_oars', one('oar'), leanTool); shot('g_coat', S((B) => B.add('taper', 0xf6c453, T(0, 0, 0, 0, 0, 0, 0.42, 0.72, 0.3)).add('ball', 0xe8b03a, T(0, 0.42, -0.02, 0, 0, 0, 0.3, 0.28, 0.26)).add('cyl', 0xf6c453, T(0.27, 0.08, 0, 0, 0, 0.5, 0.11, 0.48, 0.11)).add('cyl', 0xf6c453, T(-0.27, 0.08, 0, 0, 0, -0.5, 0.11, 0.48, 0.11)).add('ball', 0x2a3048, T(0, 0.12, 0.17, 0, 0, 0, 0.05)).add('ball', 0x2a3048, T(0, -0.06, 0.19, 0, 0, 0, 0.05))), { turn: 0.3, tip: 0.1 })
  shot('x_houserig', cabin(), { turn: 0.6, tip: 0.2 }); shot('x_crown', one('t_crown', { 1: 0xf6c453 })); shot('x_witch', one('t_witch', { 1: 0x4a3a6a, 2: 0xf0b838 })); shot('x_snowhat', one('t_snow', { 1: 0xcf4a38, 2: 0xf8f4ee })); for (const [k, m, t] of [['sunhat', 't_sun', { 1: 0xf2d890, 2: 0xc84a38 }], ['minerhat', 't_miner', { 1: 0xf0b428, 2: 0x3a3440 }], ['viking', 't_viking', { 1: 0xc8ccd8, 2: 0x8a5a3a }], ['sharkhat', 't_shark', { 1: 0x6f8fa8 }], ['diverhat', 't_diver', { 1: 0xd8a040, 2: 0x5a3a36 }], ['floatie', 'floatie', { 1: 0xffd040, 2: 0xf08030 }]]) shot(`x_${k}`, one(m, t), { turn: 0.45, tip: 0.2 })
  for (const o of OUTFITS) if (o.buy) { const c = (h) => '#' + h.toString(16).padStart(6, '0'), scarf = o.extraName === 'Scarf'; pics[`x_${o.buy}`] = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 84"><g stroke="#00000022" stroke-width="2" stroke-linejoin="round">${o.hood ? `<path d="M42 24C42 4 78 4 78 24L72 32H48Z" fill="${c(o.coat)}"/><path d="M49 25C50 13 70 13 71 25L67 31H53Z" fill="${c(o.trim)}"/>` : ''}<path d="M46 20 26 32 18 58 30 63 37 45V76H83V45L90 63 102 58 94 32 74 20 60 27Z" fill="${c(o.coat)}"/><path d="M37 68H83V76H37ZM18 58 30 63 28 68 16 63ZM102 58 90 63 92 68 104 63Z" fill="${c(o.trim)}"/>${scarf ? `<path d="M44 18H76V28H66V50H56V28H44Z" fill="${c(o.extra)}"/>` : ''}</g>${[38, 49, 60].map((y) => `<circle cx="${scarf ? 74 : 60}" cy="${y}" r="2.600" fill="${c(o.trim)}"/>`).join('')}</svg>`)}` }
  shot('g_boots', S((B) => { for (const x of [-0.17, 0.17]) B.add('cyl', 0x8a5a38, T(x, 0.12, -0.06, 0, 0, 0, 0.13, 0.4, 0.13)).add('ball', 0x8a5a38, T(x, -0.1, 0.07, 0, 0, 0, 0.14, 0.12, 0.24)).add('box', 0x2a3048, T(x, -0.2, 0.05, 0, 0, 0, 0.27, 0.06, 0.5)).add('cyl', 0xf0e6d6, T(x, 0.33, -0.06, 0, 0, 0, 0.15, 0.08, 0.15)) }), { turn: 0.7, tip: 0.35 }); shot('g_fins', S((B) => { for (const x of [-0.2, 0.2]) B.add('ball', 0x2f9a92, T(x, 0.05, -0.2, 0, 0, 0, 0.12, 0.11, 0.18)).add('taper', 0x3ab8a8, T(x, 0, 0.2, 1.57, 0, 0, 0.17, 0.6, 0.05)).add('box', 0x247a74, T(x, 0.03, 0.2, 0, 0, 0, 0.03, 0.04, 0.5)) }), { turn: 0.5, tip: 0.75 })
  shot('g_tank', S((B) => { for (const x of [-0.13, 0.13]) B.add('cyl', 0xe0a83a, T(x, 0, 0, 0, 0, 0, 0.12, 0.62, 0.12)).add('ball', 0xe0a83a, T(x, 0.31, 0, 0, 0, 0, 0.12)).add('cyl', 0x3a3440, T(x, 0.44, 0, 0, 0, 0, 0.04, 0.1, 0.04)); B.add('box', 0x3a3440, T(0, 0.12, 0, 0, 0, 0, 0.54, 0.07, 0.28)).add('box', 0x3a3440, T(0, -0.16, 0, 0, 0, 0, 0.54, 0.07, 0.28)).add('tor', 0x3a3440, T(0, 0.46, 0.02, 0, 0, 0, 0.13)) }), { turn: 0.45, tip: 0.15 })
  for (const r of RODS) if (r.extra) shot(`x_${r.extra}`, one(r.model, r.tint ? { 0: r.tint, 1: r.tint, 2: r.tint, 3: r.tint, 4: r.tint } : undefined), { rod: 1 }); for (const r of RIGS) if (r.model && r.model !== 'b_house') shot(`x_${r.extra}`, one(r.model), { turn: 0.6, tip: 0.2 })
  U.uShadowOn.value = 1
}
cp.set(0, 0, 0); G.mode = 'title'; step(1 / 60); camera(0, true); world.garden(P.dir, 999)

function begin(solo) {
  if (started) return; started = true; tale.begin(veteran()); begun(); setTimeout(warmMap, 4000); audio.start(); sfx.ui(); dawn(); G.stop(); camK = 0; ui.begin(); hud(); ui.$('chat').hidden = !save.chat
  { const w = finish(); if (w.length) { persist(); setTimeout(() => { if (G.mode === 'walk' && !ui.panel) prizes(w, resume) }, 4500) } }
  save.solo = !!solo; connect(() => ({ name: save.name, look: save.look, key: save.secret }), solo).then((on) => { if (!on && !solo && !net.kicked) setTimeout(() => ui.toast('Nobody could be reached, so you are in a world of your own for now', 4600), 5200); if (on) ui.line('', others() ? `${others()} other ${others() === 1 ? 'player is' : 'players are'} here` : 'You are the first one here', 'news') }); persist()
  if (!lesson.on) setTimeout(() => ui.toast(touch ? 'Left thumb walks, right thumb looks' : 'WASD to walk, drag to look or press Ctrl, Shift to run, Space to jump', 5500), 2600)
}
// the two pictures in the Play window: you alone, and you with company
let posing; const modePics = () => (posing ??= (async () => {
  const body = async (look, x, yaw, pose, item) => { const a = await player(tidy(look)); a.take(item); for (let i = 0; i < 40; i++) animate(a, 1 / 30, { pose, t: 1 + i / 30, k: 0.5 }); a.root.position.x = x; a.root.rotation.y = yaw; return a.root }
  const draw = (l, zoom, y) => { const h = new THREE.Group(); h.add(...l); h.position.set(0, R, 0); const keep = ['uUp', 'uLight', 'uSun', 'uShadowOn'].map((k) => [k, U[k].value.clone?.() ?? U[k].value]); U.uUp.value.set(0, 1, 0); U.uLight.value.set(0.35, 0.8, 0.75).normalize(); U.uSun.value.set(0.2, 1, 0.3).normalize(); U.uShadowOn.value = 0; const p = rr.picture(h, 480, 360, (c) => { c.zoom = zoom; c.position.set(0, R + y, 0) }); for (const [k, v] of keep) if (v?.isVector3) U[k].value.copy(v); else U[k].value = v; return p }
  const me2 = { ...save.look, rod: 0 }, [a, b, c, d] = await Promise.all([body(me2, 0, 0.35, 'idle', 'rod'), body(me2, 0, 0, 'wave', 'none'), body(READY[1][1], -1.12, 0.35, 'idle', 'rod'), body(READY[4][1], 1.12, -0.35, 'idle', 'rod')])
  return { solo: draw([a], 150, 1), many: draw([b, c, d], 140, 1.07) }
})().catch((e) => { console.warn('No pictures for the Play window', e); return {} }))
// phones play sideways: ask the phone to turn by itself. Where it will not, a sign asks the player (see #turn)
function sideways() { if (!touch) return; const lock = () => screen.orientation?.lock?.('landscape').catch(() => {}); const d = document.documentElement; try { d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }).then(lock, lock) : lock() } catch { lock() } }
const welcome = () => ui.welcome(save.quiet, (v) => { save.quiet = v; persist() })
const play = () => { sfx.ui(); ui.modes((solo) => { ui.close(); sideways(); begin(solo) }); modePics().then(ui.modePics) }
ui.$('play').onclick = play; ui.$('fresh').onclick = () => { sfx.ui(); if (!veteran() && !save.story) return play(); ui.anew(() => { wipe(); try { sessionStorage.setItem('small-fry-play', '1') } catch { /* private mode */ } location.reload() }) }; ui.$('what').onclick = () => { sfx.ui(); welcome() }
tale.moon()

let last = performance.now()
const draw = () => { if (!indoors()) { world.cull(P.dir); world.garden(P.dir, 1) } render() }
const render = () => rr.render(scene, cam, at(P.dir, P.h))
function loop(now) { requestAnimationFrame(loop); const dt = clamp((now - last) / 1000, 0, 0.1); tune(now - last); const slow = feel.stop > 0 ? feel.slow : 1; feel.stop -= dt; last = now; step(dt * slow)
  draw() }
// If frames are slow, try a lower resolution; keep it only when it actually helps.
const perf = { cut: 0, n: 0, sum: 0, prev: 0, done: false, f: 0, t: 0 }; applyPicture()
function tune(ms) {
  if (save.gfx.fps) { perf.f++; perf.t += ms; if (perf.t > 500) { ui.fps(`${Math.round(perf.f * 1000 / perf.t)} pictures a second`); perf.f = perf.t = 0 } }
  if (perf.done || !started || document.hidden || ms > 200) return
  perf.sum += ms; if (++perf.n < 120) return
  const avg = perf.sum / perf.n; perf.n = perf.sum = 0
  if (perf.prev && avg > perf.prev * 0.9) { rr.quality /= 0.82; perf.prev = 0; resize(); if (perf.cut >= 3) { perf.done = true; return } perf.cut++; if (perf.cut === 1) rr.shadows(512); else if (perf.cut === 2) world.lush(0.3); else { rr.shadows(0); drops(0.35) } return }
  if (avg < 21) { perf.prev = 0; return }
  if (rr.quality < 0.72 && perf.cut < 3) { perf.prev = 0; if (++perf.cut === 1) rr.shadows(512); else if (perf.cut === 2) world.lush(0.3); else { rr.shadows(0); drops(0.35) } return } // less shadow, less grass, then no shadow, before it gets blurry
  if (rr.quality < 0.6) { perf.done = true; return }
  perf.prev = avg; rr.quality *= 0.82; resize()
}
requestAnimationFrame(loop); ui.ready(); { let been = false; try { been = !!sessionStorage.getItem('small-fry-been'); sessionStorage.setItem('small-fry-been', '1') } catch { /* private mode */ } let anew = false; try { anew = !!sessionStorage.getItem('small-fry-play'); sessionStorage.removeItem('small-fry-play') } catch { /* private mode */ } setTimeout(modePics, 1200); if (anew) setTimeout(() => { if (!started && !ui.panel) play() }, 700); else if (!save.quiet && !been) setTimeout(() => { if (!started && !ui.panel) welcome() }, 900) } // once a visit, so not again when you go back to the home screen
// something broke: tell the server once, so it shows on the owner's page
{ const told = new Set(), tell = (e, at) => { const x = String(e?.message || e || '').slice(0, 300); if (!x || told.has(x) || told.size > 9) return; told.add(x); net.send({ t: 'oops', x, at: String(at || '').slice(0, 120) }) }, spot = (e) => /[\w.-]+\.js[^:]*:\d+:\d+/.exec(e?.stack || '')?.[0]
  addEventListener('error', (e) => { if (e.message) tell(e.message, spot(e.error) || `${(e.filename || '').split('/').pop()}:${e.lineno}`) }); addEventListener('unhandledrejection', (e) => tell(e.reason, spot(e.reason))) }

if (import.meta.env.DEV) window.__game = { tale, boil, boiling, racing, digWorms, turned, dropIt, swapRod, hud, quarry, floats, stopped, fragile, one, parts, jolt, react, ui,  eventSpot, bitesNow, specialAt, zones, herd, ev, dev, nearby, giant, trip, giantAt, giantNear, stopAt, isle, ISLE, isleIn, caveNear, pools, house, cottage, decorate, furnish, stock, cook, tellHouse, refresh, useForce, craft, useItem, boost, stat, give, setBait, teleport, firstPerson, keepIn, setEvent, camP: () => pitch, target, drown, chests, openChest, unlock, boom, jobs, page, pay, tally, notice, picture, forecast, pickFish, talk, bites, wake: (v) => (zoom = v), G, goal, P, U, save, npcs, step, draw, region, offset, ground, height, fishable, watersAt, regionAt, platformAt, camF, cam, rr, scene, world, angle, keys, begin, land, me, FISH, BIRDS, colliders, doors, spots, boats, flock, where, crowd, net, ui, wx, ledge, hunter, shoal, slots, sink: (v) => (sink = v), go, goIn, goOut, board, leaveBoat, wield, store, put, hook, tidy, voice, voiceOn, muted, press, release, alt: () => (alt = true), skip: (s) => (G.shift = (G.shift || 0) + s), aim: (v) => (aimUp = v), shut: () => ui.close(), snap: () => camera(0, true), look: (p, z) => { pitch = p; zoom = z }, thing, esc }

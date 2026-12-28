// The shared world: who is here, who hit whom, who has which boat, chat, scores and reports.
// Pure logic with no networking in it. server/node.js runs it for many players; the game itself runs a private copy when you play alone.
import { GIANT, GIANTS, GIANT_AT, HAUL, TRIPS, BIRDS, BOATS, EVENTS, EVERY, FEST, FISH, FORMS, GEAR, HP, MUTS, POWERS, RACE, REGIONS, SHIELD, TOOLS, order, suits, tidyHouse } from '../src/data.js'
import { cleanIce, cleanSdp } from '../src/relay.js'
import { WHYS, posing, rude, tame } from '../src/words.js'
import { COLS, Stats } from './stats.js'
import { PASS } from './turn.js'

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null)
const vec = (a) => { if (!Array.isArray(a) || a.length !== 3) return null; const v = a.map((x) => num(x, -1.01, 1.01)); if (v.includes(null)) return null; const l = Math.hypot(...v); return l > 0.5 && l < 1.5 ? v.map((x) => +(x / l).toFixed(5)) : null }
export const clean = (s, n) => String(s ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n)
const fishById = Object.fromEntries(FISH.map((f) => [f.id, f])), POSES = ['idle', 'charge', 'wait', 'reel', 'show', 'aim', 'swing', 'sit', 'row', 'down', 'wave', 'swim', 'dive', 'drown', 'rise'], ITEMS = ['none', 'rod', ...Object.keys(TOOLS)], WEATHER = ['clear', 'fair', 'cloudy', 'rain', 'storm', 'fog', 'snow', 'blizzard']
const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < 200; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0 } // takes as long for a near miss as for a wild guess
export const NBIRDS = BIRDS.reduce((s, b) => s + b.n, 0), RADIUS = 120, MAX = 40, BIRD_BACK = 75
export const worth = (f, cm, m) => Math.round(f.price * (0.8 + Math.min(1, (cm - f.cm[0]) / (f.cm[1] - f.cm[0])) * 0.7) * (MUTS[m]?.x || 1))
const RIVALS = ['Pim', 'Odette', 'Rusk', 'Wren', 'Hob', 'Tilly', 'Sorrel', 'Bo'] // who comes to a contest when you play solo. With others, only people take part
const NAMES = Object.fromEntries(REGIONS.map((r) => [r.id, r.name])), PLACES = REGIONS.map((r) => { const a = r.lat * Math.PI / 180, o = r.lon * Math.PI / 180; return [r.id, [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]] })
const spot = ([la, lo]) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)].map((v) => +v.toFixed(5)) }
const apart = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * RADIUS

export class Room {
  // store: { load() -> { board, reports, town, stats, bans, log } | null, save(data) }. turn: hands out passes for the voice relay (server/turn.js); without it there is no voice.
  // now: milliseconds. key: the owner's password for Dev Mode; near: only take it from connections on this computer
  constructor({ store = null, now = Date.now, trust = false, rand = Math.random, key = null, near = false, turn = null } = {}) {
    this.turn = turn; this.passes = []; this.asked = new Map(); this.gone = []
    this.key = key; this.near = near; this.guess = []; this.event = null; this.eventN = null; this.world = { grav: 1, wx: null }; this.skew = 0; this.disk = null
    this.rand = rand; this.fest = null; this.festN = null; this.giant = null; this.giantN = null; this.trip = null; this.boomed = 0
    this.store = store; this.now = now; this.trust = trust; this.people = new Map(); this.next = 1; this.dirty = false
    const d = store?.load?.() || {}; this.board = d.board || {}; this.reports = (d.reports || []).map((r, i) => ({ id: `old-${i}`, ...r })); this.town = { n: d.town?.n || 0, got: d.town?.got || 0 }; this.bans = d.bans || []; this.log = d.log || []; this.tidy(); this.stats = new Stats(d.stats, now)
    this.boats = BOATS.map(() => ({ d: null, f: null, s: [0, 0], at: 0 })); this.birds = new Array(NBIRDS).fill(0)
  }
  get clock() { return this.now() / 1000 + this.skew }
  all(m, but) { const s = JSON.stringify(m); let n = 0; for (const c of this.people.values()) if (c !== but) { c.send(s); n++ } this.stats.add('out', s.length * n / 1024) }
  to(c, m) { const s = JSON.stringify(m); this.stats.add('out', s.length / 1024); c.send(s) }
  // addr: a scrambled form of the internet address, made by the server. It is only ever kept in a ban
  open(send, home = true, addr = '') { return { home, addr, mutes: new Set(), heard: [], pass: null, dev: false, form: '', power: null, frozen: 0, came: this.now(), id: 0, send, name: '', look: {}, p: null, hp: HP, dead: 0, shield: 0, hurt: 0, tough: false, voice: false, shot: 0, fish: 0, talk: [], said: 0, budget: 60, tick: this.now() } }
  face(c) { return { id: c.id, n: c.name, l: c.look, p: c.p, hp: c.hp, v: c.voice, ...(c.form && { z: c.form }), ...(c.power && { w: c.power.id }), ...(c.dev && { dev: 1 }), ...(c.house?.open && { o: 1 }), u: this.tag(c.key) } }

  recv(c, raw) {
    // a connection may send 60 messages a second on average; the rest are dropped
    const t = this.now(); c.budget = Math.min(90, c.budget + (t - c.tick) * 0.06); c.tick = t; if (c.budget < 1) return; c.budget--; this.stats.add('in')
    let m; try { m = typeof raw === 'string' ? (raw.length > 24000 ? null : JSON.parse(raw)) : raw } catch { return } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return
    if (!c.id) return m.t === 'hello' ? this.hello(c, m) : undefined
    const f = Object.hasOwn(this.on, m.t) && this.on[m.t]; if (f) f.call(this, c, m, t)
  }
  hello(c, m) {
    const no = this.barred(clean(m.key, 64), c.addr); if (no) { this.to(c, { t: 'banned', until: no.until, kick: no.kick ? 1 : 0, why: no.why }); c.end?.(); return }
    if (this.people.size >= MAX) { this.to(c, { t: 'full' }); c.end?.(); return }
    c.key = clean(m.key, 64) || `guest-${Math.random().toString(36).slice(2)}`; c.id = this.next++; this.rename(c, m.name); c.look = this.looks(m.look); c.shield = this.now() + SHIELD * 1000; this.back(c)
    this.to(c, { t: 'welcome', id: c.id, clock: this.clock, name: c.name, players: [...this.people.values()].map((q) => this.face(q)), boats: this.boats.map((b) => [b.d, b.f, b.s]), birds: this.birds, town: this.order(), fest: this.contest(c), event: this.event, world: this.world, giant: this.big(), trip: this.crew() })
    this.people.set(c.id, c); this.stats.add('joins'); this.all({ t: 'join', ...this.face(c) }, c); this.to(c, this.scores(c))
  }
  rename(c, n) { let s = clean(n, 16) || 'Angler'; if (rude(s) || (posing(s) && !c.dev)) s = 'Angler'; const used = new Set([...this.people.values()].filter((q) => q !== c).map((q) => q.name.toLowerCase())); for (let i = 2, b = s; used.has(s.toLowerCase()); i++) s = `${b.slice(0, 13)} ${i}`; c.name = s; const e = this.board[c.key]; if (e) e.name = s }
  looks(l) { const o = {}; if (l && typeof l === 'object') for (const k of ['outfit', 'skin', 'hair', 'hairCol', 'coat', 'trim', 'boots', 'hat', 'hatCol', 'face', 'glasses', 'boat', 'rod', 'rig', 'extra', 'extraCol']) { const v = l[k]; if (Number.isInteger(v) && v >= -1 && v < 40) o[k] = v } if (['girl', 'boy', 'neither'].includes(l?.gender)) o.gender = l.gender; return o }
  close(c) { if (!c.id || !this.people.has(c.id)) return; this.people.delete(c.id); this.unpass(c); this.gone.push({ id: c.id, name: c.name, key: c.key, addr: c.addr, heard: c.heard, at: this.now() }); if (this.gone.length > 40) this.gone.shift(); for (const q of this.people.values()) q.mutes.delete(c.id); this.quit(c, true); this.unseat(c); this.callers(c, { t: 'house', id: c.id, n: c.name, no: 1, gone: 1 }); this.all({ t: 'left', id: c.id }); if (c.dev && ![...this.people.values()].some((q) => q.dev)) this.calm() }

  on = {
    p(c, m) { const d = vec(m.d), f = vec(m.f), h = num(m.h, -30, c.dev ? 400 : 80), o = Array.isArray(m.o) && vec(m.o.slice(0, 3)), oh = o && num(m.o[3], -2, 18), w = Array.isArray(m.w) && Object.hasOwn(fishById, m.w[0]) ? [m.w[0], num(m.w[1], 1, 999) || 30, Object.hasOwn(MUTS, m.w[2]) ? m.w[2] : ''] : 0; if (!d || !f || h == null) return; c.p = [d, f, +h.toFixed(2), POSES.includes(m.m) ? m.m : 'idle', +(num(m.k, -2, 2) ?? 0).toFixed(2), ITEMS.includes(m.i) ? m.i : 'none', num(m.b, -1, BOATS.length - 1) ?? -1, clean(m.r, 10), +(num(m.s, 0, 40) ?? 0).toFixed(1), m.a ? 1 : 0, o && oh != null && apart(d, o) < 30 ? [...o, +oh.toFixed(2)] : 0, w, m.v ? 1 : 0]; c.moved = true; c.tough = !!m.c },
    look(c, m) { c.look = this.looks(m.look); if (m.name != null) this.rename(c, m.name); this.all({ t: 'look', id: c.id, l: c.look, n: c.name }) },
    chat(c, m, t) { const x = clean(m.x, 160); c.talk = c.talk.filter((q) => t - q < 8000); if (!x) return; if (c.talk.length >= 5) return this.to(c, { t: 'note', x: 'Slow down a little' }); c.talk.push(t); this.stats.add('chat'); c.heard.push({ at: t, x }); if (c.heard.length > 12) c.heard.shift(); const say = tame(x); if (say !== x && t - (c.warned || -1e9) > 60000) { c.warned = t; this.to(c, { t: 'note', x: 'Some words are hidden here. Children play too' }) } for (const q of this.people.values()) if (!q.mutes.has(c.id)) this.to(q, { t: 'chat', id: c.id, n: c.name, x: say }) },
    mute(c, m) { const q = this.people.get(m.to); if (!q || q === c) return; m.on ? c.mutes.add(q.id) : c.mutes.delete(q.id) }, // words stop here, and so does voice, both ways
    hit(c, m, t) {
      const p = Object.hasOwn(POWERS, m.w) && c.power?.id === m.w && POWERS[m.w], w = p || (Object.hasOwn(TOOLS, m.w) && TOOLS[m.w]), q = this.people.get(m.to); if (!w || !w.dmg || !q || q === c || c.dead || q.dead || !c.p || !q.p) return
      if (t - c.shot < w.wait * 800 || t < q.shield || c.p[7] || q.p[7] || apart(c.p[0], q.p[0]) > (w.reach ? w.reach + 2 : 60)) return
      c.shot = t; c.shield = 0; q.hp = Math.max(0, q.hp - Math.round(w.dmg * (q.tough ? 0.67 : 1))); q.hurt = t; this.all({ t: 'hp', id: q.id, hp: q.hp, by: c.id, w: m.w }); if (p?.freeze) this.all({ t: 'froze', id: q.id, s: p.freeze })
      if (q.hp === 0) { q.dead = t; this.unseat(q); this.stats.add('kos'); this.entry(c).kos++; this.dirty = true; this.all({ t: 'ko', id: q.id, by: c.id }); this.publish() }
    },
    shot(c, m) { const o = Array.isArray(m.o) && m.o.length === 3 && m.o.map((v) => num(v, -200, 200)), v = vec(m.v); if (!(Object.hasOwn(TOOLS, m.w) || c.power?.id === m.w) || c.dead || !o || o.includes(null) || !v) return; this.all({ t: 'shot', id: c.id, w: m.w, o, v }, c) }, // so others see it fly
    bird(c, m, t) { const i = num(m.i, 0, NBIRDS - 1); if (i == null || !Number.isInteger(i) || this.birds[i] > this.clock || t - c.shot < 300) return; c.shot = t; this.birds[i] = this.clock + BIRD_BACK; this.all({ t: 'bird', i, by: c.id, back: this.birds[i] }) },
    board(c, m, t) { const b = this.boats[m.i]; if (!b || c.dead) return; if (BOATS[m.i].town > this.town.n) return this.to(c, { t: 'note', x: 'That boat is not finished yet' }); const s = b.s[0] ? 1 : 0; if (b.s[s] || b.s.includes(c.id)) return this.to(c, { t: 'note', x: 'That boat is full' }); if (!b.d) { b.d = vec(m.d); b.f = vec(m.f); if (!b.d || !b.f) { b.d = b.f = null; return } } this.unseat(c); b.s[s] = c.id; b.at = t; b.by = c.id; this.all({ t: 'boat', i: m.i, b: [b.d, b.f, b.s] }) },
    ashore(c) { this.unseat(c) },
    sail(c, m, t) { const b = this.boats[m.i], d = vec(m.d), f = vec(m.f); if (!b || b.s[0] !== c.id || !d || !f) return; b.d = d; b.f = f; b.v = +(num(m.v, -20, 20) ?? 0).toFixed(1); b.at = t; b.moved = true },
    caught(c, m, t) { // the catch itself happens on the player's screen; only believable ones count
      const f = Object.hasOwn(fishById, m.f) && fishById[m.f], cm = num(m.cm, 1, 999), mut = Object.hasOwn(MUTS, m.m) ? m.m : ''; if (!f || cm == null || cm < f.cm[0] || cm > f.cm[1] * (mut === 'giant' ? 1.5 : 1) + 1 || t - c.fish < (this.trust ? 0 : 5000)) return; c.fish = t
      const e = this.entry(c); this.stats.add('fish'); e.score += worth(f, cm, mut); e.n++; if (!e.kinds.includes(f.id)) e.kinds.push(f.id); if (!e.big || cm > e.big[1]) e.big = [f.id, Math.round(cm)]
      this.first(c, f, cm); this.logged(c); this.deliver(c, f); this.weigh(c.id, c.name, f, Math.round(cm)); this.dirty = true; if (f.rare >= 3 || MUTS[mut]?.x >= 4) this.all({ t: 'news', id: c.id, n: c.name, f: f.id, cm: Math.round(cm), ...(mut && { m: mut }) }); this.publish()
    },
    // everybody on one huge fish. Each pull counts only while it rests
    tug(c, m, t) {
      const g = this.giant, now = this.clock; if (!g || now < g.start || t - (c.tug || 0) < 400 || !c.p || c.dead || apart(c.p[0], g.d) > 45 || (now - g.start) % HAUL.beat > HAUL.rest + 0.5) return; c.tug = t
      let h = g.hands.get(c.id); if (!h) { g.hands.set(c.id, (h = { id: c.id, n: c.name, w: 0 })); if (g.hands.size > 1) { g.hp += GIANT.share * 0.75; g.max += GIANT.share * 0.75 } } h.at = t; const n = [...g.hands.values()].filter((q) => t - q.at < 2500).length, w = Math.min(1.8, Math.max(0, num(m.w, 0, 2) || 0)) * (1 + 0.2 * (n - 1)); h.w += w; g.hp -= w; g.news = true
      if (g.hp <= 0) { const won = [...g.hands.values()].filter((q) => q.w >= 3 && this.people.has(q.id)).map((q) => ({ id: q.id, n: q.n })); this.giant = null; this.giantN = Math.floor((this.clock - GIANT.first) / GIANT.every); this.all({ t: 'giant', k: null, won }); if (g.trip) { this.all({ t: 'trip', done: 1 }); this.trip = null } }
    },
    trip(c, m) { // an expedition: three stops at sea, and something big at the last
      if (m.x === 'leave') return this.quit(c); let T = this.trip; if (!T) T = this.trip = { r: Math.floor(this.rand() * TRIPS.length), at: 0, got: 0, crew: new Map(), end: this.clock + 900 }; if (T.crew.has(c.id)) return; T.crew.set(c.id, c.name); this.all({ t: 'trip', ...this.crew() })
    },
    report(c, m, t) { const x = clean(m.x, 1500); if (m.k === 'player') return this.complain(c, m, t, x); if (!x) return; if (t - c.said < 15000) return this.to(c, { t: 'note', x: 'Give it a few seconds, then send the next one' }); c.said = t; this.reports.push({ id: `${t.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: new Date(t).toISOString(), kind: m.k === 'idea' ? 'idea' : 'bug', from: c.name, text: x, about: clean(m.about, 200) }); if (this.reports.length > 1000) this.reports.shift(); this.dirty = true; this.stats.add('reports'); this.to(c, { t: 'thanks' }) },
    boom(c, m, t) { if (this.town.n < 3 || t - this.boomed < 9000) return this.to(c, { t: 'note', x: this.town.n < 3 ? 'There is nothing here yet' : 'Wait for the smoke to clear' }); this.boomed = t; this.all({ t: 'boom', by: c.id, n: c.name, seed: Math.floor(this.rand() * 1e6) }) },
    story(c, m, t) { const n = num(m.c, 1, 8); if (!n || t - (c.asked ?? -1e9) < 20000) return; c.asked = t; this.all({ t: 'story', id: c.id, n: c.name, c: Math.floor(n) }) }, // somebody finished a chapter, for the chat
    // your house: kept here only while you are, so that others can look in. It comes from your own save each time you join
    home(c, m) { const was = !!c.house?.open; c.house = tidyHouse(m.h); if (c.house.open !== was) this.all({ t: 'door', id: c.id, o: c.house.open ? 1 : 0 }, c); this.callers(c, c.house.open ? { t: 'house', id: c.id, n: c.name, h: c.house } : { t: 'house', id: c.id, n: c.name, no: 1 }) },
    visit(c, m) { const q = this.people.get(m.to); if (!q || q === c) return; this.to(c, q.house?.open ? { t: 'house', id: q.id, n: q.name, h: q.house } : { t: 'house', id: q.id, n: q.name, no: 1 }) },
    // voice only ever goes through a relay. No relay, no voice: there is no other way round
    async voice(c, m, t) {
      if (!m.on) { this.unpass(c); if (c.voice) { c.voice = false; this.all({ t: 'voice', id: c.id, on: false }) } return }
      if (m.live) { if (c.pass && !c.voice) { c.voice = true; this.all({ t: 'voice', id: c.id, on: true }) } return } // the microphone is ready
      const no = (x) => { if (c.voice && !m.more) this.on.voice.call(this, c, {}); this.to(c, { t: 'relay', no: x }) }; if (!this.turn) return no('Voice chat is not set up on this server, so it stays off')
      const hour = (l) => l.filter((q) => t - q < 36e5), mine = hour(this.asked.get(c.key) || []); this.passes = hour(this.passes); if (c.asking) return; if (mine.length >= 6 || this.passes.length >= 300) return no('Voice was turned on too many times. Try again in an hour')
      mine.push(t); this.passes.push(t); if (this.asked.size > 500) this.asked.clear(); this.asked.set(c.key, mine); c.asking = true; let s = null; try { s = await this.turn.get() } catch (e) { this.stats.oops(clean(e?.message || 'The voice relay did not answer', 200), 'voice relay'); this.dirty = true } c.asking = false
      if (!s?.length) return no('The voice relay cannot be reached, so voice stays off. Try again later'); if (!this.people.has(c.id)) return this.turn.drop(s[0].username)
      this.unpass(c); c.pass = s[0].username; this.to(c, { t: 'relay', s, secs: PASS })
    },
    rtc(c, m) { // voice set-up notes between two players who both turned voice on and have not muted each other. Anything that is not a relay is thrown away
      const q = this.people.get(m.to); if (!q || q === c || !c.voice || !q.voice || c.mutes.has(q.id) || q.mutes.has(c.id) || !m.d || typeof m.d !== 'object') return; const sdp = m.d.sdp && cleanSdp(m.d.sdp), ice = !sdp && cleanIce(m.d.ice); if (sdp || ice) this.to(q, { t: 'rtc', from: c.id, d: sdp ? { sdp } : { ice } })
    },
    scores(c) { this.to(c, this.scores(c)) },
    // hurt by something that is not a player: sharks, lava, lightning. The player's own screen notices it
    ouch(c, m, t) { const d = num(m.d, 1, 45); if (!d || c.dead || c.dev || t < c.shield || t - (c.ouch || 0) < 500) return; c.ouch = c.hurt = t; c.hp = Math.max(0, c.hp - Math.round(d * (c.tough ? 0.67 : 1) * (this.trust ? 0.6 : 1))); const w = clean(m.w, 12); this.all({ t: 'hp', id: c.id, hp: c.hp, by: 0, w }); if (c.hp === 0) { c.dead = t; this.unseat(c); this.stats.add('kos'); this.all({ t: 'ko', id: c.id, by: 0, w }) } },
    offer(c, m, t) { if (this.event || t - (this.offered || -1e9) < 480000) return this.to(c, { t: 'note', x: 'The mountain rumbles, but nothing more. Try again later' }); if (!c.p || apart(c.p[0], PLACES.find((p) => p[0] === 'ember')[1]) > 14) return; this.offered = t; this.start('erupt'); this.all({ t: 'offer', n: c.name }) }, // an ember stone dropped into the crater
    eat(c, m, t) { if (c.dead || t - (c.ate || 0) < 4000) return; c.ate = t; c.hp = Math.min(HP, c.hp + 30); this.all({ t: 'hp', id: c.id, hp: c.hp }) },
    mend(c, m, t) { const P = POWERS.light; if (c.power?.id !== 'light' || !c.p || t - (c.mended || 0) < P.wait * 900) return; c.mended = t; for (const q of this.people.values()) if (!q.dead && q.p && apart(q.p[0], c.p[0]) < 12) { q.hp = Math.min(HP, q.hp + P.heal); this.all({ t: 'hp', id: q.id, hp: q.hp }) } this.all({ t: 'mend', id: c.id }) },
    oops(c, m, t) { if (t - (c.oops || 0) < 3000 || (c.oopsN = (c.oopsN || 0) + 1) > 20) return; c.oops = t; const x = clean(m.x, 300); if (x) { this.stats.oops(x, clean(m.at, 120)); this.dirty = true } }, // something broke on a player's screen: counted for the owner's panel
    dev(c, m, t) {
      if (m.key != null) { // signing in
        const no = (x) => this.to(c, { t: 'dev', no: x }); if (!this.key || this.key.length < 12) return no('This server has no owner password, so Dev Mode is closed'); if (this.near && !c.home) return no('Dev Mode only opens on the computer running the game')
        this.guess = this.guess.filter((q) => t - q < 60000); if (this.guess.length >= 6) return no('Too many wrong tries. Wait a minute'); if (!same(m.key, this.key)) { this.guess.push(t); return no('Wrong password') }
        c.dev = true; return this.all({ t: 'dev', id: c.id, n: c.name, on: true })
      }
      if (!c.dev) return; const q = this.people.get(m.to), who = m.to === 'all' ? [...this.people.values()] : m.to === 'others' ? [...this.people.values()].filter((o) => o !== c) : q ? [q] : [], secs = num(m.s, 5, 3600) || 300, to = (d) => { for (const o of who) this.to(o, d) }
      if (m.do === 'off') { c.dev = false; c.form = ''; this.all({ t: 'dev', id: c.id, n: c.name, on: false }); if (![...this.people.values()].some((o) => o.dev)) this.calm() }
      else if (m.do === 'form') { if (!Object.hasOwn(FORMS, m.x)) return; for (const o of who.length ? who : [c]) { o.form = m.x; this.all({ t: 'form', id: o.id, z: o.form }) } }
      else if (m.do === 'boost') to({ t: 'boost', k: clean(m.k, 10), x: num(m.x, -10, 40) ?? 5, s: secs })
      else if (m.do === 'power') for (const o of who) { const ids = Object.keys(POWERS), id = m.x === 'random' ? ids[Math.floor(this.rand() * ids.length)] : Object.hasOwn(POWERS, m.x) ? m.x : null; o.power = id && { id, until: t + secs * 1000 }; this.all({ t: 'power', id: o.id, w: id }) }
      else if (m.do === 'coins') to({ t: 'gift', coins: Math.round(num(m.x, 1, 100000) || 100) })
      else if (m.do === 'heal') for (const o of who) { if (o.dead) continue; o.hp = HP; this.all({ t: 'hp', id: o.id, hp: HP }) }
      else if (m.do === 'pull') { if (c.p) for (const o of who) if (o !== c) this.to(o, { t: 'pull', d: c.p[0], h: c.p[2] }) }
      else if (m.do === 'throw') to({ t: 'throw', v: num(m.x, 5, 60) || 24 })
      else if (m.do === 'kick') { if (q && q !== c) this.out(q.id) }
      else if (m.do === 'say') { const x = clean(m.x, 140); if (x) this.all({ t: 'banner', x }) }
      else if (m.do === 'world') { if ('grav' in m) this.world.grav = num(m.grav, 0, 3) ?? 1; if ('wx' in m) this.world.wx = WEATHER.includes(m.wx) ? m.wx : null; this.all({ t: 'world', ...this.world }) }
      else if (m.do === 'time') { const x = num(m.x, 1, 600) || 0; this.skew += x; if (this.event) { this.event.end += x; this.event.start += x } for (const o of this.people.values()) this.to(o, { t: 'clock', clock: this.clock }) }
      else if (m.do === 'event') { if (m.x === 'stop') this.stop(); else if (m.x === 'giant') { if (!this.giant) { const [la, lo, where] = GIANT_AT[this.busiest()] || GIANT_AT.harbor; this.summon('gran', spot([la, lo]), where) } } else if (Object.hasOwn(EVENTS, m.x)) this.start(m.x, PLACES.some((p) => p[0] === m.at) ? m.at : null) }
    },
  }
  big() { const g = this.giant; return g && { k: g.k, d: g.d, where: g.where, start: g.start, end: g.end, hp: +g.hp.toFixed(1), max: g.max, n: [...g.hands.values()].filter((q) => this.now() - q.at < 2500).length, ...(g.trip && { trip: 1 }) } }
  crew() { const T = this.trip; return T && { r: T.r, at: T.at, got: T.got, need: this.share(), end: T.end, crew: [...T.crew].map(([id, n]) => ({ id, n })) } }
  // somebody whose line dropped has 45 seconds to come back to their expedition
  share() { return this.trust ? 1 : Math.min(6, 1 + this.trip.crew.size) } // how many fish a stop asks for. Alone one will do
  quit(c, lost) { const T = this.trip; if (!T || !T.crew.delete(c.id)) return; if (lost && c.key) (T.away ??= new Map()).set(c.key, this.clock + 45); this.crewed() }
  back(c) { const T = this.trip; if (c.key && T?.away?.delete(c.key)) { T.crew.set(c.id, c.name); this.all({ t: 'trip', ...this.crew() }) } }
  crewed() { const T = this.trip; if (T.away?.size && !T.crew.size) return; if (T.crew.size) this.all({ t: 'trip', ...this.crew() }); else { this.trip = null; if (this.giant?.trip) { this.giant = null; this.all({ t: 'giant', k: null }) } this.all({ t: 'trip', off: 1 }) } }
  logged(c) { // a fish caught at the right stop
    const T = this.trip; if (!T || T.at > 1 || !T.crew.has(c.id) || !c.p || apart(c.p[0], spot(TRIPS[T.r].stops[T.at])) > 26) return; if (++T.got >= this.share()) { T.at++; T.got = 0; if (T.at === 2) this.lure() } this.all({ t: 'trip', ...this.crew() })
  }
  lure() { const T = this.trip, ks = Object.keys(GIANTS); this.summon(ks[Math.floor(this.rand() * ks.length)], spot(TRIPS[T.r].stops[2]), 'at the last stop', true) }
  summon(k, d, where, trip) { this.giant = { k, d, where, trip, start: this.clock + 8, end: this.clock + 8 + (trip ? 400 : GIANT.len), hp: this.trust ? GIANT.share * 0.7 : GIANT.share, max: this.trust ? GIANT.share * 0.7 : GIANT.share, hands: new Map() }; this.all({ t: 'giant', ...this.big() }) }
  giants() {
    if (this.trip?.away?.size) { for (const [k, t] of this.trip.away) if (this.clock > t) this.trip.away.delete(k); if (!this.trip.away.size && !this.trip.crew.size) this.crewed() }
    const now = this.clock, g = this.giant, T = this.trip; if (T && now > T.end) { this.trip = null; this.all({ t: 'trip', off: 1 }); if (g?.trip) { this.giant = null; this.all({ t: 'giant', k: null }) } return }
    if (g) { if (now > g.end) { this.giant = null; this.all({ t: 'giant', k: null }); if (g.trip && T) this.lure() } else if (g.news && now - (g.told || 0) > 0.5) { g.news = false; g.told = now; this.all({ t: 'giant', ...this.big() }) } return }
    const k = Math.floor((now - GIANT.first) / GIANT.every); if (this.giantN == null && !this.trust) this.giantN = k; if (k < 0 || k === this.giantN || !this.people.size || this.event || this.fest?.s === 'on' || T?.at === 2) return
    this.giantN = k; const at = this.busiest(), [la, lo, where] = GIANT_AT[at] || GIANT_AT.harbor, ks = Object.keys(GIANTS); this.summon(ks[((k % ks.length) + ks.length) % ks.length], spot([la, lo]), where)
  }
  calm() { this.world = { grav: 1, wx: null }; this.all({ t: 'world', ...this.world }); for (const q of this.people.values()) { if (q.power) { q.power = null; this.all({ t: 'power', id: q.id, w: null }) } if (q.form) { q.form = ''; this.all({ t: 'form', id: q.id, z: '' }) } } } // the last developer has gone: everything back to normal
  // --- things that happen to everyone at once ---
  start(e, at) {
    const E = EVENTS[e]; if (e === 'race') { // a legendary fish that belongs somewhere else, off the shore of an island picked at random. A little time first, so that everybody can get there
      const ids = Object.keys(GIANT_AT), id = Object.hasOwn(GIANT_AT, at) ? at : ids[Math.floor(this.rand() * ids.length)], [la, lo, where] = GIANT_AT[id], l = FISH.filter((f) => f.rare === 4 && !f.legend && !f.season); this.event = { e, at: id, d: spot([la, lo]), where, f: l[Math.floor(this.rand() * l.length)].id, seed: 0, start: this.clock + 25, end: this.clock + 25 + E.len }; return this.all({ t: 'event', ...this.event })
    }
    this.event = { e, at: at || E.at || this.busiest(), seed: Math.floor(this.rand() * 1e6), start: this.clock + 5, end: this.clock + 5 + E.len }; this.all({ t: 'event', ...this.event })
  }
  first(c, f, cm) { const e = this.event; if (e?.e !== 'race' || f.id !== e.f || this.clock < e.start || !c.p || apart(c.p[0], e.d) > RACE.wide) return; this.all({ t: 'race', id: c.id, n: c.name, f: f.id, cm: Math.round(cm) }); this.stop() } // the race is won
  stop() { if (!this.event) return; this.event = null; this.eventN = Math.floor((this.clock - EVERY.first) / EVERY.event); // never two in a row without a rest
    this.all({ t: 'event', e: null }) }
  happen() {
    if (this.event) { if (this.clock > this.event.end) this.stop(); return } const k = Math.floor((this.clock - EVERY.first) / EVERY.event); if (this.eventN == null && !this.trust) this.eventN = k; if (k < 0 || k === this.eventN || !this.people.size || this.fest?.s === 'on') return; this.eventN = k
    const l = Object.entries(EVENTS).filter(([, E]) => E.own && !(E.many && this.trust)); let n = this.rand() * l.reduce((s, [, E]) => s + E.own, 0); for (const [e, E] of l) if ((n -= E.own) <= 0) return this.start(e)
  }
  // --- keeping it safe ---
  unpass(c) { if (c.pass) { this.turn?.drop(c.pass); c.pass = null } }
  tidy() { // nothing about a person is kept longer than it is needed
    const t = this.now(); this.reports = this.reports.filter((r) => r.kind !== 'player' || t - Date.parse(r.at) < 90 * 864e5); this.log = this.log.filter((l) => t - l.at < 180 * 864e5).slice(-400); this.bans = this.bans.filter((b) => !b.until || b.until > t); for (const b of this.bans) if (b.addr && b.addrUntil < t) { b.addr = ''; b.addrUntil = 0 }
  }
  barred(key, addr) { const t = this.now(); return this.bans.find((b) => (!b.until || b.until > t) && ((key && b.key === key) || (addr && b.addr === addr && b.addrUntil > t))) }
  complain(c, m, t, x) { // one player reports another. The owner reads it and decides: nobody is thrown out by reports alone
    const q = this.people.get(m.who) || this.gone.find((g) => g.id === m.who && t - g.at < 9e5); if (!q || q === c) return this.to(c, { t: 'note', x: 'That player is no longer here' }); if (t - c.said < 5000) return this.to(c, { t: 'note', x: 'Give it a few seconds, then send the next one' })
    c.said = t; c.told = (c.told || 0) + 1; if (c.told > 12) return this.to(c, { t: 'thanks', p: 1 })
    this.reports.push({ id: `${t.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: new Date(t).toISOString(), kind: 'player', from: c.name, by: this.tag(c.key), who: q.name, key: q.key, why: Object.hasOwn(WHYS, m.why) ? WHYS[m.why] : WHYS.other, text: x, about: clean(m.about, 200), said: q.heard.filter((h) => t - h.at < 6e5).map((h) => ({ at: h.at, x: h.x })) })
    if (this.reports.length > 1000) this.reports.shift(); this.dirty = true; this.stats.add('reports'); this.to(c, { t: 'thanks', p: 1 })
  }
  note(what, q, more = {}) { this.log.push({ at: this.now(), what, n: q.name, k: this.tag(q.key), ...more }) }
  // out: off the server now. A kick lasts ten minutes, a ban as many days as you say (0: for good). id: somebody playing, or a report about somebody
  out(id, { days = null, why = '' } = {}) {
    const r = this.reports.find((o) => o.id === id && o.key), q = r ? [...this.people.values(), ...[...this.gone].reverse()].find((o) => o.key === r.key) || { key: r.key, name: r.who } : this.people.get(id); if (!q || q.dev) return false
    const t = this.now(), ban = days != null, until = ban ? (days > 0 ? t + Math.min(3650, days) * 864e5 : 0) : t + 6e5, x = clean(why, 200) || r?.why || ''; const old = this.bans.find((b) => b.key === q.key); if (old && !ban) { if (!old.kick) return true } this.bans = this.bans.filter((b) => b.key !== q.key)
    this.bans.push({ id: Math.random().toString(36).slice(2, 10), key: q.key, name: q.name, why: x, at: t, until, ...(!ban && { kick: 1 }), ...(ban && q.addr && { addr: q.addr, addrUntil: until ? Math.min(until, t + 7 * 864e5) : t + 7 * 864e5 }) }); if (this.bans.length > 2000) this.bans.shift()
    this.note(ban ? 'ban' : 'kick', q, { why: x, ...(ban && { days }) }); for (const o of this.people.values()) if (o.key === q.key) { this.to(o, { t: 'kick', ...(ban ? { ban: 1, until } : {}) }); o.kick = true } this.dirty = true; this.keep(); return true
  }
  unban(id) { const b = this.bans.find((o) => o.id === id); if (!b) return false; this.bans = this.bans.filter((o) => o !== b); this.note('unban', b); this.dirty = true; this.keep(); return true }
  // --- for the owner's panel (server/admin.js) ---
  feedback() {
    this.tidy(); const seen = {}; for (const r of this.reports) if (r.key) seen[r.key] = (seen[r.key] || 0) + 1; const live = new Map([...this.people.values()].filter((c) => !c.kick).map((c) => [c.key, c.id])), shut = new Map(this.bans.map((b) => [b.key, b]))
    const hide = ({ key, ...r }) => (key ? { ...r, k: this.tag(key), times: seen[key], ...(live.has(key) && { live: live.get(key) }), ...(shut.has(key) && { ban: shut.get(key).kick ? 'kick' : 'ban' }) } : r) // a player's secret ID never leaves the server
    const t = this.now(), size = (v) => new TextEncoder().encode(JSON.stringify(v)).length, S = this.stats.save()
    return { reports: [...this.reports].reverse().map(hide), bans: [...this.bans].reverse().map((b) => ({ id: b.id, n: b.name, k: this.tag(b.key), why: b.why, at: b.at, until: b.until, kick: b.kick || 0, net: !!b.addr })), log: [...this.log].reverse(), voice: !!this.turn, online: this.people.size, max: MAX, players: Object.keys(this.board).length, now: t, up: S && this.stats.up, since: S.since, cols: COLS, hours: S.hours, errs: [...S.errs].reverse(), town: this.order(), event: this.event?.e || null,
      live: [...this.people.values()].map((c) => ({ id: c.id, n: c.name, mins: Math.round((t - c.came) / 60000), at: c.p ? NAMES[PLACES.reduce((a, b) => (apart(c.p[0], b[1]) < apart(c.p[0], a[1]) ? b : a))[0]] : '', dev: c.dev })), best: Object.entries(this.board).sort((a, b) => b[1].score - a[1].score).slice(0, 200).map(([k, e]) => ({ k: this.tag(k), n: e.name, score: e.score, fish: e.n, kinds: e.kinds.length, kos: e.kos })), size: { board: size(this.board), reports: size(this.reports), stats: size(S), disk: this.disk?.() ?? null } }
  }
  callers(c, m) { for (const q of this.people.values()) if (q !== c && q.p?.[7] === `own${c.id}`) this.to(q, m) } // whoever is standing in your house
  tag(k) { let h = 5381; for (let i = 0; i < k.length; i++) h = (Math.imul(h, 33) ^ k.charCodeAt(i)) >>> 0; return `${h.toString(36)}${k.length}` } // a short name for a player's secret ID, so the ID itself never leaves the server
  erase(tag) { const k = Object.keys(this.board).find((q) => this.tag(q) === tag); if (!k) return false; delete this.board[k]; this.dirty = true; this.keep(); this.publish(); return true }
  sort(id, what) {
    const i = this.reports.findIndex((r) => r.id === id); if (i < 0) return false
    if (what === 'delete') this.reports.splice(i, 1); else if (what === 'done' || what === 'open') this.reports[i].done = what === 'done'; else return false
    this.dirty = true; this.keep(); return true
  }
  // --- the town's order, filled by everybody's catches together ---
  need(n = this.town.n) { return order(n).need * (this.trust ? 1 : 2) }
  order() { return { n: this.town.n, got: this.town.got, need: this.need() } }
  deliver(c, f) {
    const o = order(this.town.n); if (!suits(o, f)) return; this.dirty = true
    if (++this.town.got >= this.need()) { const done = this.town.n++; this.town.got = 0; this.all({ t: 'town', ...this.order(), done, by: c.name }) } else this.towned = true
  }
  // --- contests: a notice, five minutes of fishing in one place, then prizes ---
  weigh(id, n, f, cm) { const F = this.fest; if (F?.s !== 'on' || f.at !== F.at) return; const old = F.list.get(id); if (old && old.cm >= cm) return; F.list.set(id, { id, n, f: f.id, cm }); F.news = true }
  contest(c) { const F = this.fest; if (!F) return null; const l = [...F.list.values()].sort((a, b) => b.cm - a.cm), me = l.findIndex((q) => q.id === c.id); return { s: F.s, at: F.at, start: F.start, end: F.end, top: l.slice(0, 3), n: l.length, who: F.bots.map((b) => ({ id: b.id, n: b.n, k: b.k })), ...(me >= 0 && { me: { r: me + 1, f: l[me].f, cm: l[me].cm } }) } }
  tell() { for (const c of this.people.values()) this.to(c, { t: 'fest', ...this.contest(c) }) }
  busiest() { const n = {}; for (const c of this.people.values()) if (c.p) { const id = PLACES.reduce((a, b) => (apart(c.p[0], b[1]) < apart(c.p[0], a[1]) ? b : a))[0]; n[id] = (n[id] || 0) + 1 } return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'harbor' }
  festival() {
    const k = Math.floor((this.clock - FEST.first + FEST.notice) / FEST.every), start = FEST.first + k * FEST.every, t = this.clock; let F = this.fest
    if (!F) { if (this.people.size && this.festN !== k && t < start + 60) { this.festN = k; F = this.fest = { s: 'soon', at: this.busiest(), start, end: start + FEST.len, list: new Map(), bots: !this.trust ? [] : RIVALS.map((n, i) => ({ id: -1 - i, n, k: i, at: start + 12 + this.rand() * 50 })).sort(() => this.rand() - 0.5).slice(0, 4) }; this.tell() } return }
    if (F.s === 'soon' && t >= F.start) { F.s = 'on'; this.tell() }
    if (F.s === 'on') {
      for (const b of F.bots) if (b.hook && t > b.hook.t) { this.weigh(b.id, b.n, b.hook.f, b.hook.cm); b.hook = null } else if (!b.hook && t > b.at && t < F.end - 6) { b.at = t + 40 + this.rand() * 75; const l = FISH.filter((f) => f.at === F.at && f.rare < 3 && ['any', 'day', 'night'].includes(f.when) && !f.season), f = l[Math.floor(this.rand() ** 1.7 * l.length)], cm = Math.round(f.cm[0] + (f.cm[1] - f.cm[0]) * this.rand() ** 1.6 * 0.85); b.hook = { f, cm, t: t + 3.2 }; this.all({ t: 'rival', id: b.id, f: f.id, cm }) } // hooked now, landed a moment later
      if (t >= F.end) { F.s = 'end'; this.tell(); this.fest = null; return }
      if (F.news && t - (F.told || 0) > 1) { F.news = false; F.told = t; this.tell() }
    }
  }
  entry(c) { const e = (this.board[c.key] ??= { name: c.name, score: 0, n: 0, kinds: [], big: null, kos: 0 }); e.name = c.name; return e }
  unseat(c) { this.boats.forEach((b, i) => { const s = b.s.indexOf(c.id); if (c.id && s >= 0) { b.s[s] = 0; if (s === 0 && b.s[1]) { b.s = [b.s[1], 0] } b.at = this.now(); this.all({ t: 'boat', i, b: [b.d, b.f, b.s] }) } }) }
  scores(c) {
    const rows = Object.entries(this.board), top = (f, g) => { const l = rows.filter(([, e]) => f(e) > 0).sort((a, b) => f(b[1]) - f(a[1])), mine = l.findIndex(([k]) => k === c.key), row = ([k, e], i) => ({ r: i + 1, n: e.name, v: f(e), ...(g && g(e)), ...(k === c.key && { me: 1 }) }), out = l.slice(0, 12).map(row); if (mine >= 12) out.push(row(l[mine], mine)); return out }
    return { t: 'scores', score: top((e) => e.score), big: top((e) => e.big?.[1] || 0, (e) => ({ f: e.big[0] })), kinds: top((e) => e.kinds.length), kos: top((e) => e.kos) }
  }
  // whoever came in this boat may still need it to get off the island: it stays while they are within 110 m and in no other boat
  waiting(b) { const c = this.people.get(b.by); return !!c?.p && !this.boats.some((o) => o !== b && o.s.includes(c.id)) && apart(c.p[0], b.d) < 110 }
  publish() { this.fresh = true }

  // call about 12 times a second
  tick() {
    const t = this.now(), moved = [], boats = []; this.stats.beat(this.people.size)
    for (const c of this.people.values()) {
      if (c.kick) { this.close(c); c.end?.(); continue } if (c.power && t > c.power.until) { c.power = null; this.all({ t: 'power', id: c.id, w: null }) }
      if (c.moved) { c.moved = false; moved.push([c.id, ...c.p]) }
      if (c.dead && t - c.dead > 3200) { c.dead = 0; c.hp = HP; c.shield = t + SHIELD * 1000; this.all({ t: 'up', id: c.id }) }
      else if (!c.dead && c.hp < HP && t - c.hurt > 6000 && t - (c.heal || 0) > 500) { c.heal = t; c.hp = Math.min(HP, c.hp + 3); this.all({ t: 'hp', id: c.id, hp: c.hp }) }
    }
    this.boats.forEach((b, i) => { if (b.moved) { b.moved = false; boats.push([i, b.d, b.f, b.v]) } else if (b.d && !b.s[0] && !b.s[1] && t - b.at > 180000 && !this.waiting(b)) { b.d = b.f = null; this.all({ t: 'boat', i, b: [null, null, b.s] }) } }) // left alone for three minutes, and nobody is coming back for it: it drifts home
    if (moved.length || boats.length) this.all({ t: 's', p: moved, b: boats })
    this.festival(); this.happen(); this.giants(); if (this.towned && t - (this.townAt || 0) > 1000) { this.towned = false; this.townAt = t; this.all({ t: 'town', ...this.order() }) }
    if (this.fresh && t - (this.sent || 0) > 1500) { this.fresh = false; this.sent = t; for (const c of this.people.values()) this.to(c, this.scores(c)) }
    if (this.stats.changed && t - (this.counted || 0) > 60000) { this.counted = t; this.stats.changed = false; this.dirty = true }
    if (this.dirty && t - (this.kept || 0) > 4000) this.keep()
  }
  keep() { if (!this.dirty) return; this.dirty = false; this.kept = this.now(); const l = Object.entries(this.board); if (l.length > 2000) this.board = Object.fromEntries(l.sort((a, b) => b[1].score - a[1].score).slice(0, 1500)); this.store?.save?.({ board: this.board, reports: this.reports, town: this.town, stats: this.stats.save(), bans: this.bans, log: this.log }) }
}
export const bagSize = (g) => GEAR.bag.size[g.bag]

// The shared world: who is here, who hit whom, who has which boat, chat, scores and reports.
// Pure logic with no networking in it. server/node.js runs it for many players; the game itself runs a private copy when you play alone.
import { BEAST, BIRDS, BOATS, EVENTS, EVERY, FEST, FISH, FORMS, GEAR, HP, MUTS, PEOPLE, POWERS, REGIONS, SHIELD, TOOLS, order, suits } from '../src/data.js'
import { COLS, Stats } from './stats.js'

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null)
const vec = (a) => { if (!Array.isArray(a) || a.length !== 3) return null; const v = a.map((x) => num(x, -1.01, 1.01)); if (v.includes(null)) return null; const l = Math.hypot(...v); return l > 0.5 && l < 1.5 ? v.map((x) => +(x / l).toFixed(5)) : null }
export const clean = (s, n) => String(s ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n)
const fishById = Object.fromEntries(FISH.map((f) => [f.id, f])), POSES = ['idle', 'charge', 'wait', 'reel', 'show', 'aim', 'swing', 'sit', 'row', 'down', 'wave', 'swim', 'dive', 'drown', 'rise'], ITEMS = ['none', 'rod', ...Object.keys(TOOLS)], WEATHER = ['clear', 'fair', 'cloudy', 'rain', 'storm', 'fog', 'snow', 'blizzard']
const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < 200; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0 } // takes as long for a near miss as for a wild guess
export const NBIRDS = BIRDS.reduce((s, b) => s + b.n, 0), RADIUS = 120, MAX = 40, BIRD_BACK = 75
export const worth = (f, cm, m) => Math.round(f.price * (0.8 + Math.min(1, (cm - f.cm[0]) / (f.cm[1] - f.cm[0])) * 0.7) * (MUTS[m]?.x || 1))
const NAMES = Object.fromEntries(REGIONS.map((r) => [r.id, r.name])), PLACES = REGIONS.map((r) => { const a = r.lat * Math.PI / 180, o = r.lon * Math.PI / 180; return [r.id, [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]] })
const apart = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * RADIUS

export class Room {
  // store: { load() -> { board, reports, town, stats } | null, save(data) }. now: milliseconds. key: the owner's password for Dev Mode; near: only take it from connections on this computer
  constructor({ store = null, now = Date.now, trust = false, rand = Math.random, key = null, near = false } = {}) {
    this.key = key; this.near = near; this.guess = []; this.event = null; this.eventN = null; this.world = { grav: 1, wx: null }; this.skew = 0; this.disk = null
    this.rand = rand; this.fest = null; this.festN = null; this.boomed = 0
    this.store = store; this.now = now; this.trust = trust; this.people = new Map(); this.next = 1; this.dirty = false
    const d = store?.load?.() || {}; this.board = d.board || {}; this.reports = (d.reports || []).map((r, i) => ({ id: `old-${i}`, ...r })); this.town = { n: d.town?.n || 0, got: d.town?.got || 0 }; this.stats = new Stats(d.stats, now)
    this.boats = BOATS.map(() => ({ d: null, f: null, s: [0, 0], at: 0 })); this.birds = new Array(NBIRDS).fill(0)
  }
  get clock() { return this.now() / 1000 + this.skew }
  all(m, but) { const s = JSON.stringify(m); let n = 0; for (const c of this.people.values()) if (c !== but) { c.send(s); n++ } this.stats.add('out', s.length * n / 1024) }
  to(c, m) { const s = JSON.stringify(m); this.stats.add('out', s.length / 1024); c.send(s) }
  open(send, home = true) { return { home, dev: false, form: '', power: null, frozen: 0, came: this.now(), id: 0, send, name: '', look: {}, p: null, hp: HP, dead: 0, shield: 0, hurt: 0, tough: false, voice: false, shot: 0, fish: 0, talk: [], said: 0, budget: 60, tick: this.now() } }
  face(c) { return { id: c.id, n: c.name, l: c.look, p: c.p, hp: c.hp, v: c.voice, ...(c.form && { z: c.form }), ...(c.power && { w: c.power.id }), ...(c.dev && { dev: 1 }) } }

  recv(c, raw) {
    // a connection may send 60 messages a second on average; the rest are dropped
    const t = this.now(); c.budget = Math.min(90, c.budget + (t - c.tick) * 0.06); c.tick = t; if (c.budget < 1) return; c.budget--; this.stats.add('in')
    let m; try { m = typeof raw === 'string' ? (raw.length > 24000 ? null : JSON.parse(raw)) : raw } catch { return } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return
    if (!c.id) return m.t === 'hello' ? this.hello(c, m) : undefined
    const f = Object.hasOwn(this.on, m.t) && this.on[m.t]; if (f) f.call(this, c, m, t)
  }
  hello(c, m) {
    if (this.people.size >= MAX) { this.to(c, { t: 'full' }); return }
    c.key = clean(m.key, 64) || `guest-${Math.random().toString(36).slice(2)}`; c.id = this.next++; this.rename(c, m.name); c.look = this.looks(m.look); c.shield = this.now() + SHIELD * 1000
    this.to(c, { t: 'welcome', id: c.id, clock: this.clock, name: c.name, players: [...this.people.values()].map((q) => this.face(q)), boats: this.boats.map((b) => [b.d, b.f, b.s]), birds: this.birds, town: this.order(), fest: this.contest(c), event: this.event, beast: this.beast && { hp: this.beast.hp, max: this.beast.max }, world: this.world })
    this.people.set(c.id, c); this.stats.add('joins'); this.all({ t: 'join', ...this.face(c) }, c); this.to(c, this.scores(c))
  }
  rename(c, n) { let s = clean(n, 16) || 'Angler'; const used = new Set([...this.people.values()].filter((q) => q !== c).map((q) => q.name.toLowerCase())); for (let i = 2, b = s; used.has(s.toLowerCase()); i++) s = `${b.slice(0, 13)} ${i}`; c.name = s; const e = this.board[c.key]; if (e) e.name = s }
  looks(l) { const o = {}; if (l && typeof l === 'object') for (const k of ['outfit', 'skin', 'hair', 'hairCol', 'coat', 'trim', 'boots', 'hat', 'hatCol', 'face', 'glasses', 'boat', 'rod', 'rig', 'extra', 'extraCol']) { const v = l[k]; if (Number.isInteger(v) && v >= -1 && v < 40) o[k] = v } if (['girl', 'boy', 'neither'].includes(l?.gender)) o.gender = l.gender; return o }
  close(c) { if (!c.id || !this.people.has(c.id)) return; this.people.delete(c.id); this.unseat(c); this.all({ t: 'left', id: c.id }); if (c.dev && ![...this.people.values()].some((q) => q.dev)) this.calm() }

  on = {
    p(c, m) { const d = vec(m.d), f = vec(m.f), h = num(m.h, -30, c.dev ? 400 : 80), o = Array.isArray(m.o) && vec(m.o.slice(0, 3)), oh = o && num(m.o[3], -2, 18), w = Array.isArray(m.w) && Object.hasOwn(fishById, m.w[0]) ? [m.w[0], num(m.w[1], 1, 999) || 30, Object.hasOwn(MUTS, m.w[2]) ? m.w[2] : ''] : 0; if (!d || !f || h == null) return; c.p = [d, f, +h.toFixed(2), POSES.includes(m.m) ? m.m : 'idle', +(num(m.k, -2, 2) ?? 0).toFixed(2), ITEMS.includes(m.i) ? m.i : 'none', num(m.b, -1, BOATS.length - 1) ?? -1, clean(m.r, 10), +(num(m.s, 0, 40) ?? 0).toFixed(1), m.a ? 1 : 0, o && oh != null && apart(d, o) < 30 ? [...o, +oh.toFixed(2)] : 0, w, m.v ? 1 : 0]; c.moved = true; c.tough = !!m.c },
    look(c, m) { c.look = this.looks(m.look); if (m.name != null) this.rename(c, m.name); this.all({ t: 'look', id: c.id, l: c.look, n: c.name }) },
    chat(c, m, t) { const x = clean(m.x, 160); c.talk = c.talk.filter((q) => t - q < 8000); if (!x) return; if (c.talk.length >= 5) return this.to(c, { t: 'note', x: 'Slow down a little' }); c.talk.push(t); this.stats.add('chat'); this.all({ t: 'chat', id: c.id, n: c.name, x }) },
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
      this.deliver(c, f); this.weigh(c.id, c.name, f, Math.round(cm)); this.dirty = true; if (f.rare >= 3 || MUTS[mut]?.x >= 4) this.all({ t: 'news', id: c.id, n: c.name, f: f.id, cm: Math.round(cm), ...(mut && { m: mut }) }); this.publish()
    },
    report(c, m, t) { const x = clean(m.x, 1500); if (!x) return; if (t - c.said < 15000) return this.to(c, { t: 'note', x: 'Give it a few seconds, then send the next one' }); c.said = t; this.reports.push({ id: `${t.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: new Date(t).toISOString(), kind: m.k === 'idea' ? 'idea' : 'bug', from: c.name, text: x, about: clean(m.about, 200) }); if (this.reports.length > 1000) this.reports.shift(); this.dirty = true; this.stats.add('reports'); this.to(c, { t: 'thanks' }) },
    boom(c, m, t) { if (this.town.n < 3 || t - this.boomed < 9000) return this.to(c, { t: 'note', x: this.town.n < 3 ? 'There is nothing here yet' : 'Wait for the smoke to clear' }); this.boomed = t; this.all({ t: 'boom', by: c.id, n: c.name, seed: Math.floor(this.rand() * 1e6) }) },
    voice(c, m) { c.voice = !!m.on; this.all({ t: 'voice', id: c.id, on: c.voice }) },
    rtc(c, m) { const q = this.people.get(m.to); if (q && q !== c && c.voice && q.voice && m.d && typeof m.d === 'object') this.to(q, { t: 'rtc', from: c.id, d: m.d }) }, // passes voice set-up notes between two players who both turned voice on
    scores(c) { this.to(c, this.scores(c)) },
    // hurt by something that is not a player: sharks, lava, lightning. The player's own screen notices it
    ouch(c, m, t) { const d = num(m.d, 1, 45); if (!d || c.dead || c.dev || t < c.shield || t - (c.ouch || 0) < 500) return; c.ouch = c.hurt = t; c.hp = Math.max(0, c.hp - Math.round(d * (c.tough ? 0.67 : 1))); const w = clean(m.w, 12); this.all({ t: 'hp', id: c.id, hp: c.hp, by: 0, w }); if (c.hp === 0) { c.dead = t; this.unseat(c); this.stats.add('kos'); this.all({ t: 'ko', id: c.id, by: 0, w }) } },
    // hitting the sea monster. Everyone who helped is paid when it gives up
    harm(c, m, t) { const B = this.beast, w = (Object.hasOwn(TOOLS, m.w) && TOOLS[m.w]) || (c.power?.id === m.w && POWERS[m.w]); if (!B || B.hp <= 0 || !w?.dmg || c.dead || t - (c.harm || 0) < w.wait * 800) return; c.harm = t; B.hp = Math.max(0, B.hp - w.dmg); B.by.add(c.id); if (B.hp > 0) return this.all({ t: 'beast', hp: B.hp, max: B.max }); this.all({ t: 'beast', hp: 0, max: B.max, by: [...B.by] }); this.event.end = Math.min(this.event.end, this.clock + 6); this.beast = null },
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
      else if (m.do === 'kick') { if (q && q !== c) { this.to(q, { t: 'kick' }); q.kick = true } }
      else if (m.do === 'say') { const x = clean(m.x, 140); if (x) this.all({ t: 'banner', x }) }
      else if (m.do === 'world') { if ('grav' in m) this.world.grav = num(m.grav, 0, 3) ?? 1; if ('wx' in m) this.world.wx = WEATHER.includes(m.wx) ? m.wx : null; this.all({ t: 'world', ...this.world }) }
      else if (m.do === 'time') { const x = num(m.x, 1, 600) || 0; this.skew += x; if (this.event) { this.event.end += x; this.event.start += x } for (const o of this.people.values()) this.to(o, { t: 'clock', clock: this.clock }) }
      else if (m.do === 'event') { if (m.x === 'stop') this.stop(); else if (Object.hasOwn(EVENTS, m.x)) this.start(m.x, PLACES.some((p) => p[0] === m.at) ? m.at : null) }
    },
  }
  calm() { this.world = { grav: 1, wx: null }; this.all({ t: 'world', ...this.world }); for (const q of this.people.values()) { if (q.power) { q.power = null; this.all({ t: 'power', id: q.id, w: null }) } if (q.form) { q.form = ''; this.all({ t: 'form', id: q.id, z: '' }) } } } // the last developer has gone: everything back to normal
  // --- things that happen to everyone at once ---
  start(e, at) { const E = EVENTS[e]; this.beast = e === 'monster' ? { hp: BEAST.hp * (1 + 0.5 * Math.max(0, this.people.size - 1)), by: new Set() } : null; if (this.beast) this.beast.max = this.beast.hp; this.event = { e, at: at || E.at || this.busiest(), seed: Math.floor(this.rand() * 1e6), start: this.clock + 5, end: this.clock + 5 + E.len }; this.all({ t: 'event', ...this.event, ...(this.beast && { max: this.beast.max }) }) }
  stop() { if (!this.event) return; this.event = null; this.eventN = Math.floor((this.clock - EVERY.first) / EVERY.event); // never two in a row without a rest
    this.beast = null; this.all({ t: 'event', e: null }) }
  happen() {
    if (this.event) { if (this.clock > this.event.end) this.stop(); return } const k = Math.floor((this.clock - EVERY.first) / EVERY.event); if (this.eventN == null && !this.trust) this.eventN = k; if (k < 0 || k === this.eventN || !this.people.size || this.fest?.s === 'on') return; this.eventN = k
    const l = Object.entries(EVENTS).filter(([, E]) => E.own); let n = this.rand() * l.reduce((s, [, E]) => s + E.own, 0); for (const [e, E] of l) if ((n -= E.own) <= 0) return this.start(e)
  }
  // --- for the owner's panel (server/admin.js) ---
  feedback() {
    const t = this.now(), size = (v) => new TextEncoder().encode(JSON.stringify(v)).length, S = this.stats.save()
    return { reports: [...this.reports].reverse(), online: this.people.size, max: MAX, players: Object.keys(this.board).length, now: t, up: S && this.stats.up, since: S.since, cols: COLS, hours: S.hours, errs: [...S.errs].reverse(), town: this.order(), event: this.event?.e || null,
      live: [...this.people.values()].map((c) => ({ id: c.id, n: c.name, mins: Math.round((t - c.came) / 60000), at: c.p ? NAMES[PLACES.reduce((a, b) => (apart(c.p[0], b[1]) < apart(c.p[0], a[1]) ? b : a))[0]] : '', dev: c.dev })), best: Object.entries(this.board).sort((a, b) => b[1].score - a[1].score).slice(0, 200).map(([k, e]) => ({ k: this.tag(k), n: e.name, score: e.score, fish: e.n, kinds: e.kinds.length, kos: e.kos })), size: { board: size(this.board), reports: size(this.reports), stats: size(S), disk: this.disk?.() ?? null } }
  }
  tag(k) { let h = 5381; for (let i = 0; i < k.length; i++) h = (Math.imul(h, 33) ^ k.charCodeAt(i)) >>> 0; return `${h.toString(36)}${k.length}` } // a short name for a player's secret ID, so the ID itself never leaves the server
  kick(id) { const q = this.people.get(id); if (!q) return false; this.to(q, { t: 'kick' }); q.kick = true; return true }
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
  contest(c) { const F = this.fest; if (!F) return null; const l = [...F.list.values()].sort((a, b) => b.cm - a.cm), me = l.findIndex((q) => q.id === c.id); return { s: F.s, at: F.at, start: F.start, end: F.end, top: l.slice(0, 3), n: l.length, ...(me >= 0 && { me: { r: me + 1, f: l[me].f, cm: l[me].cm } }) } }
  tell() { for (const c of this.people.values()) this.to(c, { t: 'fest', ...this.contest(c) }) }
  busiest() { const n = {}; for (const c of this.people.values()) if (c.p) { const id = PLACES.reduce((a, b) => (apart(c.p[0], b[1]) < apart(c.p[0], a[1]) ? b : a))[0]; n[id] = (n[id] || 0) + 1 } return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || 'harbor' }
  festival() {
    const k = Math.floor((this.clock - FEST.first + FEST.notice) / FEST.every), start = FEST.first + k * FEST.every, t = this.clock; let F = this.fest
    if (!F) { if (this.people.size && this.festN !== k && t < start + 60) { this.festN = k; F = this.fest = { s: 'soon', at: this.busiest(), start, end: start + FEST.len, list: new Map() }; this.tell() } return }
    if (F.s === 'soon' && t >= F.start) { // with only a few people about, the neighbours join in
      F.s = 'on'; F.bots = this.people.size > 3 ? [] : PEOPLE.map((p, i) => ({ id: -1 - i, n: p.name, at: t + 20 + this.rand() * 70 })).sort(() => this.rand() - 0.5).slice(0, 4); this.tell()
    }
    if (F.s === 'on') {
      for (const b of F.bots) if (t > b.at && t < F.end) { b.at = t + 45 + this.rand() * 75; const l = FISH.filter((f) => f.at === F.at && f.rare < 3 && ['any', 'day', 'night'].includes(f.when)), f = l[Math.floor(this.rand() ** 1.7 * l.length)]; this.weigh(b.id, b.n, f, Math.round(f.cm[0] + (f.cm[1] - f.cm[0]) * this.rand() ** 1.6 * 0.85)) }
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
    this.festival(); this.happen(); if (this.towned && t - (this.townAt || 0) > 1000) { this.towned = false; this.townAt = t; this.all({ t: 'town', ...this.order() }) }
    if (this.fresh && t - (this.sent || 0) > 1500) { this.fresh = false; this.sent = t; for (const c of this.people.values()) this.to(c, this.scores(c)) }
    if (this.stats.changed && t - (this.counted || 0) > 60000) { this.counted = t; this.stats.changed = false; this.dirty = true }
    if (this.dirty && t - (this.kept || 0) > 4000) this.keep()
  }
  keep() { if (!this.dirty) return; this.dirty = false; this.kept = this.now(); const l = Object.entries(this.board); if (l.length > 2000) this.board = Object.fromEntries(l.sort((a, b) => b[1].score - a[1].score).slice(0, 1500)); this.store?.save?.({ board: this.board, reports: this.reports, town: this.town, stats: this.stats.save() }) }
}
export const bagSize = (g) => GEAR.bag.size[g.bag]

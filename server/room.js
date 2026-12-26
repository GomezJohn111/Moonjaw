// The shared world: who is here, who hit whom, who has which boat, chat, scores and reports.
// Pure logic with no networking in it. server/node.js runs it for many players; the game itself runs a private copy when you play alone.
import { BIRDS, BOATS, FEST, FISH, GEAR, HP, PEOPLE, REGIONS, SHIELD, TOOLS, order, suits } from '../src/data.js'

const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null)
const vec = (a) => { if (!Array.isArray(a) || a.length !== 3) return null; const v = a.map((x) => num(x, -1.01, 1.01)); if (v.includes(null)) return null; const l = Math.hypot(...v); return l > 0.5 && l < 1.5 ? v.map((x) => +(x / l).toFixed(5)) : null }
export const clean = (s, n) => String(s ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n)
const fishById = Object.fromEntries(FISH.map((f) => [f.id, f])), POSES = ['idle', 'charge', 'wait', 'reel', 'show', 'aim', 'swing', 'sit', 'row', 'down', 'wave', 'swim', 'dive', 'drown', 'rise'], ITEMS = ['none', 'rod', 'sling', 'harpoon', 'paddle']
export const NBIRDS = BIRDS.reduce((s, b) => s + b.n, 0), RADIUS = 120, MAX = 40, BIRD_BACK = 75
export const worth = (f, cm) => Math.round(f.price * (0.8 + ((cm - f.cm[0]) / (f.cm[1] - f.cm[0])) * 0.7))
const PLACES = REGIONS.map((r) => { const a = r.lat * Math.PI / 180, o = r.lon * Math.PI / 180; return [r.id, [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)]] })
const apart = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * RADIUS

export class Room {
  // store: { load() -> { board, reports, town } | null, save(data) }. now: milliseconds
  constructor({ store = null, now = Date.now, trust = false, rand = Math.random } = {}) {
    this.rand = rand; this.fest = null; this.festN = null; this.boomed = 0
    this.store = store; this.now = now; this.trust = trust; this.people = new Map(); this.next = 1; this.dirty = false
    const d = store?.load?.() || {}; this.board = d.board || {}; this.reports = (d.reports || []).map((r, i) => ({ id: `old-${i}`, ...r })); this.town = { n: d.town?.n || 0, got: d.town?.got || 0 }
    this.boats = BOATS.map(() => ({ d: null, f: null, s: [0, 0], at: 0 })); this.birds = new Array(NBIRDS).fill(0)
  }
  get clock() { return this.now() / 1000 }
  all(m, but) { const s = JSON.stringify(m); for (const c of this.people.values()) if (c !== but) c.send(s) }
  to(c, m) { c.send(JSON.stringify(m)) }
  open(send) { return { id: 0, send, name: '', look: {}, p: null, hp: HP, dead: 0, shield: 0, hurt: 0, tough: false, voice: false, shot: 0, fish: 0, talk: [], said: 0, budget: 60, tick: this.now() } }
  face(c) { return { id: c.id, n: c.name, l: c.look, p: c.p, hp: c.hp, v: c.voice } }

  recv(c, raw) {
    // a connection may send 60 messages a second on average; the rest are dropped
    const t = this.now(); c.budget = Math.min(90, c.budget + (t - c.tick) * 0.06); c.tick = t; if (c.budget < 1) return; c.budget--
    let m; try { m = typeof raw === 'string' ? (raw.length > 24000 ? null : JSON.parse(raw)) : raw } catch { return } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return
    if (!c.id) return m.t === 'hello' ? this.hello(c, m) : undefined
    const f = Object.hasOwn(this.on, m.t) && this.on[m.t]; if (f) f.call(this, c, m, t)
  }
  hello(c, m) {
    if (this.people.size >= MAX) { this.to(c, { t: 'full' }); return }
    c.key = clean(m.key, 64) || `guest-${Math.random().toString(36).slice(2)}`; c.id = this.next++; this.rename(c, m.name); c.look = this.looks(m.look); c.shield = this.now() + SHIELD * 1000
    this.to(c, { t: 'welcome', id: c.id, clock: this.clock, name: c.name, players: [...this.people.values()].map((q) => this.face(q)), boats: this.boats.map((b) => [b.d, b.f, b.s]), birds: this.birds, town: this.order(), fest: this.contest(c) })
    this.people.set(c.id, c); this.all({ t: 'join', ...this.face(c) }, c); this.to(c, this.scores(c))
  }
  rename(c, n) { let s = clean(n, 16) || 'Angler'; const used = new Set([...this.people.values()].filter((q) => q !== c).map((q) => q.name.toLowerCase())); for (let i = 2, b = s; used.has(s.toLowerCase()); i++) s = `${b.slice(0, 13)} ${i}`; c.name = s; const e = this.board[c.key]; if (e) e.name = s }
  looks(l) { const o = {}; if (l && typeof l === 'object') for (const k of ['outfit', 'skin', 'hair', 'hairCol', 'coat', 'trim', 'boots', 'hat', 'hatCol', 'face', 'glasses', 'boat']) { const v = l[k]; if (Number.isInteger(v) && v >= -1 && v < 40) o[k] = v } if (['girl', 'boy', 'neither'].includes(l?.gender)) o.gender = l.gender; return o }
  close(c) { if (!c.id || !this.people.has(c.id)) return; this.people.delete(c.id); this.unseat(c); this.all({ t: 'left', id: c.id }) }

  on = {
    p(c, m) { const d = vec(m.d), f = vec(m.f), h = num(m.h, -12, 80); if (!d || !f || h == null) return; c.p = [d, f, +h.toFixed(2), POSES.includes(m.m) ? m.m : 'idle', +(num(m.k, -2, 2) ?? 0).toFixed(2), ITEMS.includes(m.i) ? m.i : 'none', num(m.b, -1, BOATS.length - 1) ?? -1, clean(m.r, 10), +(num(m.s, 0, 20) ?? 0).toFixed(1), m.a ? 1 : 0]; c.moved = true; c.tough = !!m.c },
    look(c, m) { c.look = this.looks(m.look); if (m.name != null) this.rename(c, m.name); this.all({ t: 'look', id: c.id, l: c.look, n: c.name }) },
    chat(c, m, t) { const x = clean(m.x, 160); c.talk = c.talk.filter((q) => t - q < 8000); if (!x) return; if (c.talk.length >= 5) return this.to(c, { t: 'note', x: 'Slow down a little' }); c.talk.push(t); this.all({ t: 'chat', id: c.id, n: c.name, x }) },
    hit(c, m, t) {
      const w = TOOLS[m.w], q = this.people.get(m.to); if (!w || !q || q === c || c.dead || q.dead || !c.p || !q.p) return
      if (t - c.shot < w.wait * 800 || t < q.shield || c.p[7] || q.p[7] || apart(c.p[0], q.p[0]) > (w.reach ? w.reach + 2 : 60)) return
      c.shot = t; c.shield = 0; q.hp = Math.max(0, q.hp - Math.round(w.dmg * (q.tough ? 0.67 : 1))); q.hurt = t; this.all({ t: 'hp', id: q.id, hp: q.hp, by: c.id, w: m.w })
      if (q.hp === 0) { q.dead = t; this.unseat(q); this.entry(c).kos++; this.dirty = true; this.all({ t: 'ko', id: q.id, by: c.id }); this.publish() }
    },
    shot(c, m) { const o = Array.isArray(m.o) && m.o.length === 3 && m.o.map((v) => num(v, -200, 200)), v = vec(m.v); if (!TOOLS[m.w] || c.dead || !o || o.includes(null) || !v) return; this.all({ t: 'shot', id: c.id, w: m.w, o, v }, c) }, // so others see it fly
    bird(c, m, t) { const i = num(m.i, 0, NBIRDS - 1); if (i == null || !Number.isInteger(i) || this.birds[i] > this.clock || t - c.shot < 300) return; c.shot = t; this.birds[i] = this.clock + BIRD_BACK; this.all({ t: 'bird', i, by: c.id, back: this.birds[i] }) },
    board(c, m, t) { const b = this.boats[m.i]; if (!b || c.dead) return; if (BOATS[m.i].town > this.town.n) return this.to(c, { t: 'note', x: 'That boat is not finished yet' }); const s = b.s[0] ? 1 : 0; if (b.s[s] || b.s.includes(c.id)) return this.to(c, { t: 'note', x: 'That boat is full' }); if (!b.d) { b.d = vec(m.d); b.f = vec(m.f); if (!b.d || !b.f) { b.d = b.f = null; return } } this.unseat(c); b.s[s] = c.id; b.at = t; b.by = c.id; this.all({ t: 'boat', i: m.i, b: [b.d, b.f, b.s] }) },
    ashore(c) { this.unseat(c) },
    sail(c, m, t) { const b = this.boats[m.i], d = vec(m.d), f = vec(m.f); if (!b || b.s[0] !== c.id || !d || !f) return; b.d = d; b.f = f; b.v = +(num(m.v, -20, 20) ?? 0).toFixed(1); b.at = t; b.moved = true },
    caught(c, m, t) { // the catch itself happens on the player's screen; only believable ones count
      const f = Object.hasOwn(fishById, m.f) && fishById[m.f], cm = num(m.cm, 1, 999); if (!f || cm == null || cm < f.cm[0] || cm > f.cm[1] || t - c.fish < (this.trust ? 0 : 5000)) return; c.fish = t
      const e = this.entry(c); e.score += worth(f, cm); e.n++; if (!e.kinds.includes(f.id)) e.kinds.push(f.id); if (!e.big || cm > e.big[1]) e.big = [f.id, Math.round(cm)]
      this.deliver(c, f); this.weigh(c.id, c.name, f, Math.round(cm)); this.dirty = true; if (f.rare >= 3) this.all({ t: 'news', id: c.id, n: c.name, f: f.id, cm: Math.round(cm) }); this.publish()
    },
    report(c, m, t) { const x = clean(m.x, 1500); if (!x) return; if (t - c.said < 15000) return this.to(c, { t: 'note', x: 'Give it a few seconds, then send the next one' }); c.said = t; this.reports.push({ id: `${t.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: new Date(t).toISOString(), kind: m.k === 'idea' ? 'idea' : 'bug', from: c.name, text: x, about: clean(m.about, 200) }); if (this.reports.length > 1000) this.reports.shift(); this.dirty = true; this.to(c, { t: 'thanks' }) },
    boom(c, m, t) { if (this.town.n < 3 || t - this.boomed < 9000) return this.to(c, { t: 'note', x: this.town.n < 3 ? 'There is nothing here yet' : 'Wait for the smoke to clear' }); this.boomed = t; this.all({ t: 'boom', by: c.id, n: c.name, seed: Math.floor(this.rand() * 1e6) }) },
    voice(c, m) { c.voice = !!m.on; this.all({ t: 'voice', id: c.id, on: c.voice }) },
    rtc(c, m) { const q = this.people.get(m.to); if (q && q !== c && c.voice && q.voice && m.d && typeof m.d === 'object') this.to(q, { t: 'rtc', from: c.id, d: m.d }) }, // passes voice set-up notes between two players who both turned voice on
    scores(c) { this.to(c, this.scores(c)) },
  }
  // --- for the owner's panel (server/admin.js) ---
  feedback() { return { reports: [...this.reports].reverse(), online: this.people.size, players: Object.keys(this.board).length } }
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
    const t = this.now(), moved = [], boats = []
    for (const c of this.people.values()) {
      if (c.moved) { c.moved = false; moved.push([c.id, ...c.p]) }
      if (c.dead && t - c.dead > 3200) { c.dead = 0; c.hp = HP; c.shield = t + SHIELD * 1000; this.all({ t: 'up', id: c.id }) }
      else if (!c.dead && c.hp < HP && t - c.hurt > 6000 && t - (c.heal || 0) > 500) { c.heal = t; c.hp = Math.min(HP, c.hp + 3); this.all({ t: 'hp', id: c.id, hp: c.hp }) }
    }
    this.boats.forEach((b, i) => { if (b.moved) { b.moved = false; boats.push([i, b.d, b.f, b.v]) } else if (b.d && !b.s[0] && !b.s[1] && t - b.at > 180000 && !this.waiting(b)) { b.d = b.f = null; this.all({ t: 'boat', i, b: [null, null, b.s] }) } }) // left alone for three minutes, and nobody is coming back for it: it drifts home
    if (moved.length || boats.length) this.all({ t: 's', p: moved, b: boats })
    this.festival(); if (this.towned && t - (this.townAt || 0) > 1000) { this.towned = false; this.townAt = t; this.all({ t: 'town', ...this.order() }) }
    if (this.fresh && t - (this.sent || 0) > 1500) { this.fresh = false; this.sent = t; for (const c of this.people.values()) this.to(c, this.scores(c)) }
    if (this.dirty && t - (this.kept || 0) > 4000) this.keep()
  }
  keep() { if (!this.dirty) return; this.dirty = false; this.kept = this.now(); const l = Object.entries(this.board); if (l.length > 2000) this.board = Object.fromEntries(l.sort((a, b) => b[1].score - a[1].score).slice(0, 1500)); this.store?.save?.({ board: this.board, reports: this.reports, town: this.town }) }
}
export const bagSize = (g) => GEAR.bag.size[g.bag]

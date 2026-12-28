// node test/room.test.mjs : checks the shared-world rules without a browser
import assert from 'node:assert/strict'
import { Room, NBIRDS } from '../server/room.js'
import { EVENTS, FISH, TRIPS } from '../src/data.js'
let t = 1e6; const saved = [], room = new Room({ now: () => t, store: { load: () => null, save: (d) => saved.push(structuredClone(d)) } })
const join = (name) => { const got = [], c = room.open((s) => got.push(JSON.parse(s))); room.recv(c, { t: 'hello', name, key: name + '-secret', look: { outfit: 2, bad: 9 } }); return { c, got, say: (m) => room.recv(c, m), last: (k) => got.findLast((m) => m.t === k), count: (k) => got.filter((m) => m.t === k).length } }
const go = (ms) => { for (let i = 0; i < ms; i += 80) { t += 80; room.tick() } }
const at = (x, z = 0) => { const v = [x / 120, z / 120, 1], l = Math.hypot(...v); return v.map((q) => q / l) }, here = (d, o = {}) => ({ t: 'p', d, f: [1, 0, 0], h: 1, m: 'idle', k: 0, i: 'sling', b: -1, r: '', s: 0, a: 0, ...o })
const a = join('Ann'), b = join('Ann'), c = join('<b>Cy</b>\u0007 the very long name indeed')
assert.equal(b.c.name, 'Ann 2'); assert.ok(!/[<>\u0007]/.test(c.c.name) && c.c.name.length <= 16); assert.deepEqual(a.c.look, { outfit: 2 }); assert.equal(a.count('join'), 2); assert.equal(c.last('welcome').players.length, 2)
assert.ok(!JSON.stringify([a.got, b.got]).includes('secret'), 'secret keys never leave the server')
a.say(here(at(0))); b.say(here(at(5))); c.say(here(at(100))); go(80); assert.equal(a.last('s').p.length, 3)
a.say(here([NaN, 0, 1])); a.say(here(null)); a.say('{bad'); a.say({ t: 'constructor' }); a.say({ t: '__proto__' }); a.say(null); assert.deepEqual(a.c.p[0].map((x) => +x.toFixed(3)), [0, 0, 1])
// fighting
a.say({ t: 'hit', to: b.c.id, w: 'sling' }); assert.equal(b.c.hp, 100, 'new arrivals are protected'); go(6100)
a.say({ t: 'hit', to: b.c.id, w: 'sling' }); assert.equal(b.c.hp, 86); a.say({ t: 'hit', to: b.c.id, w: 'sling' }); assert.equal(b.c.hp, 86, 'cooldown'); go(900)
a.say({ t: 'hit', to: c.c.id, w: 'sling' }); assert.equal(c.c.hp, 100, 'too far'); a.say({ t: 'hit', to: a.c.id, w: 'sling' }); a.say({ t: 'hit', to: b.c.id, w: 'nuke' }); assert.equal(b.c.hp, 86)
b.say(here(at(5), { r: 'shop' })); a.say({ t: 'hit', to: b.c.id, w: 'sling' }); assert.equal(b.c.hp, 86, 'safe indoors'); b.say(here(at(5), { c: 1 })); go(1800); a.say({ t: 'hit', to: b.c.id, w: 'harpoon' }); assert.equal(b.c.hp, 56, 'padded coat')
go(9000); assert.ok(b.c.hp > 56, 'heals'); for (let i = 0; i < 4; i++) { a.say({ t: 'hit', to: b.c.id, w: 'harpoon' }); go(2300) } assert.equal(a.count('ko'), 1); go(3500); assert.equal(b.c.hp, 100); assert.equal(a.count('up'), 1); assert.equal(a.last('scores').kos[0].v, 1)
// boats
a.say({ t: 'board', i: 0, d: at(3), f: [1, 0, 0] }); b.say({ t: 'board', i: 0, d: at(3), f: [1, 0, 0] }); c.say({ t: 'board', i: 0, d: at(3), f: [1, 0, 0] }); assert.deepEqual(room.boats[0].s, [a.c.id, b.c.id]); assert.match(c.last('note').x, /full/)
b.say({ t: 'sail', i: 0, d: at(50), f: [1, 0, 0] }); assert.ok(room.boats[0].d[0] < 0.1, 'only the driver steers'); a.say({ t: 'sail', i: 0, d: at(20), f: [1, 0, 0], v: 5 }); go(80); assert.equal(c.last('s').b.length, 1); a.say({ t: 'ashore' }); assert.deepEqual(room.boats[0].s, [b.c.id, 0]); b.say({ t: 'ashore' }); go(400000); assert.ok(room.boats[0].d, 'waits for the person who came in it'); const far = at(-119); b.say(here(far)); b.say({ t: 'board', i: 1, d: far, f: [1, 0, 0] }); go(181000); assert.equal(room.boats[0].d, null, 'drifts home once they have another'); b.say({ t: 'ashore' })
a.say(here(at(0), { m: 'dive', h: -6 })); assert.equal(a.c.p[2], -6); assert.equal(a.c.p[3], 'dive')
// birds, fish, chat, reports
a.say({ t: 'bird', i: 3 }); go(400); b.say({ t: 'bird', i: 3 }); b.say({ t: 'bird', i: 1.5 }); b.say({ t: 'bird', i: NBIRDS + 5 }); assert.equal(a.count('bird'), 2); assert.equal(a.got.find((m) => m.t === 'bird').by, a.c.id)
go(6000); a.say({ t: 'caught', f: 'sardine', cm: 12 }); a.say({ t: 'caught', f: 'sardine', cm: 13 }); go(6000); a.say({ t: 'caught', f: 'sardine', cm: 900 }); a.say({ t: 'caught', f: 'toString', cm: 10 }); a.say({ t: 'caught', f: 'koi', cm: 80 }); go(2000); { const s = a.last('scores'); assert.equal(s.kinds[0].v, 2); assert.equal(s.big[0].f, 'koi'); assert.equal(s.score[0].me, 1); assert.equal(b.count('news'), 1) }
for (let i = 0; i < 9; i++) b.say({ t: 'chat', x: ` hello  ${i} ` }); assert.equal(a.count('chat'), 5); assert.equal(a.last('chat').x, 'hello 4')
a.say({ t: 'report', k: 'bug', x: 'The duck is rude' }); a.say({ t: 'report', k: 'bug', x: 'Again' }); assert.equal(room.reports.length, 1); go(5000); assert.equal(saved.at(-1).reports[0].text, 'The duck is rude')
a.say({ t: 'voice', on: true }); assert.match(a.last('relay').no, /not set up/, 'no relay, no voice'); assert.equal(a.c.voice, false)
const n = b.count('chat'); for (let i = 0; i < 500; i++) c.say(here(at(i % 5))); assert.ok(c.c.budget < 1, 'flood is cut off'); room.close(a.c); assert.equal(b.last('left').id, a.c.id); assert.equal(room.people.size, 2)
// the town's order: only suitable fish count, a shared server asks for twice as many, and the total is kept
{ let k = 5e8; const kept = [], R = new Room({ now: () => k, trust: true, rand: () => 0.5, store: { load: () => ({ town: { n: 1, got: 18 } }), save: (d) => kept.push(structuredClone(d)) } }), got = [], q = R.open((s) => got.push(JSON.parse(s))), say = (m) => R.recv(q, m), last = (t) => got.findLast((m) => m.t === t), wait = (s) => { for (let i = 0; i < s * 4; i++) { k += 250; R.tick() } }
  say({ t: 'hello', name: 'Dee', key: 'dee' }); assert.deepEqual(got[0].town, { n: 1, got: 18, need: 20 }); say({ t: 'caught', f: 'sardine', cm: 12 }); assert.equal(R.town.got, 18); say({ t: 'board', i: 8, d: at(0), f: [1, 0, 0] }); assert.match(last('note').x, /not finished/); say({ t: 'boom' }); assert.match(last('note').x, /nothing here/)
  say({ t: 'caught', f: 'perch', cm: 20 }); say({ t: 'caught', f: 'smelt', cm: 15 }); assert.equal(last('town').done, 1); assert.deepEqual(R.town, { n: 2, got: 0 }); assert.equal(room.need(0), 50); wait(5); assert.deepEqual(kept.at(-1).town, { n: 2, got: 0 })
  R.town.n = 4; say({ t: 'board', i: 8, d: at(0), f: [1, 0, 0] }); assert.equal(R.boats[8].s[0], q.id); say({ t: 'ashore' }); say({ t: 'boom' }); assert.equal(got.filter((m) => m.t === 'boom').length, 1); say({ t: 'boom' }); assert.equal(got.filter((m) => m.t === 'boom').length, 1); for (let i = 0; i < 9; i++) assert.ok(R.need(i) > 0) }
// contests: a notice, then only fish from that place count, the biggest wins, and the next one comes round
{ let k = 0, dice = 7; const R = new Room({ now: () => k, trust: true, rand: () => (dice = (dice * 16807) % 2147483647) / 2147483647 }), got = [], q = R.open((s) => got.push(JSON.parse(s))), say = (m) => R.recv(q, m), F = () => got.filter((m) => m.t === 'fest'), wait = (s) => { for (let i = 0; i < s * 4; i++) { k += 250; R.tick() } }
  say({ t: 'hello', name: 'Eli', key: 'eli' }); say({ t: 'p', d: at(4), f: [1, 0, 0], h: 1 }); wait(350); assert.equal(F().length, 0); wait(20); assert.equal(F()[0].s, 'soon'); assert.equal(F()[0].at, 'harbor'); say({ t: 'caught', f: 'mackerel', cm: 38 }); assert.equal(R.fest.list.size, 0, 'too early')
  wait(60); assert.equal(R.fest.s, 'on'); say({ t: 'caught', f: 'eel', cm: 95 }); assert.ok(!R.fest.list.has(q.id), 'wrong place'); say({ t: 'caught', f: 'lamplighter', cm: 54 }); say({ t: 'caught', f: 'sardine', cm: 10 }); wait(2); assert.deepEqual(F().at(-1).me, { r: 1, f: 'lamplighter', cm: 54 }); wait(300); const e = F().at(-1); assert.equal(e.s, 'end'); assert.equal(e.me.r, 1); assert.ok(e.n > 2, 'neighbours took part'); assert.equal(R.fest, null); wait(560); assert.equal(R.fest.s, 'soon') }
// what the owner may do in Dev Mode, and what nobody else may
{ let k = 1e9; const R = new Room({ now: () => k, key: 'a-test-only-password', near: true, rand: () => 0.4 }), make = (n, home) => { const got = [], q = R.open((s) => got.push(JSON.parse(s)), home); R.recv(q, { t: 'hello', name: n, key: n }); return { q, got, say: (m) => R.recv(q, m), last: (t) => got.findLast((m) => m.t === t), count: (t) => got.filter((m) => m.t === t).length } }, wait = (s) => { for (let i = 0; i < s * 4; i++) { k += 250; R.tick() } }
  const o = make('Own', true), g = make('Gus', false); g.say({ t: 'dev', do: 'world', grav: 0 }); g.say({ t: 'dev', do: 'event', x: 'erupt' }); assert.equal(R.world.grav, 1, 'only the owner'); assert.equal(R.event, null)
  g.say({ t: 'dev', key: 'a-test-only-password' }); assert.equal(g.q.dev, false, 'only on the computer running it'); assert.ok(g.last('dev').no); o.say({ t: 'dev', key: 'nope' }); assert.equal(o.q.dev, false); o.say({ t: 'dev', key: 'a-test-only-password' }); assert.equal(o.q.dev, true); assert.equal(g.last('dev').on, true, 'everyone is told')
  assert.ok(!JSON.stringify(g.got).includes('test-only'), 'the password never comes back out')
  o.say({ t: 'dev', do: 'form', x: 'angel' }); assert.equal(g.last('form').z, 'angel'); o.say({ t: 'dev', do: 'form', x: 'toString' }); assert.equal(o.q.form, 'angel'); o.say({ t: 'dev', do: 'world', grav: 0, wx: 'snow' }); assert.deepEqual([g.last('world').grav, g.last('world').wx], [0, 'snow'])
  o.say({ t: 'dev', do: 'power', to: g.q.id, x: 'random', s: 10 }); assert.ok(g.q.power); wait(11); assert.equal(g.q.power, null, 'powers wear off'); o.say({ t: 'dev', do: 'boost', to: 'others', k: 'speed', x: 9 }); assert.equal(g.count('boost'), 1); assert.equal(o.count('boost'), 0)
  o.say({ t: 'p', d: at(0), f: [1, 0, 0], h: 60 }); o.say({ t: 'dev', do: 'pull', to: g.q.id }); assert.equal(g.last('pull').h, 60)
  // events: start, stop, and nothing for a name the world does not know
  o.say({ t: 'dev', do: 'event', x: 'erupt' }); assert.equal(g.last('event').e, 'erupt'); o.say({ t: 'dev', do: 'event', x: 'stop' }); assert.equal(R.event, null); o.say({ t: 'dev', do: 'event', x: 'monster' }); assert.equal(R.event, null); wait(20)
  // hurt by the world, eating to heal, errors counted without names
  k += 1e4; g.say({ t: 'ouch', d: 30, w: 'shark' }); assert.equal(g.q.hp, 70); g.say({ t: 'eat' }); g.say({ t: 'eat' }); assert.equal(g.q.hp, 100); k += 5000; g.say({ t: 'eat' }); assert.equal(g.q.hp, 100); k += 1000; o.say({ t: 'ouch', d: 30, w: 'shark' }); assert.equal(o.q.hp, 100, 'nothing hurts the owner')
  g.say({ t: 'oops', x: 'It broke <b>', at: 'main.js:1' }); const f = R.feedback(); assert.equal(f.errs[0].n, 1); assert.ok(!JSON.stringify(f.errs).includes('Gus')); assert.equal(f.live.length, 2); assert.ok(!JSON.stringify(f).includes('"Gus-') && f.hours.length); assert.ok(R.out(g.q.id)); assert.equal(g.count('kick'), 1); assert.equal(R.erase('nobody'), false)
  // a changed fish is worth more, a made-up one is not, and everything calms down when the owner leaves
  k += 1e4; g.say({ t: 'caught', f: 'sardine', cm: 12 }); const plain = R.board.Gus.score; k += 1e4; g.say({ t: 'caught', f: 'sardine', cm: 12, m: 'gold' }); const more = R.board.Gus.score - plain; assert.ok(more > plain, 'mutations pay more'); k += 1e4; g.say({ t: 'caught', f: 'sardine', cm: 12, m: 'constructor' }); assert.equal(R.board.Gus.score - plain - more, plain)
  assert.equal(R.world.grav, 0); R.close(o.q); assert.equal(R.world.grav, 1); assert.equal(R.world.wx, null) }
// houses: looked into only while the owner leaves the door open. Giants and expeditions: everybody pulls, nobody can cheat it down alone
{ let k = 1e9; const R = new Room({ now: () => k, rand: () => 0.4 }), make = (n) => { const got = [], q = R.open((s) => got.push(JSON.parse(s))); R.recv(q, { t: 'hello', name: n, key: n }); return { q, got, say: (m) => R.recv(q, m), last: (t) => got.findLast((m) => m.t === t) } }, wait = (s) => { for (let i = 0; i < s * 4; i++) { k += 250; R.tick() } }
  const o = make('Owen'), g = make('Gia'); o.say({ t: 'home', h: { open: false } }); g.say({ t: 'visit', to: o.q.id }); assert.equal(g.last('house').no, 1, 'a closed door stays closed'); o.say({ t: 'home', h: { open: true, put: { nonsense: { id: 'xxx' } }, evil: 'x'.repeat(99) } }); assert.equal(g.last('door').o, 1); g.say({ t: 'visit', to: o.q.id }); assert.ok(g.last('house').h); assert.ok(!JSON.stringify(g.last('house')).includes('xxx'), 'only known things are kept')
  const spot = R.boats && [0.05, -0.29, 0.95], d = spot.map((v) => v / Math.hypot(...spot)), near = { t: 'p', d, f: [1, 0, 0], h: 1 }; o.say(near); g.say(near); R.summon('gran', d, 'here'); assert.equal(g.last('giant').k, 'gran'); o.say({ t: 'tug', w: 1 }); assert.equal(R.giant.hands.size, 0, 'not before it is here'); wait(8.25)
  const full = R.giant.hp; o.say({ t: 'tug', w: 99 }); assert.ok(full - R.giant.hp <= 1.8, 'no superhuman pulls'); const h1 = R.giant.hp; o.say({ t: 'tug', w: 1 }); assert.equal(R.giant.hp, h1, 'not twice at once'); g.say({ t: 'tug', w: 1 }); assert.equal(R.giant.hands.size, 2); assert.ok(R.giant.max > full, 'more people, more fish')
  for (let i = 0; i < 400 && R.giant; i++) { wait(0.5); o.say({ t: 'tug', w: 1 }); g.say({ t: 'tug', w: 1 }) } assert.deepEqual(g.last('giant').won.map((q) => q.n).sort(), ['Gia', 'Owen']); R.summon('moss', d, 'here'); wait(240); assert.equal(R.giant, null, 'it swims off by itself')
  R.event = null; R.eventN = 1e9; o.say({ t: 'trip', x: 'join' }); g.say({ t: 'trip', x: 'join' }); assert.equal(o.last('trip').crew.length, 2); assert.equal(o.last('trip').need, 3); const S = TRIPS[R.trip.r].stops, go = (i) => { const [a, b] = S[i].map((v) => v * Math.PI / 180), q = { t: 'p', d: [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)], f: [1, 0, 0], h: 0 }; o.say(q); g.say(q) }
  o.say({ t: 'caught', f: 'herring', cm: 25 }); assert.equal(R.trip.got, 0, 'only at the stop'); for (const i of [0, 1]) { go(i); for (let j = 0; j < 2; j++) { wait(6); o.say({ t: 'caught', f: 'herring', cm: 25 }); g.say({ t: 'caught', f: 'herring', cm: 25 }) } } assert.equal(R.trip.at, 2); assert.ok(R.giant?.trip); go(2); for (let i = 0; i < 400 && R.giant; i++) { wait(0.5); o.say({ t: 'tug', w: 1 }); g.say({ t: 'tug', w: 1 }) } assert.equal(g.last('trip').done, 1); assert.equal(R.trip, null)
  o.say({ t: 'trip', x: 'join' }); R.close(o.q); wait(10); const o2 = make('Owen'); assert.equal(o2.last('welcome').trip.crew.length, 1, 'back in time keeps your place'); R.close(o2.q); wait(60); assert.equal(R.trip, null, 'an empty expedition ends') }
// the race for a legend, the chapters of the story, and what is different when you play alone
{ let k = 1e6; const R = new Room({ now: () => k, turn: null }), make = (n) => { const got = [], q = R.open((x) => got.push(JSON.parse(x))); R.recv(q, { t: 'hello', name: n, key: n + 'key' }); return { q, got, say: (m) => R.recv(q, m), last: (t) => got.findLast((m) => m.t === t) } }, wait = (s) => { for (let i = 0; i < s * 4; i++) { k += 250; R.tick() } }
  const a = make('Ada'), b = make('Bo'), where = (q, d) => q.say({ t: 'p', d, f: [1, 0, 0], h: 1 }); R.festN = R.giantN = R.eventN = 1e9; R.start('race', 'harbor'); const E = a.last('event'), f = FISH.find((x) => x.id === E.f); assert.equal(f.rare, 4); assert.ok(E.where && E.end > E.start)
  where(a, E.d); where(b, [-E.d[0], -E.d[1], -E.d[2]]); wait(6); a.say({ t: 'caught', f: f.id, cm: f.cm[0] }); assert.ok(R.event, 'not before the start'); wait(26); b.say({ t: 'caught', f: f.id, cm: f.cm[0] }); assert.ok(R.event, 'too far away'); a.say({ t: 'caught', f: f.id, cm: f.cm[0] }); assert.equal(b.last('race').n, 'Ada'); assert.equal(R.event, null); assert.equal(b.last('news').f, f.id, 'everybody hears of a legend')
  a.say({ t: 'story', c: 3 }); a.say({ t: 'story', c: 4 }); assert.deepEqual([b.last('story').n, b.last('story').c], ['Ada', 3], 'not twice in a row'); a.say({ t: 'story', c: 99 }); a.say({ t: 'story' }); assert.equal(b.got.filter((m) => m.t === 'story').length, 1)
  R.start('race', 'harbor'); wait(EVENTS.race.len + 40); assert.equal(b.last('event').e, null, 'it gets away')
  // contests: with other people nobody but people takes part. Alone, the regulars turn up
  R.festN = null; for (let i = 0; i < 2000 && !R.fest; i++) wait(1); assert.equal(R.fest.bots.length, 0); assert.deepEqual(b.last('fest').who, [])
  const S = new Room({ now: () => k, trust: true }), one = S.open(() => {}); S.recv(one, { t: 'hello', name: 'Una', key: 'una' }); S.recv(one, { t: 'p', d: E.d, f: [1, 0, 0], h: 1 }); let races = 0; for (let i = 0; i < 9000; i++) { k += 1000; S.tick(); if (S.event?.e === 'race') races++; if (S.fest) assert.equal(S.fest.bots.length, 4) } assert.equal(races, 0, 'no race when you play alone')
  S.recv(one, { t: 'trip', x: 'join' }); assert.equal(S.share(), 1) }
console.log('room rules ok')

// the owner's panel: needs the password, and can tick off and delete what players send
{
  const { adminCall } = await import('../server/admin.js')
  let saved = null
  const room = new Room({ store: { load: () => ({ reports: [{ at: '2026-01-01T00:00:00.000Z', kind: 'bug', from: 'Old', text: 'from before' }] }), save: (d) => { saved = d } } })
  const c = room.open(() => {}); room.recv(c, { t: 'hello', name: 'Ann', key: 'ann' }); room.recv(c, { t: 'report', k: 'idea', x: 'more <b>boats</b>', about: 'Pelican Quay' })
  const key = 'a-test-only-password', call = (method, auth, body, who = 'x', k = key) => adminCall(room, { method, auth, body, who }, k)
  const ok = (v, what) => { if (!v) throw new Error('admin: ' + what) }
  ok((await call('GET', ''))[0] === 401, 'no password gets nothing')
  ok((await call('GET', 'Bearer wrong'))[0] === 401, 'wrong password gets nothing')
  ok((await call('GET', `Bearer ${key}`, '', 'x', ''))[0] === 503, 'closed without a password set')
  const [s, d] = await call('GET', `Bearer ${key}`)
  ok(s === 200 && d.reports.length === 2 && d.reports[0].from === 'Ann' && !d.reports[0].text.includes('<') && d.reports[1].id, 'lists newest first, old ones get an id')
  ok((await call('POST', `Bearer ${key}`, JSON.stringify({ id: d.reports[0].id, do: 'done' })))[1].reports[0].done === true && saved.reports.some((r) => r.done), 'marks done and saves')
  ok((await call('POST', `Bearer ${key}`, JSON.stringify({ id: d.reports[1].id, do: 'delete' })))[1].reports.length === 1 && saved.reports.length === 1, 'deletes and saves')
  ok((await call('POST', `Bearer ${key}`, '{"id":"nope","do":"delete"}'))[0] === 404 && (await call('POST', `Bearer ${key}`, 'junk'))[0] === 400, 'bad requests')
  for (let i = 0; i < 8; i++) await call('GET', 'Bearer guess', '', 'y')
  ok((await call('GET', `Bearer ${key}`, '', 'y'))[0] === 429, 'slows down guessing')
  console.log('admin panel ok')
}

// Small jobs from the neighbours: three new ones every real day, worked out from the date, so everybody has the same three.
import { FISH, PEOPLE, REGIONS } from './data.js'
import { rng } from './geo.js'
import { save } from './core.js'

const name = (id) => REGIONS.find((r) => r.id === id).name, NEAR = ['harbor', 'lake', 'frost', 'tropic'] // places you can walk to
export const today = (t = new Date()) => Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / 864e5) // days counted by the player's own clock
const SAY = {
  marlow: { ask: 'Business is business, and today business needs this.', done: ['That will do nicely. Here, before I change my mind.'] },
  ines: { ask: 'Oh good, you are here. Could you help me out today?', done: ['Perfect. You are getting quick at this.'] },
  bram: { ask: 'Shh. I have a small favour to ask. Quietly.', done: ['Wonderful. The trees and I are both impressed.'] },
  yuki: { ask: 'I wrote down a favour so I would not forget how to ask. Ahem.', done: ['Thank you! I had a speech, but it froze.'] },
  tavi: { ask: 'I had another idea. This one is mostly safe.', done: ['Ha! I knew it would work. I did not know, actually.'] },
  opal: { ask: 'The frogs voted. This is what we need today.', done: ['The frogs say thank you. I am translating loosely.'] },
  nell: { ask: 'I am one shelf short, and one favour short. Mostly the favour.', done: ['Lovely. I will name a chair after you.'] },
  basil: { ask: 'Tonight is a full house, so I need a hand.', done: ['Perfect. The first bowl is yours.'] },
  juniper: { ask: 'The carrots are fine. It is everything else I need help with.', done: ['Thank you. The carrots thank you, too.'] },
  pip: { ask: 'A boat came in with a note for you. It says: help. So, can you?', done: ['Brilliant. I will put your name up on the board, in the good chalk.'] },
  cole: { ask: 'Hammer broke, so I am asking for favours instead.', done: ['Solid work. I would let you hold my good hammer.'] },
}
// each kind: r is a chance maker, gives { title, task, need, pay, at, fits(event) }. Events: { t: 'fish', f, cm, part, night } and { t: 'chest' }
const KINDS = [
  (r) => { const at = NEAR[Math.floor(r() * 4)], need = 3 + Math.floor(r() * 3); return { title: `Fish from ${name(at)}`, task: `Catch ${need} fish at ${name(at)}`, need, pay: 12 + need * 9, at, fits: (e) => e.t === 'fish' && e.f.at === at } },
  (r) => { const l = FISH.filter((f) => NEAR.includes(f.at) && !f.season && f.rare < 2 && ['any', 'day', 'night'].includes(f.when)), f = l[Math.floor(r() * l.length)]; return { title: `One ${f.name}`, task: `Catch a ${f.name} at ${name(f.at)}${f.when === 'any' ? '' : f.when === 'day' ? ', by day' : ', by night'}`, need: 1, pay: 24 + Math.round(f.price * 1.2), at: f.at, fits: (e) => e.t === 'fish' && e.f.id === f.id } },
  (r) => { const k = Math.floor(r() * 3), cm = [45, 60, 75][k]; return { title: 'A big one', task: `Catch a fish longer than ${cm} cm`, need: 1, pay: 32 + k * 14, at: 'lake', fits: (e) => e.t === 'fish' && e.cm > cm } },
  () => ({ title: 'Something special', task: 'Catch a rare fish, or better', need: 1, pay: 60, fits: (e) => e.t === 'fish' && e.f.rare >= 2 }),
  (r) => { const part = r() < 0.5 ? 'dawn' : 'dusk'; return { title: part === 'dawn' ? 'The early shift' : 'The late shift', task: `Catch a fish while it is ${part}`, need: 1, pay: 35, fits: (e) => e.t === 'fish' && e.part === part } },
  () => ({ title: 'Not one lost', task: 'Land 3 fish in a row without losing one', need: 3, pay: 40, fits: (e) => (e.t === 'fish' ? true : e.t === 'lost' ? 'zero' : false) }),
  () => ({ title: 'Lost property', task: 'Open a sunken chest', need: 1, chest: true, pay: 45, fits: (e) => e.t === 'chest' }),
]
// once the story is over everybody asks for more, and pays for it
const harder = (j) => (!save.story || save.story.c < 8 ? j : j.need > 1 ? { ...j, need: j.need + 3, pay: Math.round(j.pay * 2), task: j.task.replace(/\d+/, j.need + 3) } : { ...j, pay: Math.round(j.pay * 1.6) })
let made = null
export function jobs(day = today()) {
  const hard = save.story?.c >= 8; if (made?.day === day && made.hard === hard) return made.list; const r = rng(day * 7919), mix = (l) => l.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), who = mix([...PEOPLE]), kinds = mix([...KINDS])
  return (made = { day, hard, list: [0, 1, 2].map((i) => ({ ...harder(kinds[i](r)), who: who[i].id, name: who[i].name, ...SAY[who[i].id], i })) }).list
}
// the player's own progress; a new day starts a clean page
export function page(day = today()) { let d = save.daily; if (!d || d.day !== day) { d = save.daily = { day, n: [0, 0, 0], paid: [0, 0, 0] } } if (save.streak.last < day - 1) save.streak.n = 0; return d }
export const isReady = (j) => page().n[j.i] >= j.need && !page().paid[j.i]
export function count(e) { // returns the jobs this finished
  const d = page(), out = []; for (const j of jobs()) if (!d.paid[j.i] && d.n[j.i] < j.need) { const v = j.fits(e); if (v === 'zero') d.n[j.i] = 0; if (v !== true) continue; d.n[j.i]++; if (d.n[j.i] >= j.need) out.push(j) } return out
}
// hand one in: coins, and the first of the day keeps your run of days going
export function pay(j) {
  const d = page(), s = save.streak, first = s.last !== d.day; d.paid[j.i] = 1; let bonus = 0
  if (first) { s.n = s.last === d.day - 1 ? s.n + 1 : 1; s.last = d.day; s.best = Math.max(s.best || 0, s.n); bonus = Math.min(70, (s.n - 1) * 10) + (s.n % 7 === 0 ? 100 : 0) }
  save.coins += j.pay + bonus; return { coins: j.pay, bonus, run: s.n, first }
}
export const nextBonus = () => { const n = save.streak.n + 1; return Math.min(70, (n - 1) * 10) + (n % 7 === 0 ? 100 : 0) }

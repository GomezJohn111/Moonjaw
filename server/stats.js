// Counts what happens on the server, hour by hour, for the charts in the owner's panel. No names and nothing anybody said.
const KEEP = 24 * 30 // hours: thirty days
// one row an hour: [hour since 1970, most players at once, joins, minutes played by everyone together, catches, chat messages, messages in, kilobytes sent, reports, errors, knockouts, seconds the server was awake]
export const COLS = ['h', 'peak', 'joins', 'mins', 'fish', 'chat', 'in', 'out', 'reports', 'errors', 'kos', 'awake']
const at = Object.fromEntries(COLS.map((c, i) => [c, i]))
export class Stats {
  constructor(old, now) { this.now = now; this.since = old?.since || now(); this.hours = Array.isArray(old?.hours) ? old.hours : []; this.errs = Array.isArray(old?.errs) ? old.errs : []; this.up = now(); this.tick = now(); this.changed = false }
  row() { const h = Math.floor(this.now() / 36e5); let r = this.hours.at(-1); if (r?.[0] !== h) { r = COLS.map((_, i) => (i ? 0 : h)); this.hours.push(r); if (this.hours.length > KEEP) this.hours.shift() } return r }
  add(k, n = 1) { this.row()[at[k]] += n; this.changed = true }
  // call often: adds up time played
  beat(players) { const t = this.now(), s = Math.min(10, (t - this.tick) / 1000); this.tick = t; if (!players) return; const r = this.row(); r[at.peak] = Math.max(r[at.peak], players); r[at.mins] += players * s / 60; r[at.awake] += s; this.changed = true }
  oops(text, where) { this.add('errors'); const e = this.errs.find((q) => q.x === text); if (e) { e.n++; e.at = this.now() } else { this.errs.push({ x: text, where, n: 1, at: this.now() }); if (this.errs.length > 40) this.errs.shift() } }
  save() { return { since: this.since, errs: this.errs, hours: this.hours.map((r) => r.map((v) => Math.round(v * 10) / 10)) } }
}

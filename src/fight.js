// What a hooked fish does and how the line takes it. Pure rules with nothing drawn, so test/odds.mjs can play thousands of them.
import { wayOf } from './data.js'

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k
export const PULL = [0.15, 0.37, 0.56, 0.75, 0.92, 0.98] // how hard each rarity fights
export const JUMP = 0.95, PERFECT = 0.3 // seconds a jump lasts; how soon you must let go for a perfect one
// gear: { line, rod, power }. way: how this kind fights (data.js)
export const startFight = (f, o = {}) => ({ f, way: o.way || wayOf(f.id), p: clamp(PULL[f.rare] + (o.size || 0) * 0.1), dist: o.perfect ? 0.84 : 1, tension: 0.4, run: false, next: 1.3 + Math.random(), since: 0, slack: 0, time: 0, hot: !!o.hot, leap: 0, leaps: 0, lat: 0, dir: Math.random() < 0.5 ? 1 : -1, weed: Math.random() < 0.5 ? 1 : -1, wrap: 0, stuck: 0, tired: 0, bonus: 1, perf: 0, ...o })
// hand: { hold, steer: -1..1, taps }. Returns what happened, for the sounds and splashes
export function fightStep(F, dt, hand, gear) {
  const out = [], p = F.p, { hold } = hand, tough = (1 - gear.line * 0.14) / (1 + gear.power * 0.035), quick = (1 + gear.rod * 0.12) * (1 + gear.power * 0.03), tire = Math.max(0.4, 1 - F.time / 45) // long fights wear the fish out
  F.time += dt; F.tired = Math.max(0, F.tired - dt); if (!F.stuck && !(F.tired && !F.run)) F.next -= dt
  if (!F.last && p > 0.5 && F.dist < 0.24 && !F.run && !F.stuck && !F.wrap && !F.haul) { F.last = true; F.next = 0; F.tired = 0; F.rush = 1 } // strong ones give it everything once more when they see the shore
  if (F.next <= 0) {
    F.run = !F.run; F.since = 0; F.next = F.run ? (0.7 + p * 1.1 + Math.random() * 0.5) * tire : (1.3 + (1 - p) * 1.5 + Math.random()) * (F.hot ? 0.72 : 1)
    if (F.rush === 1 && F.run) { F.rush = 2; F.next = 1 + p * 1.1; F.dir = -F.dir; out.push('run', 'last') } else if (F.run) {
      F.rush = 0; out.push('run'); if (Math.random() < 0.6) F.dir = -F.dir; const leaper = F.way === 'leap'
      if (F.way === 'dive' && F.time > 2 && Math.random() < 0.62) { F.stuck = 4; F.held = 0; F.run = false; F.next = 1.2; out.push('dive') }
      else if (Math.random() < (leaper ? 0.85 : F.way === 'run' ? 0.3 + p * 0.25 : 0.12) + (F.hot ? 0.1 : 0)) { F.leaps = leaper ? 1 + Math.floor(Math.random() * (1.4 + p * 2)) : 0; jump(F, hold, out) }
    }
  }
  F.since += dt; const surge = F.run ? Math.min(1, F.since / 0.7) ** 1.5 : 0 // the pull builds up, so you have a moment to let go
  // jumps: let go at once and it wears itself out
  if (F.leap > 0) {
    const t = JUMP - F.leap; F.leap -= dt; if (!hold && F.was && t < PERFECT) { F.was = false; F.good = true; F.dist -= 0.13; F.tired = 2.4; F.bonus = Math.min(1.6, F.bonus + 0.1); F.perf++; out.push('perfect') } else if (!hold) F.was = false
    if (hold && F.leap < 0.4 && !F.hit) { F.hit = true; F.tension += 0.1; out.push('miss') }
    if (F.leap <= 0) { if (!F.hit && !F.good) { F.dist -= 0.08; out.push('nice') } out.push('land'); if (F.leaps > 0) { F.leaps--; F.gap = 0.34 } else if (F.good) { F.run = false; F.since = 0; F.next = 1.6 } }
  } else if (F.gap > 0 && (F.gap -= dt) <= 0) jump(F, hold, out)
  // sideways: it drags the line towards the weeds on one side and the rocks on the other
  const push = clamp(p - 0.1) * (F.way === 'wrap' ? 1.35 : 0.95) * (F.stuck ? 0 : F.run ? 1.1 : F.tired ? 0.1 : 0.34); F.lat = clamp(F.lat + (F.dir * push + hand.steer * 1.25 - F.lat * 0.12) * dt, -1, 1); const edge = Math.abs(F.lat) > 0.86, inWeed = edge && F.lat * F.weed > 0; F.edge = edge ? (inWeed ? 'weed' : 'rock') : ''
  if (!F.wrap && inWeed && F.way === 'wrap') { F.wrap = 1; out.push('wrap') }
  if (F.wrap) { if (hold) F.wrap = Math.min(1, F.wrap + dt * 0.2); else if (hand.steer * F.weed < -0.3) F.wrap -= dt * 1.5; else F.wrap -= dt * 0.16; if (F.wrap <= 0) { F.wrap = 0; F.lat = F.weed * 0.45; out.push('free') } }
  if (F.stuck) { F.held += dt; F.stuck -= hand.taps; if (hand.taps) out.push('tug'); if (F.stuck <= 0 || F.held > 6) { F.dist -= F.held < 2.6 ? 0.1 : 0.03; F.stuck = 0; F.tired = F.held < 2.6 ? 1.6 : 0.6; F.run = false; F.next = 1.2; out.push('loose') } }
  const held = F.wrap || F.stuck, rub = F.edge && !held ? (F.edge === 'rock' ? 0.34 : 0.22) * clamp(p * 1.6) : 0
  if (hold) { F.tension += ((held ? (F.stuck ? 0.13 : 0.4) : lerp(0.17 + p * 0.13, (0.62 + p * 0.75) * (F.leap > 0 ? 0.8 : 1), surge)) + rub * 0.7) * tough * (F.hot ? 1.12 : 1) * dt; if (!held) F.dist -= (F.run ? 0.03 : (0.25 - p * 0.13) * (F.tired ? 1.35 : 1)) * quick * (F.hot ? 0.8 : 1) * dt }
  else { F.tension -= (F.run ? 0.16 : F.stuck ? 0.24 : 0.5) * dt; F.dist += held ? 0 : (F.run ? (0.05 + p * 0.05 + (F.rush ? 0.05 : 0)) * tire : 0.012) * dt }
  F.tension = clamp(F.tension); F.dist = Math.min(1.15, F.dist); F.slack = F.tension < 0.03 && !held && !F.run ? F.slack + dt : 0
  if (F.tension >= 1) F.end = 'snap'; else if (F.slack > 1.7) F.end = 'slack'; else if (F.dist <= 0) F.end = 'land'; return out
}
function jump(F, hold, out) { F.leap = JUMP; F.hit = F.good = false; F.was = hold; F.run = true; F.since = Math.min(F.since, 0.1); F.next = Math.max(F.next, 1.15); out.push('leap') }
// what to do now, in a few words
export function advice(F, hold, touch) {
  if (F.haul) return hold ? 'Something heavy. Keep reeling' : touch ? 'Hold Reel' : 'Hold to reel'
  if (F.leap > 0) return F.good ? 'Perfect!' : hold ? 'It jumps! Let go!' : 'It jumps! Nicely held'
  if (F.stuck) return `Stuck to the bottom! ${touch ? 'Tap Reel' : 'Tap'} quickly`
  if (F.wrap) return hold ? 'Caught in the weeds! Let go' : `Caught in the weeds! Steer ${F.weed > 0 ? 'left' : 'right'}`
  if (F.edge) return `${F.edge === 'weed' ? 'Weeds' : 'Rocks'}! Steer ${F.lat > 0 ? 'left' : 'right'}`
  if (F.run && F.rush) return hold ? 'Its last big run! Let go!' : 'Its last big run. Wait for it'
  if (F.run) return hold ? 'It is running, let go!' : 'It is running, wait'
  return F.slack > 0.35 ? 'Line is slack, reel!' : F.tired ? 'It is tired, reel!' : touch ? 'Hold Reel' : 'Hold to reel'
}

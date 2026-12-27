// node test/odds.mjs : how often a person lands each rarity with the reel meter, given how late they react. It plays the real rules in src/fight.js
import { RARITY } from '../src/data.js'
import { fightStep, startFight } from '../src/fight.js'
const dt = 1 / 30
const land = (rare, rod, line, slip, way = 'run', hot = false) => { let ok = 0, secs = 0; const N = 400
  for (let n = 0; n < N; n++) { const F = startFight({ id: 'x', rare }, { way, hot, size: Math.random() - 0.5 }), slow = slip * (0.6 + Math.random() * 0.8), aim = 0.6 + Math.random() * 0.16; let seen = '', since = 0, steer = 0, tapT = 0
    while (F.time < 150 && !F.end) { const now = F.stuck ? 'stuck' : F.wrap ? 'wrap' : F.run ? 'run' : 'rest'; if (now !== seen) { seen = now; since = 0 } since += dt; const knows = since > slow
      if (knows || seen === 'rest') steer = Math.abs(F.lat) > 0.45 ? -Math.sign(F.lat) : Math.abs(F.lat) < 0.15 ? 0 : steer
      const hold = seen === 'rest' ? since > slow * 0.7 && F.tension < aim : !knows, tap = seen === 'stuck' && knows && (tapT += dt) > 0.24; if (tap) tapT = 0
      fightStep(F, dt, { hold, steer, taps: tap ? 1 : 0 }, { rod, line, power: 0 }) }
    if (F.end === 'land') { ok++; secs += F.time } }
  return `${String(Math.round(ok / N * 100)).padStart(3)}% ${(secs / Math.max(1, ok)).toFixed(0).padStart(2)}s` }
const S = [0.25, 0.4, 0.55], both = (r, w, h) => `${S.map((s) => land(r, 0, 0, s, w, h)).join('  ')} | ${S.map((s) => land(r, 3, 3, s, w, h)).join('  ')}`
console.log('reacts after'.padEnd(20), '| starter gear 0.25s, 0.4s, 0.55s | best gear 0.25s, 0.4s, 0.55s')
RARITY.forEach((q, i) => { for (const w of i ? ['run', 'wrap', 'dive', 'leap'] : ['run']) console.log(`${q.name}, ${w}`.padEnd(20), '|', both(i, w)) })
for (const i of [2, 3, 5]) console.log(`Lava, ${RARITY[i].name}`.padEnd(20), '|', both(i, 'run', true))

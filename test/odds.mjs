// node test/odds.mjs : how often a person lands each rarity with the reel meter, given how late they let go when the fish runs
import { RARITY } from '../src/data.js'
const PULL = [0.14, 0.34, 0.52, 0.7, 0.86, 0.92], dt = 1 / 30, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const land = (r, rod, line, slip, hot = false) => { let ok = 0, secs = 0; const N = 1500
  for (let n = 0; n < N; n++) { const p = PULL[r] + (Math.random() - 0.5) * 0.1, tough = 1 - line * 0.14, quick = 1 + rod * 0.12; let T = 0.4, D = 1, run = false, next = 1.3 + Math.random(), time = 0, late = 0, wait = slip * (0.6 + Math.random() * 0.8), aim = 0.6 + Math.random() * 0.16
    while (time < 150) { time += dt; const tire = Math.max(0.4, 1 - time / 45); next -= dt; if (next <= 0) { run = !run; late = 0; wait = slip * (0.6 + Math.random() * 0.8); next = run ? (0.7 + p * 1.1 + Math.random() * 0.5) * tire : (1.3 + (1 - p) * 1.5 + Math.random()) * (hot ? 0.72 : 1) }
      late += dt; const hold = run ? late < wait : late > wait * 0.7 && T < aim; if (hold) { T += (run ? (0.17 + p * 0.13) + (0.45 + p * 0.62) * Math.min(1, late / 0.7) ** 1.5 : 0.17 + p * 0.13) * tough * (hot ? 1.12 : 1) * dt; D -= (run ? 0.03 : 0.25 - p * 0.13) * quick * (hot ? 0.8 : 1) * dt } else { T -= (run ? 0.16 : 0.5) * dt; D += (run ? (0.05 + p * 0.05) * tire : 0.012) * dt } T = clamp(T); D = Math.min(1.15, D); if (T >= 1) break; if (D <= 0) { ok++; secs += time; break } } }
  return `${String(Math.round(ok / N * 100)).padStart(3)}% ${(secs / Math.max(1, ok)).toFixed(0).padStart(2)}s` }
console.log('lets go after'.padEnd(12), '| starter gear 0.25s, 0.4s, 0.55s | best gear 0.25s, 0.4s, 0.55s')
RARITY.forEach((q, i) => console.log(q.name.padEnd(12), '|', [0.25, 0.4, 0.55].map((s) => land(i, 0, 0, s)).join('  '), '|', [0.25, 0.4, 0.55].map((s) => land(i, 3, 3, s)).join('  ')))
for (const i of [2, 3, 5]) console.log(`Lava, ${RARITY[i].name}`.padEnd(14), '|', [0.25, 0.4, 0.55].map((s) => land(i, 0, 0, s, true)).join('  '), '|', [0.25, 0.4, 0.55].map((s) => land(i, 3, 3, s, true)).join('  '))

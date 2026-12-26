// How your body moves: weight on land, in the air, on the water and under it.
import { R, V, angle, clamp, lerp } from './geo.js'
import { P, flat, me, save, step } from './core.js'
import { blocked, ground, height } from './world.js'
import { floor, inRoom } from './rooms.js'
import { bubbles, ring, splash } from './splash.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'

const DEEP = -1.02, FLOAT = -1.12, UNDER = FLOAT - 0.72 // where you start to swim, where you float, where your head goes under
const WAYS = [0, 0.6, -0.6, 1.15, -1.15, 1.5, -1.5], wish = V(), dv = V(), ax = V(), was = V()
let weak = 0, rest = 0, tell = 0, dry = 0, edge = 0, blow = 0, kick = 0
export const reset = () => { P.swim = P.under = P.air = false; P.vy = 0; P.vel.set(0, 0, 0); weak = 0; P.lean = P.push = 0; P.breath = 100 }
function turnTo(to, k, dt) { // swing round to face `to`, always the short way, and lean into it
  if (to.lengthSq() < 1e-6) return 0; ax.copy(to).addScaledVector(P.dir, -to.dot(P.dir)).normalize(); const a = Math.atan2(dv.crossVectors(P.face, ax).dot(P.dir), P.face.dot(ax)), t = a * (1 - Math.exp(-k * dt)); P.face.applyAxisAngle(P.dir, t); return t / Math.max(dt, 1e-3)
}
export function ledge() { // a dock or bank close enough to climb on to from the water
  if (!P.swim || P.under) return null; for (const m of [0.7, 1.1, 1.5]) for (const a of [0, 0.7, -0.7]) { const d = step(P.dir, P.face.clone().applyAxisAngle(P.dir, a), m), g = ground(d); if (g.h > -0.3 && g.h < 1.5 && !blocked(d, P.dir, 0.1)) return { d, h: g.h, m } } return null
}
// I: x, y stick; run; jump (just pressed) and up (held); down; camF, right; lock: camera follows; free: may move at all; drown(): too tired. sinking: the game moves you
export function move(dt, I) {
  const { x, y, camF, right, room } = I, il = Math.hypot(x, y), t = I.t; was.copy(P.vel)
  if (I.sinking) return
  if (P.swim) return swim(dt, I, il)
  const g0 = P.h, wade = !P.air && !room && P.h < -0.06, deep = P.h < -0.45, run = I.run && !deep
  // speed builds up and dies down; hills slow you, water slows you more
  let top = (run ? 7.8 : 4.9) * (deep ? 0.45 : wade ? 0.65 : 1) * (room ? 0.62 : 1); wish.set(0, 0, 0).addScaledVector(camF, y).addScaledVector(right, x)
  if (!room && !P.air && il > 0.05) { const a = ground(step(P.dir, wish.clone().normalize(), 0.7)), rise = a.wood ? 0 : (a.h - P.h) / 0.7; top *= clamp(1 - rise * 0.55, 0.5, 1.12) }
  P.top = P.top < top ? Math.min(top, Math.max(P.top, 3.4) + dt * 6.5) : lerp(P.top, top, 1 - Math.exp(-9 * dt)); wish.multiplyScalar(P.top)
  P.vel.addScaledVector(P.dir, -P.vel.dot(P.dir)); dv.copy(wish).sub(P.vel); const back = P.vel.dot(wish) < -0.5, rate = P.air ? (il > 0.05 ? 9 : 0.8) : il > 0.05 ? (back ? 40 : 24) : 27, l = dv.length(); P.vel.addScaledVector(dv, l > 1e-5 ? Math.min(1, rate * dt / l) : 0); P.speed = P.vel.length()
  let spin = 0; if (il > 0.05) spin = turnTo(P.speed > 0.6 && !back ? P.vel : wish, P.air ? 7 : lerp(14, 9.5, clamp(P.speed / 7)), dt); flat(P.face, P.dir)
  P.lean = lerp(P.lean, clamp(-spin * P.speed * 0.0075, -0.2, 0.2), 1 - Math.exp(-9 * dt)); P.push = lerp(P.push, clamp(dv.copy(P.vel).sub(was).dot(P.face) / Math.max(dt, 1e-3) * 0.007, -0.16, 0.14), 1 - Math.exp(-10 * dt))
  if (P.speed > 0.05) {
    const v = P.vel.clone().multiplyScalar(dt), len = v.length()
    for (const w of WAYS) { // slide along whatever is in the way
      const nd = P.dir.clone().multiplyScalar(R + P.h).addScaledVector(v.clone().applyAxisAngle(P.dir, w), Math.max(0.4, Math.cos(w))).normalize()
      if (room) { P.dir.copy(inRoom(room, nd)); break }
      const g = ground(nd); if (g.h - P.h > Math.max(0.3, len * 1.5) || blocked(nd, P.dir)) continue; P.dir.copy(nd); break
    }
  }
  const g = room ? { h: floor(room, P.dir), wood: true } : ground(P.dir); edge = P.air ? edge + dt : 0
  // a short press is a hop, a long one a proper jump; you may still jump a moment after stepping off an edge
  if (I.jump() && (!P.air || (edge < 0.11 && !P.leapt))) { I.used(); P.vy = deep ? 3.8 : 5.7; P.air = P.leapt = true; P.sure = false; sfx.jump(); if (Math.random() < 0.5) sfx.hup(save.look.gender); if (wade) splash(P.dir, 8, 0.7) }
  if (P.air) {
    P.vy -= (P.vy < 0 ? 21 : I.up || P.sure ? 13.5 : 27) * dt; P.h += P.vy * dt
    if (!room && P.vy < 0 && g.h < DEEP && P.h < FLOAT + 0.3) { const hit = -P.vy; P.swim = true; P.air = P.leapt = false; P.vy = -hit * 0.55; splash(P.dir, 26, clamp(hit / 5, 0.8, 1.7)); sfx.splash(); return }
    if (P.h <= g.h && P.vy < 0) { const drop = -P.vy; if (me.a) me.a.fall = drop; P.h = g.h; P.air = P.leapt = P.sure = false; P.vy = 0; if (drop > 7) P.vel.multiplyScalar(0.55); if (g.h < -0.06) { splash(P.dir, 16, clamp(drop / 5, 0.6, 1.5)); sfx.splash() } else { sfx.step(g.wood); if (drop > 7) sfx.thud() } }
  } else if (P.h - g.h > 0.45) { P.air = true; P.leapt = false; P.vy = 0 } else P.h = lerp(P.h, g.h, 1 - Math.exp(-18 * dt))
  if (!room && !P.air && P.h < DEEP && g.h < DEEP) { P.swim = true; P.vy = 0; splash(P.dir, 5, 0.6); sfx.stroke(); if (!save.swam) { save.swam = true; ui.toast(I.touch ? 'You are swimming. Hold Dive to go under' : 'You are swimming. Hold Q to dive, Space to come up', 5200) } return }
  if (!P.air) { P.stepD += P.speed * dt; if (P.stepD > lerp(1.15, 1.75, clamp((P.speed - 4) / 4))) { P.stepD = 0; sfx.step(g.wood, wade); if (wade) splash(P.dir, deep ? 1 : 4, 0.45) } if (g.h > 0.08 && (dry -= dt) < 0) { dry = 0.5; if (!room) P.shore = P.dir.clone() } }
  rest += dt; if (rest > 0.4) P.sta = Math.min(100, P.sta + 24 * dt); weak = 0; P.breath = Math.min(100, P.breath + 60 * dt); P.under = false; void g0; void t
}
function swim(dt, I, il) {
  const { x, y, camF, right } = I, tired = P.sta <= 0, run = I.run && !tired && P.sta > 4; rest = 0
  const top = tired ? 1.3 : P.under ? (run ? 4 : 3.1) : run ? 4.6 : 3; wish.set(0, 0, 0).addScaledVector(camF, y).addScaledVector(right, x).multiplyScalar(top); P.vel.addScaledVector(P.dir, -P.vel.dot(P.dir)).lerp(wish, 1 - Math.exp(-(il > 0.05 ? 2.6 : 1.7) * dt)); P.speed = P.vel.length()
  const spin = il > 0.05 ? turnTo(wish, 5, dt) : 0; flat(P.face, P.dir); P.lean = lerp(P.lean, clamp(-spin * 0.12, -0.35, 0.35), 1 - Math.exp(-5 * dt)); P.push = 0
  if (P.speed > 0.03) { const v = P.vel.clone().multiplyScalar(dt); for (const w of WAYS) { const nd = P.dir.clone().multiplyScalar(R).addScaledVector(v.clone().applyAxisAngle(P.dir, w), Math.max(0.4, Math.cos(w))).normalize(), g = ground(nd); if (g.h - P.h > (g.wood ? 0.3 : 0.62) || blocked(nd, P.dir, 0.35)) continue; P.dir.copy(nd); break } }
  // up and down: you hang almost still in the water, drifting slowly upwards
  const bed = height(P.dir), low = bed + 0.22, out = P.breath <= 0, want = I.down && !out && !tired ? -2.7 : out ? 3.8 : I.up ? 3 : P.h < FLOAT - 0.1 ? (P.under ? 0.16 : 1.1) : 0
  P.vy = lerp(P.vy, want, 1 - Math.exp(-3.6 * dt)); P.h += P.vy * dt; if (P.h > FLOAT) { P.h = lerp(P.h, FLOAT, 1 - Math.exp(-9 * dt)); if (P.vy > 0) P.vy = 0 } if (P.h < low && low < FLOAT) { P.h = low; P.vy = Math.max(0, P.vy) }
  const under = P.h < UNDER; if (under !== P.under) { P.under = under; if (under) { splash(P.dir, 10, 0.7); bubbles(P.dir, P.h + 1.2, 14) } else { splash(P.dir, 12, 0.8); sfx.splash(); if (P.breath < 65) sfx.gasp(save.look.gender) } }
  // breath and strength
  const old = P.sta; if (under) { P.breath = Math.max(0, P.breath - dt * 100 / 24); if (P.breath <= 0 && !weak) { weak = 0.001; P.sta = Math.max(0, P.sta - 30); ui.toast('Out of breath!'); sfx.miss() } if ((blow -= dt) < 0) { blow = 0.5 + Math.random() * 1.1; bubbles(P.dir, P.h + 1.3, 3); sfx.bubble() } } else { P.breath = Math.min(100, P.breath + 62 * dt); if (P.sta > 0) weak = 0 }
  P.sta = Math.max(0, P.sta - dt * (il > 0.05 ? (run ? 6.5 : 2.4) : 0.7)); if (old > 25 && P.sta <= 25) { ui.toast('You are getting tired. Head for land or a boat', 3200); sfx.puff(save.look.gender) }
  if (P.sta <= 0) { if (old > 0) ui.toast('Your arms are giving out! Get to land or a boat', 3600); weak += dt; if (weak > 5) { weak = 0; I.drown() } if ((tell -= dt) < 0) { tell = 1.3; sfx.pant() } }
  if ((kick += dt * (0.5 + P.speed)) > 2.7) { kick = 0; if (!under) { ring(P.dir, 0.42); if (P.speed > 1) { splash(step(P.dir, P.face, -0.7), 3, 0.4); sfx.stroke() } } }
  if (I.jump()) { I.used(); const q = ledge(); if (q) { P.swim = P.under = false; P.air = P.leapt = P.sure = true; P.vy = Math.sqrt(27 * (Math.max(0.2, q.h) - P.h + 0.45)); P.vel.copy(q.d).sub(P.dir).multiplyScalar(R).normalize().multiplyScalar(Math.max(2.6, q.m / 0.36)); splash(P.dir, 18, 1); sfx.splash(); sfx.hup(save.look.gender); return } if (!P.under && !I.up) P.vy = 1 }
  if (bed > DEEP + 0.05 && P.h <= bed + 0.4) { P.swim = P.under = false; P.vy = 0; P.h = Math.max(P.h, Math.min(bed, P.h + 0.2)) } void angle
}

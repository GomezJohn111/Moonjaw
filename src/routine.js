// What the neighbours do all day. Each has a few places close to home; the shared clock says which one it is time for, so everybody sees them busy with the same thing.
import { R, V, angle, clamp, lerp, offset } from './geo.js'
import { G, P, at, flat, step } from './core.js'
import { blocked, height, platformAt, region } from './world.js'
import { puff } from './fx.js'
import { sfx } from './audio.js'

// [x, z] beside the middle of their region, what they do there, and what they look at. The first one is where they always stood
const DAY = {
  marlow: [[-3.4, 4.4, 'count', null], [-2.7, 5.6, 'bend', [-2, 6.7]], [-0.4, 7.6, 'look', [1.5, 20]], [-5.6, 4.7, 'bend', [-6.6, 3.2]]],
  ines: [[5.2, 6.6, 'stir', null], [4.6, 8.4, 'bend', [5.7, 9]], [2.6, 10.2, 'look', [1.5, 30]], [3.2, 6.4, 'read', [3.6, 4.9]]],
  bram: [[5.4, 9.8, 'look', null], [5.2, 12.1, 'warm', [4.2, 11.4]], [3.4, 8.8, 'look', [0, 0]], [6.2, 11.4, 'bend', [7, 12]]],
  yuki: [[-9.6, 3.2, 'cold', null], [-8.5, -2.3, 'pat', [-7.4, -3]], [-11.2, 0.4, 'look', [-4.2, 4.2]], [-7.6, 5.2, 'cold', [-9, 9]]],
  tavi: [[6.6, -3.4, 'dance', null], [7.6, 0.6, 'look', [16, 3]], [6.8, 3.2, 'dance', [5.8, 4.6]], [4.8, -4.8, 'bend', [4, -5.6]]],
  opal: [[-3.4, 5.4, 'stir', null], [-5.2, 6.8, 'pick', [-6.2, 7.4]], [-1.6, 6.9, 'pick', [-0.8, 7.8]], [-5.4, 4.2, 'look', [-7, 3]]],
  nell: [[-8.2, 2.6, 'hammer', null], [-8.6, -0.6, 'bend', [-9.6, -0.6]], [-5, 5, 'look', [0, 0]], [-9, 5.2, 'read', [-13, 2.4]]],
  basil: [[8.4, 3, 'stir', null], [8.4, -1.4, 'bend', [9.4, -0.4]], [5.4, 5.4, 'look', [0, 20]], [9, 5.4, 'dance', [13, 2.4]]],
  juniper: [[-7, 12.4, 'pick', null], [-9.8, 13, 'bend', [-9.8, 11]], [-5.4, 9.4, 'look', [0, 20]], [-11.6, 9.6, 'pick', [-10, 9]]],
  pip: [[-1.6, 10.4, 'look', null], [-0.8, 7.4, 'read', [3.6, 4.9]], [-3.6, 11.2, 'look', [1.5, 30]], [-2.6, 8.6, 'dance', [0, 0]]],
  cole: [[21, 12, 'hammer', null], [22.8, 13.6, 'pick', [23.6, 14.2]], [19.4, 13, 'look', [10, 20]], [20.2, 10.4, 'pick', [19.6, 9.6]]],
}
const STAY = 24, SPEED = 1.35, to = V()
export function settle(n) { const l = DAY[n.id], c = region[n.region].dir; n.spots = l.map(([x, z, act, see], i) => { const d = offset(c, x, z); return { d, act, face: see ? flat(offset(c, ...see).sub(d), d) : n.home.clone(), ok: i === 0 || (height(d) > -0.15 || !!platformAt(d)) && !blocked(d, V(0, 0, 0), 0.3) } }).filter((s) => s.ok); n.v = 0; n.ph = 0; n.stuck = 0; n.busy = 0; n.bodyAct = { x: 0, y: 0, z: 0 } }
const floor = (d) => Math.max(height(d), platformAt(d)?.h ?? -99)
export function routine(n, dt, near) { // returns how fast the neighbour is walking
  const own = n.a.own || n.a, t = G.t + n.i * 3, A = n.bodyAct, hold = near < 3.6 || G.who === n && G.mode === 'talk', s = n.spots[Math.floor(G.now / STAY + n.i * 0.37) % n.spots.length], m = angle(n.dir, s.d) * R; own.act = A; let want = 0
  if (near > 68) { n.dir.copy(s.d); n.h = floor(s.d); n.face.copy(s.face); return 0 }
  if (hold) { to.copy(P.dir).sub(n.dir); flat(to, n.dir) } else if (m > 0.35) {
    flat(to.copy(s.d).sub(n.dir), n.dir); want = SPEED; if (n.turn) to.applyAxisAngle(n.dir, n.turn)
    if (n.v > 0.2) { const nd = step(n.dir, n.face, n.v * dt), near2 = angle(nd, P.dir) * R < 0.7; if (!near2 && !blocked(nd, n.dir, 0.3) && floor(nd) > -0.25) { n.dir.copy(nd); n.stuck = Math.max(0, n.stuck - dt * 0.5); if (n.turn && (n.go -= dt) < 0) n.turn = 0 } else { n.stuck += dt; n.v *= 0.5; if (!(n.go > 0) || !n.turn) { n.turn = (n.turn > 0 ? -1 : 1) * (0.9 + Math.random() * 0.8); n.go = 0.9 } else n.go -= dt; if (n.stuck > 5 && near > 12) { n.dir.copy(s.d); n.stuck = 0; n.turn = 0 } } } // walks round things in the way
  } else { to.copy(s.face); n.turn = 0; n.stuck = 0 }
  n.v = lerp(n.v, want, 1 - Math.exp(-6 * dt)); if (!want && n.v < 0.05) n.v = 0; n.face.lerp(to, 1 - Math.exp(-(want ? 6 : 4) * dt)); if (n.face.lengthSq() < 1e-6) n.face.copy(s.face); flat(n.face, n.dir); n.h = lerp(n.h, floor(n.dir), 1 - Math.exp(-14 * dt))
  const act = !hold && !want && n.v < 0.1 ? s.act : '', w = clamp(n.v / SPEED), old = n.ph; n.ph += dt * n.v * 5.2; n.busy = lerp(n.busy, act ? 1 : 0, 1 - Math.exp(-3 * dt)); const k = n.busy
  let x = 0, y = 0, z = 0; const dip = 0.5 - 0.5 * Math.cos(t * 1.15), p = own
  if (act === 'bend' || act === 'pick') { x = 0.12 + 0.46 * Math.min(1, dip * 1.5); y = -0.07 * dip } else if (act === 'warm') { x = 0.1; z = Math.sin(t * 1.4) * 0.05 } else if (act === 'dance') { y = Math.abs(Math.sin(t * 3.1)) * 0.10; z = Math.sin(t * 3.1) * 0.16 } else if (act === 'cold') { const h = Math.sin(t * 0.8) > 0.1 ? 1 : 0; y = Math.abs(Math.sin(t * 7)) * 0.07 * h; z = Math.sin(t * 7) * 0.05 * h } else if (act === 'pat') { x = 0.14 + Math.max(0, Math.sin(t * 4)) * 0.13 } else if (act === 'stir') { x = 0.05 + Math.sin(t * 2.6) * 0.03; z = Math.cos(t * 2.6) * 0.05 } else if (act === 'count') { z = Math.sin(t * 1.7) * 0.045; y = Math.max(0, Math.sin(t * 3.4)) * 0.02 } else if (act === 'read') x = 0.13
  A.x = x * k + w * 0.05; A.y = y * k + (n.a.own ? 0 : Math.abs(Math.cos(n.ph)) * 0.05 * w); A.z = z * k + (n.a.own ? 0 : Math.sin(n.ph) * 0.07 * w)
  if (!n.a.own && n.a.mat) { const u = n.a.mat.uniforms.uStroll.value; u.x = n.ph; u.y = w * 1.25 } own.plant = n.a.own ? own.plant : w > 0.4 && Math.cos(n.ph) * Math.cos(old) < 0 ? (Math.sin(n.ph) < 0 ? -1 : 1) : 0
  n.does = act; return n.v
}
// what arms, head and hands add once the usual pose has been worked out
export function busyHands(n, near) {
  const p = n.a.own || n.a, act = n.does, k = n.busy, t = G.t + n.i * 3; if (!p.head || !act) { if (n.a.own && p.hold !== 'none') p.take('none'); return }
  if (act === 'look') { p.head.rotation.y += Math.sin(t * 0.55) * 0.6 * k; p.chest.rotation.y += Math.sin(t * 0.55 - 0.4) * 0.18 * k; p.head.rotation.x -= 0.06 * k } else if (act === 'read') p.head.rotation.y += Math.sin(t * 1.6) * 0.16 * k; else if (act === 'bend' || act === 'pick') p.head.rotation.x += 0.12 * k; else if (act === 'dance') p.chest.rotation.y += Math.sin(t * 3.1) * 0.22 * k; else if (act === 'stir') { p.chest.rotation.y += Math.sin(t * 2.6) * 0.14 * k; p.head.rotation.x += 0.14 * k } else if (act === 'count') p.head.rotation.x += 0.1 * k
  if (!p.arms) return; const set = (i, x, z, e) => { p.arms[i].rotation.x = lerp(p.arms[i].rotation.x, x, k); p.arms[i].rotation.z = lerp(p.arms[i].rotation.z, z, k); p.elbows[i].rotation.x = lerp(p.elbows[i].rotation.x, e, k) }
  if (act === 'pick') { const u = Math.sin(t * 2.3); set(1, -1.25 - u * 0.35, 0.05, -0.35); set(0, -0.95 + u * 0.3, -0.05, -0.5) }
  else if (act === 'stir') { set(1, -1.0 + Math.sin(t * 2.6) * 0.18, 0.12 + Math.cos(t * 2.6) * 0.2, -0.7); set(0, -0.8, -0.25, -1.0) }
  else if (act === 'hammer') { if (p.hold !== 'hammer') p.take('hammer'); const u = (t * 1.25) % 1, a = u < 0.55 ? lerp(-0.75, -2.5, u / 0.55) : u < 0.68 ? lerp(-2.5, -0.62, (u - 0.55) / 0.13) : -0.68; set(1, a, 0.18, -0.45); set(0, -0.75, -0.1, -0.7); p.body.rotation.x += 0.2 * k; if (u >= 0.66 && !n.hit) { n.hit = true; if (near < 30) { const q = at(step(n.dir, n.face, 0.75), n.h + 0.5); for (let i = 0; i < 6; i++) puff(q.clone(), V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(4).addScaledVector(n.dir, 1.6), n.dir, { l: 0.35, s: 0.045, c: 0xffc060, g: 9 }); if (near < 20) sfx.clink(clamp(1 - near / 20)) } } if (u < 0.5) n.hit = false }
}

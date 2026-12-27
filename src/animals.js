// Small animals on land. They wander, some of them run from anybody in a hurry, and all of them like being said hello to.
import * as THREE from 'three'
import { R, V, angle, clamp, frame, lerp, offset, rng } from './geo.js'
import { G, P, flat, persist, save, scene, step } from './core.js'
import { ANIMALS, ITEMS } from './data.js'
import { one, parts } from './assets.js'
import { own } from './render.js'
import { blocked, height, platformAt, region } from './world.js'
import { stand } from './actors.js'
import { give } from './forage.js'
import { gain, stat } from './stats.js'
import { hearts, puff } from './fx.js'
import { wounded } from './foe.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'

// How each kind is put together, so its legs, head and tail can move although it is one solid model.
// limb: top of the legs, how far out they start, stride, lift. head: where the neck is (y, z) and which way the head lies from there. way: 0 trots on diagonal pairs / 1 two feet / 2 many legs, where the tail starts, tail swing, how much the body snakes
const BUILD = {
  rabbit: { limb: [0.10, 0, 0.10, 0.05], head: [0.30, 0.02, 0.9, 0.3], way: [0, -9, 0, 0], ear: 0.45, nibble: 1 }, sheep: { limb: [0.27, 0.05, 0.16, 0.08], head: [0.50, 0.23, 0, 1], way: [0, -9, 0, 0], graze: 0.75 }, squirrel: { limb: [0.08, 0, 0.06, 0.03], head: [0.36, 0.02, 1, 0], way: [0, -0.08, 0.38, 0], nibble: 1 },
  fox: { limb: [0.23, 0, 0.17, 0.09], head: [0.37, 0.20, 0.45, 0.9], way: [0, -0.26, 0.42, 0.012], graze: 0.55 }, penguin: { limb: [0.07, 0, 0.09, 0.08], head: [0.42, -0.05, 1, 0], way: [1, -9, 0, 0], flap: 1 }, crab: { limb: [0.17, 0.15, 0.06, 0.07], head: [9, 9, 1, 0], way: [2, -9, 0, 0] },
  turtle: { limb: [0.11, 0.17, 0.14, 0.06], head: [0.15, 0.20, 0, 1], way: [0, -9, 0, 0] }, frogling: { limb: [0.13, 0.06, 0.13, 0.03], head: [0.15, 0.06, 0.5, 0.85], way: [0, -9, 0, 0] }, salamander: { limb: [0.08, 0.05, 0.10, 0.05], head: [0.1, 0.14, 0, 1], way: [0, -0.14, 0.5, 0.05] },
}
function limber(m, id) { const b = BUILD[id], v = (l) => ({ value: new THREE.Vector4(...l) }), u = { uLimb: v(b.limb), uHead: v(b.head), uWay: v(b.way), uGait: v([0, 0, 0, 0]), uNeck: v([0, 0, 0, 0]) }; m.material = own(m.material, u, { GAIT: 1 }); return { b, gait: u.uGait.value, neck: u.uNeck.value, ph: Math.random() * 6, look: 0, lookT: 0, down: 0 } }
export const herd = []; const low = { fen: 0.02 }
const fits = (d, id) => { const h = height(d); return h > (low[id] ?? 0.4) && h < 9 && !platformAt(d) && !blocked(d, V(0, 0, 0), 0.35) }
export function buildAnimals() {
  const r = rng(77); for (const kind of ANIMALS) for (let i = 0; i < kind.n; i++) { const id = kind.at[i % kind.at.length]; for (let k = 0; k < 60; k++) { const a = r() * 6.283, m = 6 + r() * 26, d = offset(region[id].dir, Math.cos(a) * m, Math.sin(a) * m); if (!fits(d, id)) continue; const f = frame(d); herd.push({ kind, id, home: d.clone(), d, h: height(d), face: f.X.clone().applyAxisAngle(d, r() * 6), to: null, wait: r() * 5, v: 0, t: r() * 9, g: null, fed: -999, run: 0 }); break } }
}
export function pet() { // the animal beside you, if any: { label, short, go }
  if (P.boat || P.air) return null; let b = null, bd = 2.1; for (const a of herd) { if (!a.g?.visible) continue; const m = angle(a.d, P.dir) * R; if (m < bd) { bd = m; b = a } } if (!b) return null
  return { label: `Say hello to the ${b.kind.name.toLowerCase()}`, short: 'Hello', go: () => {
    b.to = null; b.wait = 3; b.run = 0; b.face.copy(P.dir).sub(b.d); flat(b.face, b.d); b.joy = 1; hearts(b.d.clone().multiplyScalar(R + b.h + 0.8), b.d); sfx.pet(b.kind.id); const first = !save.pets[b.kind.id]; save.pets[b.kind.id] = (save.pets[b.kind.id] || 0) + 1; const g = ITEMS[b.kind.gives]
    if (G.t - b.fed > 200) { b.fed = G.t; gain('trade', 5); if (first || Math.random() < 0.4 + stat('luck') * 0.03) { give(b.kind.gives); ui.toast(`${b.kind.note} It gives you: ${g.name}`, 3600) } else ui.toast(b.kind.note, 2600) } else ui.toast('It likes you', 1500); persist() } }
}
export function updateAnimals(dt) {
  for (const a of herd) {
    const far = angle(a.d, P.dir) * R, K = a.kind; if (a.gone) { if (G.t > a.gone && far > 9) { a.gone = 0; a.hp = null; a.d.copy(a.home); a.h = height(a.d); a.to = null; a.run = 0 } else { fallen(a, dt); continue } } if (far > 58) { if (a.g) a.g.visible = false; continue } if (!a.g) { a.g = new THREE.Group(); a.m = one(K.id); a.j = limber(a.m, K.id); { const b = parts[K.id].box; a.size = clamp((b.max.x - b.min.x + b.max.z - b.min.z) / 4, 0.16, 0.5); a.tall = b.max.y } a.g.add(a.m); scene.add(a.g) } a.g.visible = true; a.t += dt
    if (K.shy && far < K.shy && P.speed > 5.4 && a.run <= 0) { a.run = 1.6; a.to = null }
    let want = 0; if (a.run > 0) { a.run -= dt; const away = flat(a.d.clone().sub(a.fear || P.dir), a.d); if (a.run <= 0) a.fear = null; a.face.lerp(away, 1 - Math.exp(-8 * dt)); want = K.v * 1.6 }
    else if (a.to) { const to = a.to.clone().sub(a.d), m = to.length() * R; if (m < 0.4) { a.to = null; a.wait = 2 + Math.random() * 7 } else { const dir = flat(to, a.d); if (K.side) dir.applyAxisAngle(a.d, 1.5); a.face.lerp(dir, 1 - Math.exp(-4 * dt)); want = K.v * 0.55 } }
    else if ((a.wait -= dt) < 0) { const q = Math.random() * 6.283, m = 2 + Math.random() * 6, d = offset(angle(a.d, a.home) * R > 12 ? a.home : a.d, Math.cos(q) * m, Math.sin(q) * m); if (fits(d, a.id)) a.to = d; a.wait = 1 }
    if (a.face.lengthSq() < 1e-6) a.face.copy(frame(a.d).X); flat(a.face, a.d); a.v = lerp(a.v, want, 1 - Math.exp(-6 * dt)); const on = K.side && a.run <= 0 ? a.face.clone().applyAxisAngle(a.d, -1.5) : a.face
    if (a.v > 0.03) { const nd = step(a.d, on, a.v * dt); if (fits(nd, a.id) && !(far < a.size + 0.34 && nd.dot(P.dir) > a.d.dot(P.dir) && Math.abs(P.h - a.h) < 1)) { a.d.copy(nd); a.h = lerp(a.h, height(nd), 1 - Math.exp(-14 * dt)) } else { a.to = null; a.wait = Math.min(a.wait, 0.4); a.face.applyAxisAngle(a.d, dt * 6) } }
    // hopping, waddling, or trotting: feet keep pace with the ground, heads look about, tails wag
    const go = clamp(a.v / (K.v * 0.5)), fast = clamp((a.v - K.v * 0.7) / K.v), J = a.j, Y = J.b; a.joy = Math.max(0, (a.joy || 0) - dt * 0.8); stand(a.g, a.d, R + a.h, a.face); J.ph += dt * Math.min(24, a.v / Y.limb[2] * 1.5)
    const hop = K.hop && a.v > 0.05 ? (J.hop = ((J.hop || 0) + dt * (1.9 + fast * 1.5)) % 1) : (J.hop = 0), air = K.hop ? clamp(Math.sin(clamp((hop - 0.28) / 0.72) * Math.PI)) * go : 0, squat = K.hop ? (hop < 0.28 ? Math.sin(hop / 0.28 * Math.PI) : 0) * go : 0 // crouch, leap, land
    const slide = K.waddle && fast > 0.3 ? 1 : 0; a.slide = lerp(a.slide || 0, slide, 1 - Math.exp(-7 * dt)) // penguins in a hurry go on their bellies
    J.gait.set(J.ph, (K.hop ? 0 : go * (1 + fast * 0.35)) * (1 - a.slide), K.hop ? air * 0.9 - squat * 0.5 : 0, a.t * (a.joy > 0 ? 17 : 2.1 + go * 4)); if (!a.v) J.gait.y = 0
    // where it is looking: at you when you are close, otherwise here and there; grazers put their heads down
    if ((J.lookT -= dt) < 0) { J.lookT = 0.8 + Math.random() * 3; J.want = (Math.random() - 0.5) * 1.5; J.low = Y.graze && Math.random() < 0.65 ? Y.graze : 0 } let yaw = go > 0.2 ? 0 : J.want || 0, nod = go > 0.2 ? Math.sin(J.ph * 2) * 0.07 : J.low || 0
    if (far < 5.5 && a.run <= 0 && !a.v) { const to = P.dir.clone().sub(a.d); flat(to, a.d); yaw = clamp(Math.atan2(a.face.clone().cross(to).dot(a.d), a.face.dot(to)), -1.1, 1.1); nod = -0.14 } if (a.joy > 0) nod += Math.sin(a.t * 14) * 0.22 * a.joy; if (Y.nibble && !a.v) nod += Math.max(0, Math.sin(a.t * 0.9)) * Math.sin(a.t * 23) * 0.05; if (nod > 0.4) nod += Math.sin(a.t * 6) * 0.05
    J.neck.x = lerp(J.neck.x, nod, 1 - Math.exp(-6 * dt)); J.neck.y = lerp(J.neck.y, yaw, 1 - Math.exp(-5 * dt)); J.neck.z = Y.ear ? Y.ear * (air * 1.5 + fast) + Math.max(0, Math.sin(a.t * 1.3) - 0.9) * 4 * Math.sin(a.t * 30) * 0.4 : 0; J.neck.w = Y.flap ? 0.12 + go * 0.4 + a.joy * (0.5 + Math.sin(a.t * 22) * 0.5) + a.slide * 0.8 : 0
    const face = a.was ? clamp(a.was.clone().cross(a.face).dot(a.d) / Math.max(dt, 0.004), -4, 4) : 0; (a.was ??= V()).copy(a.face); a.bank = lerp(a.bank || 0, -face * 0.05 * go, 1 - Math.exp(-8 * dt))
    a.m.position.y = air * (0.24 + fast * 0.16) + (K.hop ? 0 : Math.abs(Math.sin(J.ph)) * 0.028 * go) + Math.abs(Math.sin(a.joy * 12)) * 0.22 * a.joy + a.slide * 0.14
    a.m.rotation.set((K.hop ? (hop < 0.28 ? 0.10 : Math.cos((hop - 0.28) / 0.72 * Math.PI) * -0.34) * go : fast * 0.05) + a.slide * 1.35, 0, a.bank + (K.waddle ? Math.sin(J.ph) * 0.2 * go * (1 - a.slide) : 0))
    const b = 1 + Math.sin(a.t * 2.2) * 0.014 - squat * 0.2 + air * 0.06; a.m.scale.set(1 + (1 - b) * 0.6, b, 1 + (1 - b) * 0.4)
  }
}
// ---------- they can be hit, and then they keep away for a while ----------
const LIFE = { rabbit: 14, squirrel: 14, frogling: 14, salamander: 18, crab: 20, penguin: 28, fox: 34, turtle: 48, sheep: 48 }, BACK = 110
function fallen(a, dt) { // it tips over, lies still, and is gone in a puff
  if (!a.g) return; const u = G.t - a.fell; if (u > 2.6) { if (a.g.visible) { a.g.visible = false; const p = a.d.clone().multiplyScalar(R + a.h + 0.3); for (let i = 0; i < 14; i++) puff(p, V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2.4), a.d, { l: 0.8, s: 0.16, grow: 1.2, c: 0xf4f1ea, glow: false, drag: 3 }) } return }
  a.v = 0; const k = Math.min(1, u / 0.35), w = k * k; stand(a.g, a.d, R + a.h, a.face); a.j.gait.y = 0; a.m.rotation.set(0, 0, w * 1.5); a.m.position.y = Math.sin(k * Math.PI) * 0.25 + w * a.size * 0.5; a.m.scale.setScalar(1); void dt
}
export function game() { return herd.filter((a) => a.g?.visible && !a.gone).map((a) => ({ p: a.d.clone().multiplyScalar(R + a.h + a.tall * 0.5), r: Math.max(0.36, a.size), hit: (n, from) => {
  const max = LIFE[a.kind.id] || 20; a.hp = (a.hp ?? max) - n; wounded(a.kind.name, a.hp / max, () => a.d.clone().multiplyScalar(R + a.h + a.tall + 0.35)); scatter(from, 9); if (a.hp > 0) { a.run = 2.4; a.fear = from.clone(); return } a.gone = G.t + BACK; a.fell = G.t; a.to = null; ui.toast(`The ${a.kind.name.toLowerCase()} has had enough. It will be back in a while`, 2600)
} })) }
export function scatter(d, m) { for (const a of herd) if (a.g?.visible && angle(a.d, d) * R < m) { a.run = 1.4 + Math.random(); a.to = null; a.fear = d.clone(); a.joy = 0 } } // a bang nearby: they run from it
export const hideAnimals = () => { for (const a of herd) if (a.g) a.g.visible = false }

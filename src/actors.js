// People, gulls and fish. The shapes come from Blender with bones; every movement here is worked out in code.
import * as THREE from 'three'
import { V, clamp, frame, lerp, smooth } from './geo.js'
import { cast, fx, mats, one, parts } from './assets.js'
import { dress } from './look.js'

const SCALE = 1.22 // the cast was modelled about 1.4 tall
const G = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g }

// a neighbour: fixed clothes, fixed pose
export function person(id) {
  const root = new THREE.Group(), inner = G(0, 0, 0, root), b = {}, rig = cast[id]; let skin; inner.scale.setScalar(SCALE); inner.add(rig)
  rig.traverse((o) => { if (o.isBone) b[o.name] = o; if (o.isSkinnedMesh) skin = o })
  fx(skin.geometry); skin.material = mats[id]; skin.frustumCulled = false
  return { id, root, body: b.body, chest: b.chest, head: b.head, eyes: b.eyes, blink: 1 + Math.random() * 3 }
}
// a player: any clothes, any pose. Resolves once dressed; `wear` can be called again to change clothes on the spot.
export async function player(look) {
  const root = new THREE.Group(), inner = G(0, 0, 0, root); inner.scale.setScalar(SCALE)
  const p = { root, scale: SCALE, phase: 0, itemAngle: 0.25, squash: 0, blink: 1 + Math.random() * 3, swing: 0, item: 'rod', turn: 0 }
  p.wear = async (look) => {
    const n = (p.turn += 1), d = await dress(look); if (n !== p.turn) { d.dispose(); return } // a newer choice overtook this one
    const { b } = d, old = p.dressed, held = p.hold; p.dressed = d; if (old) { inner.remove(old.rig); old.dispose() } inner.add(d.rig)
    // the arms were modelled held out at 50 degrees; turn the bones so that zero means hanging straight down
    const arms = [b.armL, b.armR], elbows = [b.elbowL, b.elbowR], len = b.elbowL.position.length()
    d.rig.updateMatrixWorld(true); arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = s * Math.atan2(0.766, 0.643); elbows[i].position.set(0, -len, 0) })
    root.updateMatrixWorld(true); d.skin.skeleton.calculateInverses(); d.skin.bind(d.skin.skeleton, d.skin.matrixWorld)
    const girl = look.gender === 'girl', boy = look.gender === 'boy'; p.build = girl ? [0.94, 1, 0.95] : boy ? [1.05, 1.0, 1.03] : [1, 1, 1]
    const hand = G(0, -len - 0.005, 0.02, elbows[1])
    Object.assign(p, { body: b.body, chest: b.chest, head: b.head, eyes: b.eyes, arms, elbows, legs: [b.legL, b.legR], knees: [b.kneeL, b.kneeR], hand }); p.hold = null; p.take(held || 'rod')
  }
  p.take = (id) => { // put something in the right hand
    if (p.hold === id) return; p.hold = id; p.hand.clear(); p.tip = null; const [name, long] = ITEMS[id]; if (!name) return
    const m = one(name), k = (long || parts[name].box.max.y) / parts[name].box.max.y / SCALE; m.scale.setScalar(k); p.hand.add(m); p.tip = G(...tipOf(name).map((v) => v * k), p.hand)
  }
  await p.wear(look); return p
}
const tips = {}, tipOf = (n) => tips[n] || (tips[n] = (() => { const P = parts[n].geo.attributes.position, top = parts[n].box.max.y, s = [0, 0, 0]; let c = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > top * 0.985) { c++; s[0] += P.getX(i); s[2] += P.getZ(i) } return [s[0] / c, top, s[2] / c] })()) // the very end of the thing, even when it curves
const ITEMS = { none: [], rod: ['rod', 1.95], sling: ['slingshot'], harpoon: ['harpoon'], paddle: ['paddle'] }
const blink = (p, dt) => { if ((p.blink -= dt) < 0) p.blink = 2 + Math.random() * 3.5; p.eyes.scale.y = p.blink < 0.13 ? 0.12 : 1 }

// the neighbours keep their own pose; they breathe, shift their weight, look about and blink
export function idle(p, dt, t, near) {
  const s = Math.sin(t * 0.7)
  p.body.rotation.z = s * 0.022; p.body.rotation.x = Math.sin(t * 0.53) * 0.012; p.chest.rotation.y = Math.sin(t * 0.37) * 0.05; p.chest.rotation.x = Math.sin(t * 1.9) * 0.012
  p.chest.scale.y = 1 + Math.sin(t * 1.9) * 0.008; p.head.rotation.set(Math.sin(t * 0.61) * 0.03 + (near ? 0.03 : 0), (near ? 0.08 : 0.26) * Math.sin(t * 0.43), Math.sin(t * 0.9) * 0.045); blink(p, dt)
}

// bend one arm so its hand lands on a point (given in the body's own space): used to hold the oars
const tw = V(), th = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion()
function reach(p, i, target, k) {
  const a = p.arms[i], e = p.elbows[i], l = e.position.length(); a.parent.updateWorldMatrix(true, false); tw.copy(target); p.root.localToWorld(tw); a.parent.worldToLocal(tw).sub(a.position)
  const D = clamp(tw.length(), l * 0.5, l * 1.985), bend = Math.acos(clamp((D * D - 2 * l * l) / (2 * l * l), -1, 1)); tw.normalize()
  th.set(0, -l - l * Math.cos(bend), l * Math.sin(bend)).normalize(); qa.setFromUnitVectors(th, tw); qb.setFromAxisAngle(tw, i ? 0.7 : -0.7); a.quaternion.slerp(qb.multiply(qa), k); e.rotation.set(lerp(e.rotation.x, -bend, k), 0, 0)
}
// poses: idle charge wait reel show, aim swing (weapons), sit row (boats), down (knocked out), wave, swim dive
// lean: rolling into a turn; push: tipping with acceleration; grip: where the oar handles are; beat: how far through the rowing stroke
export function animate(p, dt, { speed = 0, air = false, pose = 'idle', t = 0, k = 0, swim = 0, lean = 0, push = 0, grip = null, beat = 0 }) {
  p.phase += dt * (speed < 0.1 ? 4 : 3.2 + speed * 1.72)
  if (pose === 'swim' || pose === 'dive') return paddle(p, dt, { speed, pose, t, k, lean })
  if (pose === 'drown') return sink(p, dt, t, k)
  if (pose === 'rise') return getUp(p, dt, k)
  if (p.wet) { p.wet = 0; p.body.position.z = 0; p.legs.forEach((l) => (l.rotation.z = 0)) }
  const sat = pose === 'sit' || pose === 'row', down = pose === 'down', w = sat || down ? 0 : Math.min(1, speed / 3), run = sat || down ? 0 : clamp((speed - 4.6) / 3), s = Math.sin(p.phase), c = Math.cos(p.phase), q = 1 - Math.exp(-14 * dt), rest = 1 - w
  const to = (o, x, z = 0) => { o.rotation.x = lerp(o.rotation.x, x, q); o.rotation.z = lerp(o.rotation.z, z, q) }
  const arm = (i, x, z, bend, bz = 0) => { to(p.arms[i], x, z); to(p.elbows[i], bend, bz) }

  // the knee folds while its leg swings forward, then straightens to plant
  if (sat) for (const i of [0, 1]) { to(p.legs[i], -1.45, i ? 0.16 : -0.16); to(p.knees[i], 0.9) }
  else { const L = (0.62 + run * 0.32) * w, K = (0.7 + run * 0.65) * w; to(p.legs[0], air ? -0.8 : s * L); to(p.legs[1], air ? 0.35 : -s * L); to(p.knees[0], air ? 0.7 : Math.max(0, -c) * K); to(p.knees[1], air ? 0.45 : Math.max(0, c) * K) }

  if (p.air && !air) p.squash = clamp((p.fall || 4) / 6, 0.35, 1.5)
  p.air = air; p.squash *= Math.exp(-9 * dt)
  const y = lerp(p.sy ?? 1, air ? 1.04 : 1 - p.squash * 0.16, q); p.sy = y; p.body.scale.set((2 - y) * p.build[0], y * p.build[1], (2 - y) * p.build[2])
  p.body.position.y = lerp(p.body.position.y, down ? 0.12 : sat ? -0.2 : Math.abs(c) * (0.045 + run * 0.045) * w, down || sat ? q : 1)
  to(p.body, down ? -1.5 : pose === 'reel' ? -0.16 - k * 0.12 : pose === 'charge' ? -0.08 * k : pose === 'row' ? 0.06 - Math.cos(beat) * 0.2 * k : w * 0.07 + run * 0.12 + push, down ? 0.2 : Math.sin(t * 0.7) * 0.022 * rest + s * 0.04 * w + lean)
  p.chest.rotation.y = lerp(p.chest.rotation.y, pose === 'idle' ? s * 0.13 * w : pose === 'charge' ? -0.3 * k : pose === 'swing' ? 0.9 - k * 2 : 0, q)
  p.chest.scale.y = 1 + Math.sin(t * 2.2) * 0.009 // breathing
  p.head.rotation.set(-p.body.rotation.x * (down ? 0.2 : 0.6) + (pose === 'show' ? -0.12 : 0) - (pose === 'aim' ? k * 0.5 : 0), -p.chest.rotation.y + Math.sin(t * 0.43) * 0.16 * rest * (pose === 'idle'), Math.sin(t * 0.9) * 0.04 - s * 0.04 * w)
  if (down) p.eyes.scale.y = 0.12; else blink(p, dt)

  let rod = 0.25; const gun = p.hold !== 'rod'
  if (pose === 'idle') {
    if (air) { arm(0, -1.1, -1.0, -0.5); arm(1, -0.9, 0.9, -0.5) }
    else if (swim) { arm(0, -0.5 + s * 0.3 * w, -1.05, -0.5, 0.2); arm(1, -0.5 - s * 0.3 * w, 1.05, -0.6, -0.2) } // elbows out, clear of the water
    else { arm(0, -s * (0.62 + run * 0.4) * w, -0.42, -0.18 - (0.45 + run * 0.7) * w, 0.2); arm(1, -0.3 + s * (0.22 + run * 0.22) * w, 0.46, -0.75 - run * 0.3, -0.2) }
  }
  if (pose === 'charge') { arm(0, -1.2 - k * 0.7, -0.1, -0.7 - k * 0.4, 0.35); arm(1, -1.1 - k * 1.1, 0.25, -0.75 - k * 0.55); rod = -0.4 - k * 1.25 }
  if (pose === 'wait') { arm(0, -1.0, -0.12, -0.55, 0.6); arm(1, -0.8 + Math.sin(t * 1.4) * 0.03, 0.2, -0.7, -0.15); rod = 0.2 + Math.sin(t * 1.4) * 0.03 }
  if (pose === 'reel') { arm(0, -1.05 + Math.sin(t * 16) * 0.13, -0.1, -0.65, 0.6 + Math.cos(t * 16) * 0.16); arm(1, -1.0 - k * 0.3, 0.2, -0.65, -0.15); rod = -0.3 - k * 0.3 }
  if (pose === 'show') { arm(0, -2.95, -0.62, 0.05, 0.3); arm(1, -2.95, 0.62, 0.05, -0.3) }
  if (pose === 'aim') { // k: how far up or down; the left hand pulls the band back
    arm(1, -1.5 - k, 0.05, -0.08, 0); arm(0, -1.35 - k, 0.15, p.hold === 'sling' ? -1.2 : -0.45, 0.5); rod = p.hold === 'harpoon' ? 1.55 - k : 0.05 - k
  }
  if (pose === 'swing') { arm(1, -1.7 + k * 0.7, 0.9 - k * 1.5, -0.4); arm(0, -0.9, -0.3, -0.6, 0.4); rod = 0.5 + k * 0.9 }
  if (pose === 'sit') { arm(0, -0.9, -0.35, -0.6, 0.3); arm(1, -0.9, 0.35, -0.6, -0.3) }
  if (pose === 'row') { if (grip) { reach(p, 0, grip[0], q); reach(p, 1, grip[1], q) } else { arm(0, -1.15, -0.3, -0.7, 0.2); arm(1, -1.15, 0.3, -0.7, -0.2) } }
  if (down) { arm(0, -0.4, -1.3, -0.2); arm(1, -0.4, 1.3, -0.2) }
  if (pose === 'wave') { arm(0, -0.1, -0.5, -0.3); arm(1, -2.8, 0.5 + Math.sin(t * 9) * 0.3, -0.3) }
  // whatever is held keeps its own angle to the body whatever the arm is doing
  p.hand.visible = !['show', 'row', 'sit', 'down', 'wave'].includes(pose); p.itemAngle = lerp(p.itemAngle, gun && pose === 'idle' ? 0.6 : rod, q)
  p.hand.rotation.x = p.itemAngle - p.arms[1].rotation.x - p.elbows[1].rotation.x; p.hand.rotation.z = -(p.arms[1].rotation.z + p.elbows[1].rotation.z) * 0.8
}

// going under: k from 0 (thrashing at the surface) to 1 (limp, arms drifting up)
function sink(p, dt, t, k) {
  const q = 1 - Math.exp(-(k > 0.3 ? 3.2 : 16) * dt), wild = 1 - smooth(0, 0.6, k), to = (b, x, z = 0) => { b.rotation.x = lerp(b.rotation.x, x, q); b.rotation.z = lerp(b.rotation.z, z, q) }
  p.wet = 1; p.out = 0; p.air = false; p.sy = 1; p.body.scale.set(p.build[0], p.build[1], p.build[2]); to(p.body, lerp(-0.12 + Math.sin(t * 5.3) * 0.16, -0.5, k), Math.sin(t * 4.1) * 0.2 * wild + Math.sin(t * 0.9) * 0.14 * k)
  p.body.position.y = lerp(p.body.position.y, Math.sin(t * 6.2) * 0.07 * wild, q); p.body.position.z = lerp(p.body.position.z, 0, q); p.chest.rotation.y = lerp(p.chest.rotation.y, Math.sin(t * 4.6) * 0.3 * wild, q)
  p.head.rotation.set(lerp(-0.42 + Math.sin(t * 7) * 0.12, 0.35, k), Math.sin(t * 5.1) * 0.35 * wild, Math.sin(t * 1.1) * 0.12 * k); p.eyes.scale.y = k > 0.75 ? 0.12 : 1
  for (const i of [0, 1]) { const d = i ? 1 : -1, s = Math.sin(t * 10.5 + i * Math.PI)
    to(p.arms[i], lerp(-2.25 + s * 0.85, -2.5 + Math.sin(t * 1.2 + i) * 0.12, k), d * lerp(0.55 + Math.cos(t * 8 + i) * 0.35, 0.6, k)); to(p.elbows[i], lerp(-0.55 - s * 0.4, -0.35, k)); const g = Math.sin(t * 9 + i * Math.PI); to(p.legs[i], lerp(-0.25 + g * 0.6, -0.18 - i * 0.12, k), d * 0.1); to(p.knees[i], lerp(0.6 - g * 0.5, 0.3 + i * 0.15, k)) }
  p.hand.visible = false
}
// getting to your feet after washing up: k from 0 (flat on your back) to 1 (standing)
function getUp(p, dt, k) {
  const q = 1 - Math.exp(-13 * dt), sit = smooth(0, 0.45, k), up = smooth(0.45, 1, k), low = Math.sin(Math.min(1, k * 1.15) * Math.PI), to = (b, x, z = 0) => { b.rotation.x = lerp(b.rotation.x, x, q); b.rotation.z = lerp(b.rotation.z, z, q) }
  p.body.position.y = lerp(p.body.position.y, lerp(0.12, lerp(-0.3, 0, up), sit), q); p.body.position.z = lerp(p.body.position.z, 0, q); to(p.body, lerp(-1.5, lerp(0.3, 0, up), sit), 0.2 * (1 - sit)); p.head.rotation.set(lerp(0.3, 0, sit) + low * 0.28, Math.sin(k * 17) * 0.28 * up * (1 - up) * 4, 0); p.eyes.scale.y = k > 0.12 ? 1 : 0.12
  for (const i of [0, 1]) { const d = i ? 1 : -1; to(p.arms[i], lerp(-0.4, lerp(0.35, 0, up), sit), d * lerp(1.3, 0.45, sit)); to(p.elbows[i], -0.3); to(p.legs[i], lerp(0, lerp(-1.75, 0, up), sit), d * 0.12); to(p.knees[i], lerp(0, lerp(1.95, 0, up), sit)) } p.hand.visible = false
}

// in the water: treading upright, stretching out flat as you speed up, frog-kicking as you go. The chest stays put; the body turns about it.
function paddle(p, dt, { speed, pose, t, k, lean }) {
  const dive = pose === 'dive', q = 1 - Math.exp(-9 * dt), go = clamp(speed / 1.8); p.wet = 1; p.stroke = (p.stroke || 0) + dt * (2.1 + speed * 0.95); p.out = lerp(p.out ?? 0, dive ? Math.max(0.55, go) : go, 1 - Math.exp(-4.5 * dt)); const o = p.out, s = p.stroke, c = Math.cos(s), sn = Math.sin(s), A = 0.5 - 0.5 * c
  const to = (b, x, z = 0) => { b.rotation.x = lerp(b.rotation.x, x, q); b.rotation.z = lerp(b.rotation.z, z, q) }
  const rot = 0.1 + o * (dive ? 1.38 - k * 0.95 : 1.12 - A * 0.10); to(p.body, rot, lean * 1.4); const r = p.body.rotation.x, m = 0.70
  p.body.position.y = lerp(p.body.position.y, m * (1 - Math.cos(r)) + (dive ? 0 : o * 0.17 - A * 0.05 * o + Math.sin(t * 2.1) * 0.03), q); p.body.position.z = lerp(p.body.position.z, -m * Math.sin(r), q); p.body.scale.set(p.build[0], p.build[1], p.build[2]); p.sy = 1; p.air = false
  p.chest.rotation.y = lerp(p.chest.rotation.y, 0, q); p.head.rotation.set(-clamp(r, 0, 1.2) * 0.72 + (dive ? k * -0.2 : 0), Math.sin(t * 0.6) * 0.16 * (1 - o), 0); blink(p, dt)
  for (const i of [0, 1]) { const d = i ? 1 : -1, arm = p.arms[i], el = p.elbows[i]
    const tread = [-0.75 + Math.sin(t * 3 + i) * 0.16, d * (0.95 + Math.sin(t * 3) * 0.24), -0.55], swim = [-2.85 + A * 1.55, d * (0.12 + Math.max(0, sn) * 1.05), -0.12 - Math.max(0, -sn) * 1.45 * A]
    to(arm, lerp(tread[0], swim[0], o), lerp(tread[1], swim[1], o)); to(el, lerp(tread[2], swim[2], o))
    const kick = Math.max(0, -sn), leg = Math.sin(t * 4.2 + i * Math.PI) * 0.42; to(p.legs[i], lerp(leg - 0.2, 0.1 - kick * 0.95, o), d * lerp(0.08, 0.10 + kick * 0.42, o)); to(p.knees[i], lerp(0.55 - leg * 0.6, 0.1 + kick * 1.35, o)) }
  p.hand.visible = false
}

// --- birds: a body and two hinged wings ---
export function bird(id) {
  const g = new THREE.Group(), n = id === 'gull' ? ['gull', 'wing', 'wingtip'] : [id, id + '_wing', id + '_tip'], body = one(n[0]); g.add(body)
  const wings = [-1, 1].map((s) => { const inner = G(s * 0.05, 0.05, 0, g), outer = G(s * 0.34, 0, 0, inner), a = one(n[1]), b = one(n[2]); a.scale.x = b.scale.x = s; inner.add(a); outer.add(b); return { s, inner, outer } })
  return { g, body, wings, phase: Math.random() * 6 }
}
export function flap(b, dt, effort) { // effort 0 glides, 1 beats hard
  b.phase += dt * (3 + effort * 6.5)
  const amp = 0.62 * effort
  for (const { s, inner, outer } of b.wings) {
    inner.rotation.z = s * (0.16 + Math.sin(b.phase) * amp)
    // the wingtip trails the arm: it droops on the way up and sweeps back a little
    outer.rotation.z = s * (-0.2 + Math.sin(b.phase - 1.25) * amp * 1.15)
    outer.rotation.y = s * (0.1 + Math.max(0, Math.cos(b.phase)) * 0.4 * effort)
  }
  return -Math.sin(b.phase) * 0.09 * effort // how far the body rides up on the downstroke
}

export function stand(obj, dir, r, face) { // orient on the sphere, +Z looks along `face`
  const f = face.clone().addScaledVector(dir, -face.dot(dir)).normalize()
  if (f.lengthSq() < 0.5) f.copy(frame(dir).Z)
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(dir, f), dir, f))
  obj.position.copy(dir).multiplyScalar(r)
}

// head +Z, back +Y, length of the body about 2 x shape[0] like the size the game expects
export function fishMesh(f) {
  const m = one(f.id), b = parts[f.id].box, g = new THREE.Group(), L = b.max.x - b.min.x, k = 2.6 * f.shape[0] / L
  m.position.set(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2); const t = new THREE.Group(); t.add(m); t.rotation.y = Math.PI / 2; t.scale.setScalar(k); g.add(t); g.height = (b.max.y - b.min.y) * k; return g
}

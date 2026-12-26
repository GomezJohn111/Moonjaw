// Sparks, smoke, snow, hearts, warning rings and electric arcs: small things that fly about for a moment. All drawn in four goes. Also the feel of a blow: a short freeze, a small shake, the view tightening.
import * as THREE from 'three'
import { Builder, R, T, V, frame, rgb } from './geo.js'
import { scene } from './core.js'
import { plain } from './render.js'
import { stand } from './actors.js'

const MAX = 420, M4 = new THREE.Matrix4(), col = new THREE.Color(), lists = { glow: [], dull: [] }, rings = []; let pools = null
const make = (glow) => { const m = new THREE.InstancedMesh(new Builder().add('ball', 0xffffff, T(0, 0, 0, 0, 0, 0, 0.5), { glow }).build(), plain, MAX); m.frustumCulled = false; m.layers.set(1); m.setColorAt(0, col); m.count = 0; scene.add(m); return m }
export const buildFx = () => { pools = { glow: make(true), dull: make(false) }; wire = new THREE.InstancedMesh(new Builder().add('cyl', 0xffffff, T(0, 0, 0, 0, 0, 0, 0.5, 1, 0.5), { glow: true }).build(), plain, WIRES); wire.frustumCulled = false; wire.layers.set(1); wire.setColorAt(0, col); wire.count = 0; scene.add(wire); halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), shine, HALOS); halo.frustumCulled = false; halo.layers.set(1); halo.renderOrder = 8; halo.setColorAt(0, col); halo.count = 0; scene.add(halo) }
// a soft flash of light. p: where, s: how wide, l: seconds, k: how bright. It swells quickly and fades
const HALOS = 40, flares = []; let halo = null
const shine = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q; varying vec3 c; void main(){ q = position.xy; c = instanceColor; vec4 m = modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); m.xy += position.xy*length(instanceMatrix[0].xyz); m.z += .25; gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec2 q; varying vec3 c; void main(){ float l = max(0.,1.-length(q)); gl_FragColor = vec4(c*(l*l*.7+pow(l,6.)*1.6),1.); }' })
export function flare(p, s = 0.6, l = 0.2, c = 0xfff0b8, k = 1) { if (flares.length < HALOS) flares.push({ p: p.clone(), s, l, t: l, c: rgb(c), k }) }
function flash(dt) { let n = 0; for (let i = flares.length - 1; i >= 0; i--) { const q = flares[i]; if ((q.t -= dt) <= 0) { flares.splice(i, 1); continue } const u = 1 - q.t / q.l, w = q.s * (0.55 + 0.45 * Math.min(1, u * 6)), v = q.k * (1 - u) ** 1.5; halo.setMatrixAt(n, M4.makeScale(w, w, w).setPosition(q.p)); halo.setColorAt(n++, col.setRGB(q.c[0] * v, q.c[1] * v, q.c[2] * v)) } halo.count = n; halo.visible = n > 0; if (n) { halo.instanceMatrix.needsUpdate = true; halo.instanceColor.needsUpdate = true } }
// ---------- how a blow feels ----------
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)') // some people get ill from a shaking screen and have said so to their computer
export const feel = { stop: 0, slow: 1, shake: 0, kick: 0 }
export const hitstop = (s = 0.07, slow = 0.04) => { if (s > feel.stop) { feel.stop = s; feel.slow = slow } } // everything all but stands still for a blink
export const nudge = (k = 0.4) => { if (!still.matches) feel.shake = Math.max(feel.shake, k) }
export const punch = (deg = 2.5) => { if (!still.matches) feel.kick = deg } // the view jumps closer and eases back
// ---------- lightning, small and large ----------
const WIRES = 420, arcs = [], Y = new THREE.Vector3(0, 1, 0), A = V(), B = V(), Q = new THREE.Quaternion(), S = V(); let wire = null
// from a to b, in a crooked line that keeps changing. follow(): where the ends are now, for things that move
export function arc(a, b, { l = 0.14, w = 0.03, jag = 0.16, c = 0xbfe8ff, n = 7, follow = null } = {}) { if (arcs.length < 50) arcs.push({ a: a.clone(), b: b.clone(), t: l, l, w, jag, c: rgb(c), n, follow, next: 0, p: null }) }
function crackle(dt) {
  let k = 0; for (let i = arcs.length - 1; i >= 0; i--) {
    const q = arcs[i]; if ((q.t -= dt) <= 0) { arcs.splice(i, 1); continue } if (q.follow) q.follow(q.a, q.b); if ((q.next -= dt) <= 0 || !q.p) { q.next = 0.035; const m = q.a.distanceTo(q.b) * q.jag; q.p = Array.from({ length: q.n + 1 }, (_, j) => { const s = Math.sin(j / q.n * Math.PI) * m; return [(Math.random() - 0.5) * 2 * s, (Math.random() - 0.5) * 2 * s, (Math.random() - 0.5) * 2 * s] }) }
    const thin = q.w * (0.45 + 0.55 * q.t / q.l) * (0.7 + Math.random() * 0.6); for (let j = 0; j < q.n && k < WIRES; j++) { const e = (o, v) => { const [x, y, z] = q.p[v]; return o.lerpVectors(q.a, q.b, v / q.n).add(S.set(x, y, z)) }; e(A, j); e(B, j + 1); const m = A.distanceTo(B); Q.setFromUnitVectors(Y, S.copy(B).sub(A).divideScalar(m || 1)); wire.setMatrixAt(k, M4.compose(A.lerp(B, 0.5), Q, S.set(thin, m * 1.06, thin))); wire.setColorAt(k++, col.setRGB(...q.c)) }
  } wire.count = k; wire.visible = k > 0; if (k) { wire.instanceMatrix.needsUpdate = true; wire.instanceColor.needsUpdate = true }
}
// p: where, v: how fast, up: which way is up. l: seconds, s: size, grow: how much bigger it gets, g: how strongly it falls, glow: lit from inside
export function puff(p, v, up, { l = 1, s = 0.2, grow = 0, g = 0, drag = 1, c = 0xffffff, glow = true } = {}) { const q = lists[glow ? 'glow' : 'dull']; if (q.length < MAX) q.push({ p: p.clone(), v: v.clone(), up, t: l, l, s, grow, g, drag, c: rgb(c) }) }
export function burst(p, up, n, { pow = 4, ...o } = {}) { const f = frame(up), v = V(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random(), r = Math.sqrt(1 - y * y); v.set(0, 0, 0).addScaledVector(f.X, Math.cos(a) * r).addScaledVector(f.Z, Math.sin(a) * r).addScaledVector(up, y).multiplyScalar(pow * (0.4 + Math.random() * 0.7)); puff(p, v, up, { ...o, l: (o.l || 1) * (0.6 + Math.random() * 0.6), s: (o.s || 0.2) * (0.6 + Math.random() * 0.8) }) } }
export const hearts = (p, up) => burst(p, up, 9, { pow: 1.5, l: 1.1, s: 0.11, c: 0xff6f7a })
let ringG; export function warn(d, h, r, secs, c = 0xff4a2a) { // a ring on the ground: be somewhere else when it closes
  ringG ??= new Builder().add('tor', 0xffffff, T(0, 0, 0, Math.PI / 2, 0, 0, 0.5), { glow: true }).build(); const g = ringG.clone(), t = g.attributes.aTint, k = rgb(c); g.computeBoundingBox(); const wide = g.boundingBox.max.x; for (let i = 0; i < t.count; i++) t.setXYZ(i, ...k)
  const m = new THREE.Mesh(g, plain), o = new THREE.Group(); m.layers.set(1); o.add(m); m.scale.set(r / wide, 0.35, r / wide); stand(o, d, R + h + 0.1, frame(d).Z); scene.add(o); rings.push({ o, m, k: r / wide, t: secs, l: secs })
}
export function updateFx(dt) {
  crackle(dt); flash(dt)
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t -= dt; const k = q.k * (1 + Math.sin(q.t * 14) * 0.03); q.m.scale.set(k, 0.35, k); q.o.visible = q.t > 0.8 || Math.sin(q.t * 40) > -0.3; if (q.t <= 0) { scene.remove(q.o); q.m.geometry.dispose(); rings.splice(i, 1) } }
  for (const n in lists) {
    const l = lists[n], m = pools[n]; for (let i = l.length - 1; i >= 0; i--) { const s = l[i]; s.t -= dt; if (s.t <= 0) { l[i] = l[l.length - 1]; l.pop(); continue } s.v.multiplyScalar(Math.exp(-s.drag * dt)).addScaledVector(s.up, -s.g * dt); s.p.addScaledVector(s.v, dt) }
    m.count = l.length; m.visible = l.length > 0; if (!l.length) continue
    for (let i = 0; i < l.length; i++) { const s = l[i], u = 1 - s.t / s.l, k = (s.s + s.grow * u) * Math.min(1, s.t / s.l * 2.6); m.setMatrixAt(i, M4.makeScale(k, k, k).setPosition(s.p)); m.setColorAt(i, col.setRGB(...s.c)) } m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true
  }
}

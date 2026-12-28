// Sphere-surface maths and a tiny geometry builder (everything is modelled in code).
import * as THREE from 'three'
export const R = 120
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const angle = (a, b) => Math.acos(clamp(a.dot(b), -1, 1))

export function rng(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  let a = x - i, b = y - j, c = z - k
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c)
  const L = lerp
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b),
    L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c)
}

export const ll = (lat, lon) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return V(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)) }
// local tangent frame: X = east-ish, Y = up, Z = south-ish
export function frame(d) {
  const X = (Math.abs(d.y) < 0.99 ? V(0, 1, 0) : V(1, 0, 0)).cross(d).normalize()
  return { X, Y: d.clone(), Z: X.clone().cross(d) }
}
export function offset(d, x, z) { const f = frame(d); return d.clone().multiplyScalar(R).addScaledVector(f.X, x).addScaledVector(f.Z, z).normalize() }
export function place(d, h = 0, yaw = 0, s = 1) {
  const f = frame(d), m = new THREE.Matrix4().makeBasis(f.X, f.Y, f.Z)
  m.setPosition(d.x * (R + h), d.y * (R + h), d.z * (R + h))
  return m.multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeScale(s, s, s))
}
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz))

export const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
const cache = {}
const base = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  sph: () => new THREE.SphereGeometry(1, 18, 12),
  ball: () => new THREE.SphereGeometry(1, 10, 7),
  bead: () => new THREE.SphereGeometry(1, 6, 3), // for things as small as a petal, drawn by the hundred
  stalk: () => new THREE.CylinderGeometry(1, 1, 1, 3, 1, true),
  cyl: () => new THREE.CylinderGeometry(1, 1, 1, 12),
  cone: () => new THREE.ConeGeometry(1, 1, 12, 3),
  cone4: () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
  taper: () => new THREE.CylinderGeometry(0.72, 1, 1, 14),
  tor: () => new THREE.TorusGeometry(1, 0.22, 7, 16),
  dome: () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
}
// smooth turned shape from [radius, height] points, listed bottom to top; phi limits it to a strip facing +z
export const lathe = (pts, { seg = 24, n = 18, phi = Math.PI * 2 } = {}) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n).map((p) => (p.x = Math.max(0, p.x), p)), seg, -phi / 2, phi)
const get = (k) => (cache[k] ??= (() => { const g = base[k](); return g.index ? g.toNonIndexed() : g })())

// small shapes made in code: the float, marks, flames, flowers
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = [] }
  // color: hex, or fn(localPos) => hex. opt: { sway, glow }
  add(kind, color, m, opt = {}) {
    const g = typeof kind === 'string' ? get(kind) : kind.index ? kind.toNonIndexed() : kind
    const P = g.attributes.position, N = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), v = V(), fn = typeof color === 'function'
    let c = fn ? null : rgb(color)
    for (let i = 0; i < P.count; i++) {
      if (fn && i % 3 === 0) { v.set(0, 0, 0); for (let j = 0; j < 3; j++) v.add(V().fromBufferAttribute(P, i + j)); c = rgb(color(v.divideScalar(3))) }
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z)
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z)
      this.c.push(c[0], c[1], c[2]); this.f.push(opt.glow ? 1 : 0, opt.sway || 0)
    }
    return this
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n)
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aTint', f(this.c, 3)); g.setAttribute('aFx', f(this.f, 2))
    return g
  }
}

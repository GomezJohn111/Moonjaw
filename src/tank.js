// Fish tanks you can see into: the fish swim inside, behind the glass and never through it.
import * as THREE from 'three'
import { clamp } from './geo.js'
import { fishMesh } from './actors.js'
import { one, parts } from './assets.js'

const IN = { x: 0.5, lo: 0.7, hi: 1.2, z: 0.2 } // the space inside the glass, before scaling
let bare = null
function frameOnly() { // the model without its glass panes
  if (bare) return bare; const g = parts.tank.geo, P = g.attributes.position, I = g.index, keep = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3()
  for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); const y = (a.y + b.y + c.y) / 3; n.copy(b).sub(a).cross(c.clone().sub(a)); if (y > 0.68 && y < 1.24 && n.length() > 0.05) continue; keep.push(I.getX(i), I.getX(i + 1), I.getX(i + 2)) } return (bare = keep)
}
const V = 'varying vec3 p; varying vec3 e; void main(){ p = position; vec4 m = modelViewMatrix*vec4(position,1.); e = m.xyz; gl_Position = projectionMatrix*m; }'
const back = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: V, fragmentShader: 'varying vec3 p; void main(){ float h = clamp((p.y+.25)/.5,0.,1.); vec3 c = mix(vec3(.02,.13,.17),vec3(.10,.42,.44),h); float s = smoothstep(.0,.06,p.y+.25); c = mix(vec3(.42,.36,.24),c,s); gl_FragColor = vec4(c,1.); }' })
const pane = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: V, fragmentShader: 'varying vec3 p; void main(){ float g = smoothstep(.03,.0,abs(fract((p.x+p.y*.8+p.z)*1.3)-.5)-.05); gl_FragColor = vec4(mix(vec3(.25,.62,.62),vec3(.9,1.,1.),g),.12+.16*g); }' })
const box = new THREE.BoxGeometry(IN.x * 2, IN.hi - IN.lo, IN.z * 2)
export function tank(s = 1, list = []) { // list: [fish, odd colour]
  const g = new THREE.Group(), m = one('tank'); m.geometry.setIndex(frameOnly()); g.add(m); const w = new THREE.Mesh(box, back), p = new THREE.Mesh(box, pane); for (const q of [w, p]) { q.position.y = (IN.lo + IN.hi) / 2; q.layers.set(1); g.add(q) } w.scale.setScalar(0.985); p.scale.setScalar(1.002); p.renderOrder = 7; g.scale.setScalar(s)
  const n = Math.max(1, list.length), swim = list.map(([f, mut], i) => {
    const q = fishMesh(f, mut), o = new THREE.Group(), L = 2.6 * f.shape[0], k = Math.min((n > 3 ? 0.34 : 0.46) / L, (0.4 / Math.min(2, n)) / q.height); q.scale.setScalar(k); o.add(q); g.add(o)
    const len = L * k, high = q.height * k, lo = IN.lo + 0.05 + high / 2, hi = IN.hi - 0.03 - high / 2; return { o, w: Math.max(0.02, IN.x - len / 2 - 0.03), z: Math.max(0, IN.z - 0.06 - len * 0.12) * (n > 1 ? (i / (n - 1)) * 2 - 1 : 0) * 0.5, y: clamp(lo + (hi - lo) * (n > 1 ? i / (n - 1) : 0.45), Math.min(lo, hi), Math.max(lo, hi)), up: Math.max(0, Math.min(0.03, (hi - lo) / 6)), t: i * 1.9, v: 0.42 + (i % 4) * 0.1, len } })
  g.tick = (t) => { for (const q of swim) { const a = t * q.v + q.t, c = Math.cos(a); q.o.position.set(Math.sin(a) * q.w, q.y + Math.sin(a * 1.7) * q.up, q.z); q.o.rotation.y = (1 - clamp(c * 4, -1, 1)) * Math.PI / 2 } } // at each end it turns about, on the spot
  g.tick(0); return g
}

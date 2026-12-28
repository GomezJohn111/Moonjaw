// Loads the models made in Blender (art/game.py, art/more.py, art/plenty.py, art/molten.py, art/deep.py, art/rig.py). Each sheet is one .glb of many small models sharing two images.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { model, own } from './render.js'

const LEAF = { double: true, soft: 0.3, spec: 0.7 }
const SHEETS = { house: {}, quay: {}, wild: {}, nature: LEAF, land: LEAF, fish: { double: true, soft: 0.2 }, fish2: { double: true, soft: 0.2 }, fish3: { double: true, soft: 0.2 }, prize: { double: true, soft: 0.2, spec: 0.8 }, rod: {}, gear: {}, dress: { double: true, soft: 0.2, spec: 0.6 }, birds: { double: true, soft: 0.3 }, inside: {}, fish4: { double: true, soft: 0.2 }, beast: { double: true, soft: 0.2, spec: 0.8 }, birds2: { double: true, soft: 0.3 }, goods: { double: true, soft: 0.2, spec: 0.8 }, kit2: { double: true, soft: 0.2 }, dress2: { double: true, soft: 0.2, spec: 0.6 }, fish5: { double: true, soft: 0.2 }, kit3: { double: true, soft: 0.2, spec: 0.8 }, kit4: { double: true, soft: 0.2, spec: 0.8 }, deep: { double: true, soft: 0.2, spec: 0.8 }, palm: LEAF }
const NEWER = { palm: 'palm', serpent: 'deep', tentacle: 'deep', jelly: 'deep' } // redrawn since: the older ones of the same name are passed over
export const CAST = ['marlow', 'ines', 'bram', 'yuki', 'tavi']
export const parts = {}, cast = {}, mats = {}

const fx = (g) => { // shader inputs every model needs: a tint and glow/sway
  const n = g.attributes.position.count
  g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(n * 3).fill(255), 3, true)); g.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(n * 2), 2, true)); return g
}
const at = import.meta.env.BASE_URL + 'models/', gl = new GLTFLoader(), tl = new THREE.TextureLoader()
const tex = (f, srgb) => tl.loadAsync(at + f).then((t) => { t.flipY = false; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t })
const shape = async (n) => { // the finished build ships .json, see vite.config.js
  if (import.meta.env.DEV) return gl.loadAsync(`${at}${n}.glb`)
  const r = await fetch(`${at}${n}.json`); if (!r.ok) throw new Error(`${n}: ${r.status}`)
  return gl.parseAsync(Uint8Array.from(atob((await r.json()).glb), (c) => c.charCodeAt(0)).buffer, '')
}
// the bake marks parts in the vertex colour: undo the colour curve to get the number back
const marks = (g, top) => { const col = g.attributes.color, out = new Uint8Array(g.attributes.position.count); if (col) for (let i = 0; i < out.length; i++) { const v = col.getX(i); out[i] = Math.round(top * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) } return out }

// Which points belong to the mouth, so it can open and close. The mouth, teeth and tongue are loose pieces low on the face; aMouth holds how high the upper lip is, 0 everywhere else
function lips(g) {
  const P = g.attributes.position, I = g.index, n = P.count, seen = new Map(), up = Int32Array.from({ length: n }, (_, i) => i), root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  for (let i = 0; i < n; i++) { if (P.getZ(i) < 0.19 || Math.abs(P.getX(i)) > 0.07) continue; const k = `${Math.round(P.getX(i) * 4000)},${Math.round(P.getY(i) * 4000)},${Math.round(P.getZ(i) * 4000)}`; if (seen.has(k)) up[root(i)] = root(seen.get(k)); else seen.set(k, i) }
  for (let i = 0; i < I.count; i += 3) { const a = root(I.getX(i)); up[root(I.getX(i + 1))] = a; up[root(I.getX(i + 2))] = a }
  const b = new Map(), out = new Float32Array(n); for (let i = 0; i < n; i++) { const r = root(i), q = b.get(r) || [9, -9, 9, -9, 9]; q[0] = Math.min(q[0], P.getX(i)); q[1] = Math.max(q[1], P.getX(i)); q[2] = Math.min(q[2], P.getY(i)); q[3] = Math.max(q[3], P.getY(i)); q[4] = Math.min(q[4], P.getZ(i)); b.set(r, q) }
  const mine = [...b].filter(([, q]) => Math.abs(q[0] + q[1]) < 0.03 && q[1] - q[0] > 0.04 && q[1] - q[0] < 0.125 && q[3] - q[2] < 0.085 && q[2] > 0.76 && q[3] < 0.96 && q[4] > 0.19), top = Math.max(0, ...mine.map(([, q]) => q[3])) - 0.012, ids = new Set(mine.map(([r]) => r)); for (let i = 0; i < n; i++) if (ids.has(root(i))) out[i] = top
  g.setAttribute('aMouth', new THREE.BufferAttribute(out, 1))
}

export async function load(progress, extra) {
  const names = [...Object.keys(SHEETS), ...CAST], total = names.length * 3 + extra.length; let done = 0
  const tick = (p) => p.then((x) => (progress(++done / total), x))
  await Promise.all([...extra.map((n) => tick(outfit(n))), ...names.map(async (n) => {
    const [g, c, b] = await Promise.all([tick(shape(n)), tick(tex(`${n}_c.webp`, true)), tick(tex(`${n}_n.webp`, false))])
    if (!SHEETS[n]) { mats[n] = model(c, b, { soft: 0.22, spec: 0.8, talk: true, wet: { value: new THREE.Vector2(0, 0) } }); mats[n] = own(mats[n], { uStroll: { value: new THREE.Vector3(0, 0, 0.24) } }, { STROLL: 1 }); g.scene.traverse((o) => { if (o.isSkinnedMesh) lips(o.geometry) }); cast[n] = g.scene; return }
    mats[n] = model(c, b, SHEETS[n]); if (SHEETS[n] === LEAF) mats[n + '*'] = model(c, b, { ...LEAF, tree: true })
    g.scene.updateMatrixWorld(true); g.scene.traverse((o) => {
      if (!o.isMesh) return
      const id = o.name.replace(/001$/, ''); if (NEWER[id] && NEWER[id] !== n) return
      const q = o.geometry; q.applyMatrix4(o.matrixWorld); if (n === 'deep') q.rotateY(Math.PI / 2); q.computeBoundingBox() // the monsters are drawn facing sideways, like the fish
      // parts that can be recoloured: 1 wall, 2 roof, 3 trim, 4 door or hull (hair on heads), 5 glows at night, 6 leaves
      parts[id] = { geo: q, cls: marks(q, 8), sheet: n, box: q.boundingBox }
    })
  })])
  // leaves are lit as one soft mass instead of as separate cards
  const v = new THREE.Vector3(), w = new THREE.Vector3()
  for (const k of ['leafy0', 'leafy1', 'pine', 'willow']) { const { geo, cls } = parts[k], P = geo.attributes.position, N = geo.attributes.normal; for (let i = 0; i < P.count; i++) if (cls[i] === 6) { v.fromBufferAttribute(P, i); k === 'pine' ? v.set(v.x, 0.5, v.z) : v.set(v.x, v.y - 2.3, v.z); w.fromBufferAttribute(N, i).lerp(v.normalize(), 0.62).normalize(); N.setXYZ(i, w.x, w.y, w.z) } }
}

// Clothes for players: loaded the first time somebody wears them. ref holds each part's own average colour, so it can be swapped for another.
const worn = {}
export function outfit(n) {
  return (worn[n] ??= (async () => {
    const [g, c, b] = await Promise.all([shape(n), tex(`${n}_c.webp`, true), tex(`${n}_n.webp`, false)]); let skin; g.scene.traverse((o) => { if (o.isSkinnedMesh) skin = o })
    lips(skin.geometry); const q = fx(skin.geometry), part = marks(q, 16), S = 256, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = S; x.drawImage(c.image, 0, 0, S, S)
    const px = x.getImageData(0, 0, S, S).data, sum = Array.from({ length: 8 }, () => [0, 0, 0, 0]), uv = q.attributes.uv
    for (let i = 0; i < part.length; i++) { const k = (Math.min(S - 1, Math.floor(uv.getY(i) * S)) * S + Math.min(S - 1, Math.floor(uv.getX(i) * S))) * 4, s = sum[part[i]]; for (let j = 0; j < 3; j++) s[j] += (px[k + j] / 255) ** 2.2; s[3]++ }
    q.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(part), 1)); q.deleteAttribute('color')
    return { scene: g.scene, map: c, nrm: b, ref: sum.map((s) => new THREE.Vector3(...s.slice(0, 3).map((v) => Math.max(0.004, v / (s[3] || 1))))) }
  })().catch((e) => { delete worn[n]; throw e }))
}
// a fish in the colours of another: hue is what to multiply by at the head and at the tail
export function dye(g, [a, b]) { const P = g.attributes.position, n = P.count, t = new Float32Array(n * 3); g.computeBoundingBox(); const q = g.boundingBox, X = q.max.x - q.min.x >= q.max.z - q.min.z, lo = X ? q.min.x : q.min.z, L = X ? q.max.x - lo : q.max.z - lo; for (let i = 0; i < n; i++) { const u = ((X ? P.getX(i) : P.getZ(i)) - lo) / L, k0 = X ? 1 - u : u, k = Math.min(1, Math.max(0, k0 * 1.5 - 0.25)); for (let j = 0; j < 3; j++) t[i * 3 + j] = b[j] + (a[j] - b[j]) * k } g.setAttribute('aTint', new THREE.BufferAttribute(t, 3)); return g }
export const cousins = (list) => { for (const f of list) if (f.like) parts[f.id] = { ...parts[f.like], hue: f.hue } }
// one model as its own mesh
export function one(name, tint) { const p = parts[name], g = fx(p.geo.clone()); if (p.hue) dye(g, p.hue); if (tint) paint(g.attributes.aTint.array, g.attributes.aFx.array, 0, p.cls, tint); else if (LIT.test(p.sheet)) p.cls.forEach((c, i) => { if (c === 5) g.attributes.aFx.array[i * 2] = 255 }); return new THREE.Mesh(g, mats[p.sheet]) }
const LIT = /^(fish|deep)/ // sea creatures whose lamps shine at night
export function paint(T, F, at, cls, tint) {
  for (let i = 0; i < cls.length; i++) { const c = cls[i], h = tint[c] ?? 0xffffff, j = (at + i) * 3; T[j] = h >> 16; T[j + 1] = (h >> 8) & 255; T[j + 2] = h & 255; F[(at + i) * 2] = c === 5 ? 255 : 0; F[(at + i) * 2 + 1] = c === 6 ? 255 : 0 }
}
export { fx }

// Loads the models made in Blender (art/game.py, art/more.py, art/rig.py). Each sheet is one .glb of many small models sharing two images.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { model } from './render.js'

const LEAF = { double: true, soft: 0.3, spec: 0.7 }
const SHEETS = { house: {}, quay: {}, wild: {}, nature: LEAF, land: LEAF, fish: { double: true, soft: 0.2 }, fish2: { double: true, soft: 0.2 }, fish3: { double: true, soft: 0.2 }, prize: { double: true, soft: 0.2, spec: 0.8 }, rod: {}, gear: {}, dress: { double: true, soft: 0.2, spec: 0.6 }, birds: { double: true, soft: 0.3 }, inside: {} }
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

export async function load(progress, extra) {
  const names = [...Object.keys(SHEETS), ...CAST], total = names.length * 3 + extra.length; let done = 0
  const tick = (p) => p.then((x) => (progress(++done / total), x))
  await Promise.all([...extra.map((n) => tick(outfit(n))), ...names.map(async (n) => {
    const [g, c, b] = await Promise.all([tick(shape(n)), tick(tex(`${n}_c.webp`, true)), tick(tex(`${n}_n.webp`, false))])
    if (!SHEETS[n]) { mats[n] = model(c, b, { soft: 0.22, spec: 0.8 }); cast[n] = g.scene; return }
    mats[n] = model(c, b, SHEETS[n]); if (SHEETS[n] === LEAF) mats[n + '*'] = model(c, b, { ...LEAF, tree: true })
    g.scene.updateMatrixWorld(true); g.scene.traverse((o) => {
      if (!o.isMesh) return
      const q = o.geometry; q.applyMatrix4(o.matrixWorld); q.computeBoundingBox()
      // parts that can be recoloured: 1 wall, 2 roof, 3 trim, 4 door or hull (hair on heads), 5 glows at night, 6 leaves
      parts[o.name.replace(/001$/, '')] = { geo: q, cls: marks(q, 8), sheet: n, box: q.boundingBox }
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
    const q = fx(skin.geometry), part = marks(q, 16), S = 256, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }); cv.width = cv.height = S; x.drawImage(c.image, 0, 0, S, S)
    const px = x.getImageData(0, 0, S, S).data, sum = Array.from({ length: 8 }, () => [0, 0, 0, 0]), uv = q.attributes.uv
    for (let i = 0; i < part.length; i++) { const k = (Math.min(S - 1, Math.floor(uv.getY(i) * S)) * S + Math.min(S - 1, Math.floor(uv.getX(i) * S))) * 4, s = sum[part[i]]; for (let j = 0; j < 3; j++) s[j] += (px[k + j] / 255) ** 2.2; s[3]++ }
    q.setAttribute('aPart', new THREE.BufferAttribute(Float32Array.from(part), 1)); q.deleteAttribute('color')
    return { scene: g.scene, map: c, nrm: b, ref: sum.map((s) => new THREE.Vector3(...s.slice(0, 3).map((v) => Math.max(0.004, v / (s[3] || 1))))) }
  })().catch((e) => { delete worn[n]; throw e }))
}
// one model as its own mesh
export function one(name, tint) { const p = parts[name], g = fx(p.geo.clone()); if (tint) paint(g.attributes.aTint.array, g.attributes.aFx.array, 0, p.cls, tint); return new THREE.Mesh(g, mats[p.sheet]) }
export function paint(T, F, at, cls, tint) {
  for (let i = 0; i < cls.length; i++) { const c = cls[i], h = tint[c] ?? 0xffffff, j = (at + i) * 3; T[j] = h >> 16; T[j + 1] = (h >> 8) & 255; T[j + 2] = h & 255; F[(at + i) * 2] = c === 5 ? 255 : 0; F[(at + i) * 2 + 1] = c === 6 ? 255 : 0 }
}
export { fx }

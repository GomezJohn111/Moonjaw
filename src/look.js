// How a player looks: every choice in the character editor, and the code that puts it on a body.
import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { model } from './render.js'
import { one, outfit } from './assets.js'
import { PAINTS } from './data.js'

const c = (s) => s.split(' ').map((h) => parseInt(h, 16))
// hood: hats and hairstyles do not fit under it, so the coat brings its own fringe
export const OUTFITS = [
  { id: 'you', name: 'Raincoat', hood: true, coat: 0xf2ae22, trim: 0xf4e8d2, boots: 0xc8342a },
  { id: 'wear_ines', name: 'Wool coat', coat: 0xf0644e, trim: 0xf6ead2, boots: 0x2c3a68, extra: 0x2c3a68, extraName: 'Scarf' },
  { id: 'wear_marlow', name: 'Captain', coat: 0x3f78a0, trim: 0x2c3a68, boots: 0x5a3a36 },
  { id: 'wear_bram', name: 'Forest coat', coat: 0x7a9a42, trim: 0xf0e6d0, boots: 0x6a4a36 },
  { id: 'wear_yuki', name: 'Parka', hood: true, coat: 0x8a68d0, trim: 0xf8f4ee, boots: 0xf2eee8 },
  { id: 'wear_tavi', name: 'Beach shirt', coat: 0x2fb8a0, trim: 0xfff2d8, boots: 0x9a6038, extra: 0xff9a48, extraName: 'Shorts', bare: true },
  // earned by finishing a collection (COLLECT in data.js): the same clothes in colours of their own
  { id: 'wear_marlow', name: 'Golden captain', dyed: true, set: 'harbor', coat: 0xe6a526, trim: 0xfff4dc, boots: 0x3a2230 },
  { id: 'wear_bram', name: 'Autumn coat', dyed: true, set: 'lake', coat: 0xb8401f, trim: 0xf0b838, boots: 0x4a2c22 },
  { id: 'wear_yuki', name: 'Aurora parka', hood: true, dyed: true, set: 'frost', coat: 0x1f7f86, trim: 0xa8f0d0, boots: 0x3a2f6a },
  { id: 'wear_tavi', name: 'Sunset shirt', dyed: true, set: 'tropic', coat: 0xf0607a, trim: 0xffd27a, boots: 0x6a3a5a, extra: 0x5a3a8a, extraName: 'Shorts', bare: true },
]
export const GENDERS = [{ id: 'girl', name: 'Girl' }, { id: 'boy', name: 'Boy' }, { id: 'neither', name: 'Neither' }]
export const HAIRS = [['short', 'Short'], ['spiky', 'Spiky'], ['curls', 'Curls'], ['bob', 'Bob'], ['long', 'Long'], ['braids', 'Braids'], ['pony', 'Ponytail'], ['buns', 'Buns']].map(([id, name]) => ({ id, name }))
export const HATS = [['', 'No hat'], ['cap', 'Captain cap'], ['beanie', 'Bobble hat'], ['slouch', 'Slouchy hat'], ['straw', 'Straw hat'], ['bucket', 'Bucket hat'], ['flowers', 'Flowers'], ['crown', 'Crown'], ['pirate', 'Pirate hat'], ['frog', 'Frog hat']].map(([id, name]) => ({ id, name }))
export const FACES = [['', 'Clean'], ['tache', 'Moustache'], ['beard', 'Beard'], ['both', 'Full beard']].map(([id, name]) => ({ id, name }))
export const COLOURS = {
  skin: c('ffe0c8 f8c8a0 e8ac7c c88458 9a6040 6e4028'), hair: c('2c2430 5a3626 8a4a2a c8803c ecc46c b8b0b0 d8503c 4a78b8 c868a8'),
  coat: c('f2ae22 e8573f b83a52 8a68d0 3f78a0 2f9a92 6f9a48 3a3f5c f0e6d6 e88fa8'), trim: c('f6ead2 2c3a68 c84a38 f0b838 4a8a7a 5a3a36 e8a0b8 8a98a8'), boots: c('c8342a 2c3a68 5a3a36 f0e8dc 4a8a5a e0a030 3a3440 b878b0'), hat: c('f6ead2 2c3a68 d85a34 f2c86a 4a9a8a b83a52 7a9a42 8a68d0 3a3440'),
}
export const DEFAULT = { gender: 'neither', outfit: 0, skin: 1, hair: 0, hairCol: 2, coat: -1, trim: -1, boots: -1, hat: 0, hatCol: 1, face: 0, glasses: 0, boat: 0 } // -1: the outfit's own colour
export const RANGE = { gender: 3, outfit: OUTFITS.length, skin: COLOURS.skin.length, hair: HAIRS.length, hairCol: COLOURS.hair.length, coat: COLOURS.coat.length, trim: COLOURS.trim.length, boots: COLOURS.boots.length, hat: HATS.length, hatCol: COLOURS.hat.length, face: FACES.length, glasses: 2, boat: PAINTS.length }
// things you have to earn first
export const locked = (k, i, save) => (k === 'hat' ? { crown: !save.extras.crown, pirate: !save.golds, frog: !save.sets.fen }[HATS[i].id] : k === 'outfit' ? OUTFITS[i].set && !save.sets[OUTFITS[i].set] : k === 'boat' ? PAINTS[i].set && !save.sets[PAINTS[i].set] : false) || false
export function tidy(l) { // anything from the network or an old save becomes a valid look
  const o = { ...DEFAULT }; if (!l || typeof l !== 'object') return o
  for (const k in DEFAULT) if (k === 'gender') { if (GENDERS.some((g) => g.id === l.gender)) o.gender = l.gender } else if (Number.isInteger(l[k]) && l[k] >= Math.min(0, DEFAULT[k]) && l[k] < RANGE[k]) o[k] = l[k]
  return o
}
const HAT2 = { cap: 0x2c3a68, beanie: 0xf6ead2, straw: 0xe87848, bucket: 0xf6ead2, flowers: 0xf8d060 }
const dark = (h, k) => new THREE.Color(h).multiplyScalar(k).getHex()

// Returns { rig, bones, mat } wearing `look`; the caller hangs it on a person.
export async function dress(look) {
  const o = OUTFITS[look.outfit], a = await outfit(o.id), rig = clone(a.scene), b = {}; let skin
  rig.traverse((q) => { if (q.isBone) b[q.name] = q; if (q.isSkinnedMesh) skin = q }); skin.frustumCulled = false
  const m = (skin.material = model(a.map, a.nrm, { soft: 0.22, spec: 0.8, dress: a.ref })), D = m.uniforms.uDress.value, col = new THREE.Color()
  const set = (i, h, keep) => { col.setHex(h, THREE.LinearSRGBColorSpace); D[i].set(col.r, col.g, col.b, keep) }
  const pick = (k) => (look[k] < 0 ? o[k] : COLOURS[k][look[k]]), hair = COLOURS.hair[look.hairCol]
  set(3, COLOURS.skin[look.skin], 0.85); set(4, hair, 0.2)
  if (o.dyed && look.trim < 0 && o.extra) set(7, o.extra, 0.15)
  if (look.coat >= 0 || o.dyed) set(1, pick('coat'), 0.15); if (look.trim >= 0 || o.dyed) { set(2, pick('trim'), 0.15); if (o.extra && look.trim >= 0) set(o.extraName === 'Scarf' ? 6 : 7, pick('trim'), 0.15) } if (look.boots >= 0 || o.dyed) set(5, pick('boots'), 0.15)
  // loose pieces ride on the head bone; they were modelled in body space, so undo the bone's own place
  const head = new THREE.Group(); b.head.updateWorldMatrix(true, false); head.position.copy(b.head.position).negate(); { let p = b.head.parent; while (p?.isBone) { head.position.sub(p.position); p = p.parent } } b.head.add(head)
  const add = (n, tint, into = head) => { const q = one(n, tint); into.add(q); return q }
  const hood = new THREE.Group(); hood.position.set(0, 0.93 - 1.0 * 0.865, 0.135); hood.scale.setScalar(0.865); head.add(hood) // a hooded face is a little smaller and further forward
  const on = o.hood ? hood : head
  if (!o.hood) {
    const H = HAIRS[look.hair].id, T = HATS[look.hat].id, hc = COLOURS.hat[look.hatCol]
    const h = add('h_' + H, { 4: hair }); if (T && T !== 'flowers' && T !== 'crown') h.scale.set(0.985, 1, 0.985)
    if (T) { add('t_' + T, { 1: hc, 2: T === 'slouch' ? dark(hc, 0.8) : HAT2[T] }); if (T !== 'flowers' && T !== 'crown') h.userData.hat = true }
  } else if (look.gender === 'girl' || HAIRS[look.hair].id === 'braids') add('hoodbraids', { 4: hair })
  if (look.gender === 'girl') add('lashes', undefined, on)
  const f = FACES[look.face].id; if (f === 'tache' || f === 'both') add('f_tache', { 4: hair }, on); if (f === 'beard' || f === 'both') add('f_beard', { 4: hair }, on)
  if (look.glasses) add('glasses', { 1: 0x3a3440 }, on)
  return { rig, b, skin, o, dispose() { m.dispose(); rig.traverse((q) => { if (q.isMesh && !q.isSkinnedMesh) q.geometry.dispose() }) } }
}

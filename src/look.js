// How a player looks: every choice in the character editor, and the code that puts it on a body.
import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { model, soaked } from './render.js'
import { one, outfit } from './assets.js'
import { PAINTS, RIGS, RODS } from './data.js'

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
  // from the shops
  { id: 'wear_ines', name: 'Rose coat', dyed: true, buy: 'rosecoat', coat: 0xf2a0b8, trim: 0xfff4ee, boots: 0x8a3a5a, extra: 0xb83a5a, extraName: 'Scarf' },
  { id: 'wear_marlow', name: 'Midnight captain', dyed: true, buy: 'nightcoat', coat: 0x24243c, trim: 0xe6b040, boots: 0x18161e },
  { id: 'wear_yuki', name: 'Fireproof parka', hood: true, dyed: true, buy: 'fireparka', coat: 0x3a2a30, trim: 0xff8a3a, boots: 0x5a1e1a },
]
export const GENDERS = [{ id: 'girl', name: 'Girl' }, { id: 'boy', name: 'Boy' }, { id: 'neither', name: 'Neither' }]
export const HAIRS = [['short', 'Short'], ['spiky', 'Spiky'], ['curls', 'Curls'], ['bob', 'Bob'], ['long', 'Long'], ['braids', 'Braids'], ['pony', 'Ponytail'], ['buns', 'Buns'], ['afro', 'Afro'], ['mohawk', 'Mohawk'], ['wavy', 'Wavy'], ['side', 'Swept over'], ['topknot', 'Top knot'], ['pixie', 'Pixie cut']].map(([id, name]) => ({ id, name }))
export const HATS = [['', 'No hat'], ['cap', 'Captain cap'], ['beanie', 'Bobble hat'], ['slouch', 'Slouchy hat'], ['straw', 'Straw hat'], ['bucket', 'Bucket hat'], ['flowers', 'Flowers'], ['crown', 'Crown'], ['pirate', 'Pirate hat'], ['frog', 'Frog hat'], ['witch', 'Witch hat'], ['snow', 'Snow hat'], ['phones', 'Headphones'], ['bow', 'Big bow'], ['chef', 'Chef hat'], ['sun', 'Sun hat', 'sunhat', 0xf2d890], ['miner', 'Miner helmet', 'minerhat', 0xf0b428], ['viking', 'Horned helmet', 'viking', 0xc8ccd8], ['shark', 'Shark hood', 'sharkhat', 0x6f8fa8], ['diver', 'Diving helmet', 'diverhat', 0xd8a040]].map(([id, name, buy, col]) => ({ id, name, buy, col }))
export const FACES = [['', 'Clean'], ['tache', 'Moustache'], ['beard', 'Beard'], ['both', 'Full beard']].map(([id, name]) => ({ id, name }))
export const WEARS = [['', 'Nothing extra'], ['skirt', 'Skirt'], ['cape', 'Cape'], ['backpack', 'Backpack'], ['floatie', 'Duck ring', 'floatie', 0xffd040]].map(([id, name, buy, col]) => ({ id, name, buy, col }))
export const COLOURS = {
  skin: c('ffe0c8 f8c8a0 e8ac7c c88458 9a6040 6e4028'), hair: c('2c2430 5a3626 8a4a2a c8803c ecc46c b8b0b0 d8503c 4a78b8 c868a8'),
  coat: c('f2ae22 e8573f b83a52 8a68d0 3f78a0 2f9a92 6f9a48 3a3f5c f0e6d6 e88fa8'), trim: c('f6ead2 2c3a68 c84a38 f0b838 4a8a7a 5a3a36 e8a0b8 8a98a8'), boots: c('c8342a 2c3a68 5a3a36 f0e8dc 4a8a5a e0a030 3a3440 b878b0'), hat: c('f6ead2 2c3a68 d85a34 f2c86a 4a9a8a b83a52 7a9a42 8a68d0 3a3440'),
}
export const DEFAULT = { gender: 'neither', outfit: 0, skin: 1, hair: 0, hairCol: 2, coat: -1, trim: -1, boots: -1, hat: 0, hatCol: 1, face: 0, glasses: 0, boat: 0, rod: 0, rig: 0, extra: 0, extraCol: 2 } // -1: the outfit's own colour
export const RANGE = { gender: 3, outfit: OUTFITS.length, skin: COLOURS.skin.length, hair: HAIRS.length, hairCol: COLOURS.hair.length, coat: COLOURS.coat.length, trim: COLOURS.trim.length, boots: COLOURS.boots.length, hat: HATS.length, hatCol: COLOURS.hat.length, face: FACES.length, glasses: 2, boat: PAINTS.length, rod: RODS.length, rig: RIGS.length, extra: WEARS.length, extraCol: COLOURS.coat.length }
// whole characters to start from
export const READY = [
  ['Captain', { gender: 'girl', outfit: 2, skin: 3, hair: 5, hairCol: 1, hat: 1, hatCol: 1 }], ['Explorer', { gender: 'girl', outfit: 3, skin: 1, hair: 10, hairCol: 2, hat: 4, hatCol: 3, extra: 3, extraCol: 5 }], ['Mermaid', { gender: 'girl', outfit: 5, skin: 4, hair: 4, hairCol: 7, hat: 6, extra: 1, extraCol: 5 }], ['Little witch', { gender: 'girl', outfit: 1, skin: 0, hair: 13, hairCol: 8, coat: 7, trim: 3, hat: 13, hatCol: 7, extra: 1, extraCol: 3 }],
  ['Skipper', { gender: 'boy', outfit: 2, skin: 2, hair: 0, hairCol: 0, face: 2, hat: 1, hatCol: 8 }], ['Surfer', { gender: 'boy', outfit: 5, skin: 3, hair: 11, hairCol: 4, coat: 4, trim: 3 }], ['Hero', { gender: 'boy', outfit: 1, skin: 5, hair: 8, hairCol: 0, coat: 1, trim: 0, extra: 2, extraCol: 4 }], ['Rebel', { gender: 'boy', outfit: 3, skin: 0, hair: 9, hairCol: 6, coat: 7, trim: 4, boots: 6 }],
]
// things you have to earn first
export const LISTS = { hat: HATS, hair: HAIRS, face: FACES, extra: WEARS, outfit: OUTFITS, rod: RODS, rig: RIGS, boat: PAINTS, gender: GENDERS, glasses: [{ name: 'No glasses' }, { name: 'Glasses' }] }
const EARN = { crown: [(s) => s.extras.crown, "Marlow's store sells it"], pirate: [(s) => s.golds, 'It lies in a golden chest under the sea'], frog: [(s) => s.sets.fen, 'Catch every kind of fish in Lantern Fen'], witch: [(s) => s.extras.witch, 'Find all seven hidden gnomes'], snow: [(s) => s.extras.snowhat, 'Squeeze something very large and yellow'] }
// null when you may use it, otherwise words for how to get it
export function locked(k, i, save) {
  const o = LISTS[k]?.[i]; if (!o) return null; if (k === 'hat' && EARN[o.id]) return EARN[o.id][0](save) ? null : EARN[o.id][1]
  if (o.set) return save.sets[o.set] ? null : 'Finish a collection to earn it. Press J and pick Collections'; if (o.buy) return save.extras[o.buy] ? null : 'A shop sells it'
  if (k === 'rod' && (o.rod || 0) > save.gear.rod) return 'Buy a better rod from Marlow first'; if (o.extra && (k === 'rod' || k === 'rig')) return save.extras[o.extra] ? null : `${o.how || 'A shop sells it'}`; return null
}
export function tidy(l) { // anything from the network or an old save becomes a valid look
  const o = { ...DEFAULT }; if (!l || typeof l !== 'object') return o
  for (const k in DEFAULT) if (k === 'gender') { if (GENDERS.some((g) => g.id === l.gender)) o.gender = l.gender } else if (Number.isInteger(l[k]) && l[k] >= (k === 'hatCol' || k === 'extraCol' ? -1 : Math.min(0, DEFAULT[k])) && l[k] < RANGE[k]) o[k] = l[k]
  return o
}
const HAT2 = { cap: 0x2c3a68, beanie: 0xf6ead2, straw: 0xe87848, bucket: 0xf6ead2, flowers: 0xf8d060, witch: 0xf0b838, snow: 0xf8f4ee, phones: 0x2c2a3a, bow: 0xf6ead2, chef: 0xf6ead2, sun: 0xc84a38, miner: 0x3a3440, viking: 0x8a5a3a, diver: 0x5a3a36 }
const LIGHT = ['flowers', 'crown', 'phones', 'bow'] // these sit on the hair without pressing it flat
const BIG = { afro: 1.4, curls: 1.12, spiky: 1.06, mohawk: 1.03 } // hair so big that light things have to sit further out
// hair under a hat is pressed flat, so nothing pokes through. all: the hat covers the whole head
function press(q, all) {
  const p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x / 0.305, (y - 1) / 0.29, (z + 0.035) / 0.315); if (l <= 1) continue; const k = all ? 1 : Math.min(1, Math.max(0, (y - 1) / 0.1)), s = 1 + (1 / l - 1) * k; p.setXYZ(i, x * s, 1 + (y - 1) * s, (z + 0.035) * s - 0.035) } p.needsUpdate = true
}
const dark = (h, k) => new THREE.Color(h).multiplyScalar(k).getHex()

// Returns { rig, bones, mat } wearing `look`; the caller hangs it on a person.
export async function dress(look) {
  const o = OUTFITS[look.outfit], a = await outfit(o.id), rig = clone(a.scene), b = {}; let skin
  rig.traverse((q) => { if (q.isBone) b[q.name] = q; if (q.isSkinnedMesh) skin = q }); skin.frustumCulled = false
  const m = (skin.material = model(a.map, a.nrm, { soft: 0.22, spec: 0.8, dress: a.ref, talk: true, wet: { value: new THREE.Vector2(0, 0) } })), D = m.uniforms.uDress.value, col = new THREE.Color()
  const set = (i, h, keep) => { col.setHex(h, THREE.LinearSRGBColorSpace); D[i].set(col.r, col.g, col.b, keep) }
  const pick = (k) => (look[k] < 0 ? o[k] : COLOURS[k][look[k]]), hair = COLOURS.hair[look.hairCol]
  set(3, COLOURS.skin[look.skin], 0.85); set(4, hair, 0.2)
  if (o.dyed && look.trim < 0 && o.extra) set(7, o.extra, 0.15)
  if (look.coat >= 0 || o.dyed) set(1, pick('coat'), 0.15); if (look.trim >= 0 || o.dyed) { set(2, pick('trim'), 0.15); if (o.extra && look.trim >= 0) set(o.extraName === 'Scarf' ? 6 : 7, pick('trim'), 0.15) } if (look.boots >= 0 || o.dyed) set(5, pick('boots'), 0.15)
  // loose pieces ride on the head bone; they were modelled in body space, so undo the bone's own place
  const head = new THREE.Group(); b.head.updateWorldMatrix(true, false); head.position.copy(b.head.position).negate(); { let p = b.head.parent; while (p?.isBone) { head.position.sub(p.position); p = p.parent } } b.head.add(head)
  const wet = m.uniforms.uWet, own = new Map(), add = (n, tint, into = head) => { const q = one(n, tint), u = q.material; if (!own.has(u)) own.set(u, soaked(u, wet)); q.material = own.get(u); into.add(q); return q }
  const hood = new THREE.Group(); hood.position.set(0, 0.93 - 1.0 * 0.865, 0.135); hood.scale.setScalar(0.865); head.add(hood) // a hooded face is a little smaller and further forward
  const on = o.hood ? hood : head
  if (!o.hood) {
    const H = HAIRS[look.hair].id, T = HATS[look.hat].id, hc = COLOURS.hat[look.hatCol] ?? HATS[look.hat].col ?? COLOURS.hat[1]
    const h = add('h_' + H, { 4: hair }); if (T && !LIGHT.includes(T)) press(h, T === 'diver' || T === 'shark')
    if (T) { const t = add('t_' + T, { 1: hc, 2: T === 'slouch' ? dark(hc, 0.8) : HAT2[T] }), k = LIGHT.includes(T) ? BIG[H] || 1 : 1; t.scale.setScalar(k); t.position.set(0, 1 - k, 0.035 * (k - 1)) }
  } else if (look.gender === 'girl' || HAIRS[look.hair].id === 'braids') add('hoodbraids', { 4: hair })
  if (look.gender === 'girl') add('lashes', undefined, on)
  const f = FACES[look.face].id; if (f === 'tache' || f === 'both') add('f_tache', { 4: hair }, on); if (f === 'beard' || f === 'both') add('f_beard', { 4: hair }, on)
  if (look.glasses) add('glasses', { 1: 0x3a3440 }, on)
  // things worn on the body: a skirt turns with the hips, a cape and a backpack with the chest
  const on2 = (bone) => { const g = new THREE.Group(); for (let p = bone; p?.isBone; p = p.parent) g.position.sub(p.position); bone.add(g); return g }, W = WEARS[look.extra || 0].id, wc = COLOURS.coat[look.extraCol ?? 0] ?? WEARS[look.extra || 0].col ?? COLOURS.coat[2]; let wear = null
  if (W) { wear = add(W, { 1: wc, 2: W === 'cape' ? 0xf0c040 : W === 'floatie' ? 0xf08030 : dark(wc, 0.7) }, on2(W === 'skirt' || W === 'floatie' ? b.body : b.chest)) }
  return { rig, b, skin, o, mat: m, wear, W, dispose() { m.dispose(); for (const u of own.values()) u.dispose(); skin.skeleton.dispose(); rig.traverse((q) => { if (q.isMesh && !q.isSkinnedMesh) q.geometry.dispose() }) } }
}

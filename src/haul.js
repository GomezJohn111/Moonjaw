// Now and then the hook brings up something that is not a fish: a boot, a locked box, or the next of Edda's letters.
import { R, angle, offset } from './geo.js'
import { P, persist, save } from './core.js'
import { ITEMS } from './data.js'
import { give, have } from './forage.js'
import { region } from './world.js'

export const LETTERS = [
  ['To whoever pulls this out of the water.', 'My name is Edda. I used to keep the light at the quay, and I have lost something rather important.', 'You fish. You can help. There will be more letters. Edda'],
  ['Letter two. I kept my savings in small boxes, and I threw them into the sea, where no thief would look.', 'Then I needed them. You see the problem. Edda'],
  ['Letter three. One brass key opens them all. I hid it well.', 'So well that I have started writing myself letters about where. Edda'],
  ['Letter four. It is not on the quay. I looked.', 'It is not in the lighthouse either, though I did find my glasses. Edda'],
  ['Letter five. It is coming back to me. Red leaves. Still water. The smell of smoke.', 'I was sitting down. Edda'],
  ['Letter six. The campfire at Maple Mirror!', 'I buried it beside the stones. Take the key, and keep whatever is in the boxes.', 'I have taken up painting, and I am much happier. Edda'],
]
export const spot = () => offset(region.lake.dir, 5.6, 12.6)
export const hidden = () => save.letters >= LETTERS.length && !have('brasskey')
export const near = () => hidden() && !P.boat && !P.swim && angle(spot(), P.dir) * R < 2.2
// does this bite bring up something odd? The longer it has been, the likelier
export function roll() { save.dry = (save.dry || 0) + 1; if (Math.random() > Math.min(0.12, 0.012 + save.dry * 0.0035)) return ''; save.dry = 0; const n = Math.random(); return save.letters < LETTERS.length && n < 0.5 ? 'letter' : n < 0.76 ? 'box' : 'boot' }
const BOOT = ['An old boot. Something was living in it:', 'One left boot. Its owner is hopping about somewhere. Inside:', 'A boot, size nine. Somebody kept things in it:']
// returns { toast } for a short line, or { card, read } for something to look at
export function landed(what) {
  save.hauls = (save.hauls || 0) + 1
  if (what === 'boot') { const l = ['worm', 'worm', 'seaglass', 'driftwood', 'shroom', 'feather', 'clover', 'pearl'], id = l[Math.floor(Math.random() * l.length)], n = id === 'worm' ? 4 : 1; give(id, n); return { toast: `${BOOT[Math.floor(Math.random() * BOOT.length)]} ${n > 1 ? `${n} worms` : ITEMS[id].name.toLowerCase()}` } }
  if (what === 'box') { const first = !have('lockbox') && !save.boxes; give('lockbox'); persist(); return first ? { card: { over: 'You pulled up', name: 'A locked box', note: `It is heavy, and it rattles. ${have('brasskey') ? 'You have the key. Open it from your bag.' : 'It needs a small brass key. Keep it in your bag for now.'}`, pic: 'lockbox' } } : { toast: `Another locked box${have('brasskey') ? '. Open it from your bag' : ''}` } }
  const i = save.letters++; if (!have('letters')) give('letters'); persist(); return { read: LETTERS[i], card: { over: `Edda's letters, ${i + 1} of ${LETTERS.length}`, name: 'A letter in a bottle', note: 'It is dry inside. The ink has only run a little.', pic: 'letters' } }
}
export function unlockBox() { // returns what was inside
  save.boxes = (save.boxes || 0) + 1; const c = 90 + Math.floor(Math.random() * 130), id = ['pearl', 'starpiece', 'goldbait', 'icecrystal', 'emberstone'][Math.floor(Math.random() * 5)], n = id === 'goldbait' ? 2 : 1; save.coins += c; give(id, n); return `Inside: ${c} coins and ${n > 1 ? '2 honeyed pearls' : ITEMS[id].name.toLowerCase()}`
}

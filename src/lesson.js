// The first lesson: how to fish, and who is who on the quay. It lives in the note under the map, so nothing new covers the screen.
import { R, angle, offset } from './geo.js'
import { G, P, save, veteran } from './core.js'
import { touch } from './ui.js'
import { region } from './world.js'
import { ITEMS } from './data.js'

const JETTY = offset(region.harbor.dir, 1.5, 22.6), STEPS = 5
export const lesson = { on: false }
const E = () => (touch ? 'the big button' : 'E'), hold = () => (touch ? 'Hold the big button' : 'Hold E'), sides = () => (touch ? 'Push the left stick' : 'Press A or D')
export const begun = () => { if (save.lesson == null) save.lesson = veteran() ? 'done' : 0; lesson.on = typeof save.lesson === 'number' }
export const again = () => { save.lesson = 0; lesson.on = true }
export const quit = () => { save.lesson = 'done'; lesson.on = false }
const next = (n) => { if (!lesson.on || save.lesson !== n) return false; save.lesson = n + 1; if (save.lesson >= STEPS) quit(); return true }
// what just happened. Returns true when that finished a step
export const met = (id) => (id === 'ines' ? next(0) : id === 'marlow' ? next(3) : id === 'pip' ? next(4) : false)
export const landed = () => next(save.lesson === 1 ? 1 : 2)
export const teaching = () => (lesson.on && (save.lesson === 1 || save.lesson === 2) ? save.lesson : 0) // the two lesson fish: the first is gentle, the second jumps and pulls sideways
export const way = (npcs) => { const who = { 0: 'ines', 3: 'marlow', 4: 'pip' }[save.lesson]; return who ? npcs.find((n) => n.id === who).dir : JETTY }
const cast = (canFish, full) => {
  const m = G.mode, F = G.fight, two = save.lesson === 2
  if (m === 'charge') return 'Let go to throw. The longer you hold, the further it flies'
  if (m === 'fly' || m === 'wait') return `Wait for the float. Small dips are only nibbles. Do not press yet`
  if (m === 'bite') return `Now! Press ${E()}`
  if (m === 'reel' && F) {
    if (F.leap > 0) return 'It jumps! Let go at once'; if (F.run) return 'It is pulling. Let go, or the line snaps'
    if (two && Math.abs(F.lat) > 0.3) return `It drifts to the side. ${sides()} to steer it back to the middle`
    return `${hold()} to reel. Keep the marker in the green`
  }
  if (canFish && !(save.items[save.bait] > 0)) return Object.keys(ITEMS).some((k) => ITEMS[k].bait && save.items[k] > 0) ? `No bait, no bite. ${touch ? 'Press the red button at the bottom' : 'Press X'} to put a worm on your hook` : `You have no bait. Stand on dry ground, face some water and ${touch ? 'press Dig' : 'press E'} to dig for worms`
  if (canFish && full) return 'Your bag is full. Marlow buys fish: sell some first, then come back'
  if (canFish) return `${two ? 'One more. This one jumps: let go the moment it does. ' : ''}${hold()}, then let go to cast`
  return angle(P.dir, JETTY) * R < 9 ? 'Turn to face the water' : 'Follow the arrow to the end of the jetty'
}
// the card that opens a step: a title, one line of what to do, and what to press
const CARDS = () => {
  const e = touch ? 'Big button' : 'E', hold = touch ? 'Hold it' : 'Hold E'
  return [
    ['Say hello to Ines', 'Follow the red arrow under the map. Ines is waiting on the quay.', [touch ? ['Left thumb', 'Walk'] : ['W A S D', 'Walk'], touch ? ['Right thumb', 'Look around'] : ['Drag', 'Look around'], [e, 'Talk to people']]],
    ['Catch a fish', 'Go to the end of the jetty and face the water.', [[hold, 'Let go to throw your line'], [touch ? 'Tap it' : 'Press E', 'As soon as the float goes right under'], [hold, 'Reel it in. Let go when the fish pulls']]],
    ['Catch one that fights', 'This one jumps and swims to the side.', [['Let go', 'At once, when it jumps'], [touch ? 'Left stick' : 'A or D', 'Steer it back to the middle'], ['Green', 'Keep the marker there while you reel']]],
    ['Sell your catch', 'Follow the red arrow to Marlow. Marlow buys fish.', [[e, 'Talk, then sell what you caught'], ['Coins', 'Buy a better rod, line and bag']]],
    ['Meet Pip', 'One last stop. Pip knows where everything is.', [[e, 'Say hello, and the tutorial is done']]],
  ]
}
export const card = () => { const [title, words, keys] = CARDS()[save.lesson]; return { title, words, keys, n: save.lesson + 1, of: STEPS } }
export function note(canFish, full) { // the title and the words for the note
  const n = save.lesson, walk = touch ? 'Left thumb walks, right thumb looks' : 'W A S D to walk, drag to look', talk = `press ${E()} to talk`
  return n === 0 ? ['Say hello to Ines', `${walk}. Follow the arrow and ${talk}`] : n === 1 ? ['Catch a fish', cast(canFish, full)] : n === 2 ? ['Catch one that fights', cast(canFish, full)] : n === 3 ? ['Sell your catch', `Marlow buys fish and sells better gear. Go and ${talk}`] : ['Meet Pip', `Pip knows where everything is. Go and ${talk}`]
}

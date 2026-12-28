// The story of Old Moonjaw, told in eight chapters. Every chapter has a few favours to do and opens up something new.
import { ll, offset } from './geo.js'
import { U } from './render.js'
import { save } from './core.js'
import { FISH, ITEMS, PEOPLE } from './data.js'
import { region } from './world.js'
import { give, have } from './forage.js'

// who: the neighbour you do it for. need: what counts (fish: this kind, at: from there, rare: this rare or better, night; item: hand these over; made: put together under Craft; chest). None: just a talk.
// ask, wait, done: what they say. pay: coins. open: what you may do from now on (see OPEN). gift: things to keep
const T = (who, title, task, need, count, pay, ask, wait, done, more) => ({ who, title, task, need, count, pay, ask, wait, done, ...more })
export const CHAPTERS = [
  { name: 'A quiet quay', at: 'harbor', tasks: [
    T('ines', 'Three for Ines', 'Catch any 3 fish', { any: 1 }, 3, 45,
      ['New here? Lovely. I am Ines, and I will teach you to fish.', 'Take these worms. No bait, no bite.', 'Bring in three of anything and I will pay you for them properly.'],
      ['Three fish. Any fish. I am not picky.'], ['Look at you! A proper angler.', 'You have earned more than coins, so I would like to lend you my rowing boat. It only needs a little mending.', 'Ask Marlow about that. And hurry: Marlow has been staring at the water all day, and it is making me nervous.']),
    T('marlow', 'Something is missing', 'Pick up 2 pieces of driftwood near the shore', { item: 'driftwood' }, 2, 30,
      ['Look at the sea tonight. Look properly. The moon is up there. Now find it in the water.', 'You cannot. I have sold fish here for thirty years and the moon was always in the water. Since last night it is gone.', 'You will want that rowing boat, I think. Bring me two pieces of driftwood from the shore and I will mend it.'],
      ['Two pieces of driftwood. They wash up all around the island, and they sparkle a little.'], ['That will do. Listen to that: not one drop comes in.', 'The boat is yours to use. All the rowing boats are. Tell people Marlow said so.', 'Now go and see Bram at Maple Mirror. That lake is the best mirror on the planet. If the moon is missing there too, we have a problem.'], { open: 'boat' }),
  ] },
  { name: 'The lake with no face', at: 'lake', tasks: [
    T('bram', 'The red one', 'Catch a Maple Carp at Maple Mirror, by day', { fish: 'carp' }, 1, 70,
      ['Shh. Look down. What do you see? Exactly. No trees, no sky, no you.', 'Maple Mirror does not mirror anything any more. The red carp was awake that night. It saw what happened.', 'It only shows itself in daylight. I have named it, so I cannot catch it. Could you?'],
      ['Daylight. Red. About yea big. Do not tell it I said hello.'], ['There it is. Look at its eyes: something huge swam by, and it is still staring.', 'We need the ones that hide deeper, and they do not come for a worm. I will teach you to make better bait.']),
    T('bram', 'Something better than worms', 'Pick up 2 acorns around Maple Mirror', { item: 'acorn' }, 2, 20,
      ['First, two acorns. They lie under the maples.'], ['Two acorns, please. The squirrels do not count as a shop.'], ['Good ones. Now, acorns and berries make acorn dough. Fish cannot say no to it.', 'Keep these, you will need them. You will find Craft in your bag from now on.'], { open: 'craft', gift: { acorn: 2, berries: 2 } }),
    T('bram', 'Biscuit for fish', 'Make acorn dough, under Craft in your bag', { made: 'dough' }, 1, 25,
      ['Go on, try it. Open your bag, choose Craft, and make some acorn dough.'], ['Your bag, then Craft, then acorn dough. It smells of biscuits.'], ['Smell that! I had to stop myself.']),
    T('bram', 'The ones that saw it', 'Catch 2 uncommon fish or better at Maple Mirror', { at: 'lake', rare: 1 }, 2, 80,
      ['Put the dough on your hook and catch me two of the shy ones. The uncommon ones.'], ['Two uncommon fish from this lake. A long throw helps, and so does good bait.'], ['They were all facing the same way: south, out to sea.', 'Opal lives down there, at Willow Fen. Opal has frogs, and frogs hear everything. You will need a boat.']),
  ] },
  { name: 'When the frogs went quiet', at: 'fen', tasks: [
    T('opal', 'A light in the fen', 'Pick up 3 glowing mushrooms at Willow Fen', { item: 'shroom' }, 3, 40,
      ['Hear that? No? That is the trouble. The frogs have stopped singing.', 'Three nights ago something enormous went through the deep water here, and they have not made a sound since.', 'Bring me three glowing mushrooms, and I will light up the water and see what is still down there.'],
      ['Three glowing mushrooms. They grow where it is dampest.'], ['Lovely, and very bright. Oh! There is something in there. Long. Lots of teeth.']),
    T('opal', 'What frightens the frogs', 'Catch a gar at Willow Fen, by day', { fish: 'gar' }, 1, 90,
      ['It is a gar. It came in with the big one and it never left. It hunts by day.', 'Could you take it away? The frogs voted. It was unanimous.'], ['Long nose, bad temper, daytime. Let go when it runs.'], ['The frogs say thank you. Listen, one of them is trying a note.', 'And look, there is silver on its teeth. Moon silver. So that is where the moon went: something swallowed it.']),
    T('opal', 'Moonsilver', 'Catch 3 more fish at Willow Fen', { at: 'fen' }, 3, 60,
      ['Give me the silver and bring me three more fish. They have all been swimming in it.', 'I want to try something.'], ['Three fish from the fen. Any kind.'], ['There. A rod with moon silver in it. An ordinary rod breaks when a legend pulls on it. This one will not.', 'It goes on your list of rods, in your bag. With it you can fish for the great old ones.', 'The frogs remember a name now: Moonjaw. Ask Yuki at Frostcap. Yuki draws everything.'], { open: 'moonrod', gift: { x_moonrod: 1 } }),
  ] },
  { name: 'A drawing in the snow', at: 'frost', tasks: [
    T('yuki', 'Cold case', 'Catch an Icicle Pike at Frostcap, by day', { fish: 'pike' }, 1, 110,
      ['Oh! A person. I have been practising conversations with the snowman.', 'Moonjaw? Yes. I saw it. I drew the way it swam, and I put the drawing in my good glove.', 'Then an Icicle Pike took the glove. I want a word with it.'], ['The pike bites by day. It pulls hard, so let go when it runs and do not rush.'], ['My glove! And the drawing is still in it. Wet, but still in it.']),
    T('yuki', 'Drying a drawing', 'Pick up 2 feathers at Frostcap or Maple Mirror', { item: 'feather' }, 2, 30,
      ['Paper this wet has to be patted, not rubbed. Could you find me two feathers?'], ['Two feathers. The birds leave them lying about.'], ['Pat, pat, pat. There. You can see it going round the ice and back again, twice.']),
    T('yuki', 'Under the ice', 'Catch a rare fish or better at Frostcap', { at: 'frost', rare: 2 }, 1, 120,
      ['It swam round and round one place. Something there is worth looking at. Catch a rare one for me, and we will see what they are all eating.'], ['A rare fish from Frostcap. Good bait and a long throw. I believe in you, and so does the snowman.'], ['Moonlight. Little crumbs of it. Moonjaw is a messy eater.', 'It went south, to warm water, and it is fast. You will never catch up in a rowing boat.', 'Take one of the quick ones. I have written to everybody who owns one. Then find Tavi, at Coral Shallows.'], { open: 'fast' }),
  ] },
  { name: 'Leave a light on', at: 'tropic', tasks: [
    T('tavi', 'A broken lamp', 'Pick up 3 pieces of sea glass at Coral Shallows', { item: 'seaglass' }, 3, 40,
      ['You are looking for a fish that ate the moon? Best news I have had all week.', 'It passed right here and my lamp went out. Pop. So I had an idea. Not a good idea. A big idea.', 'If it likes light, we build a light. First I need glass. Three pieces.'], ['Sea glass, three pieces. The beach is full of it. Mind your feet.'], ['Perfect. The lamp is ready. It only needs something to shine.']),
    T('tavi', 'Leave a light on', 'Catch a Lantern Grouper at Coral Shallows, by night', { fish: 'lantern' }, 1, 150,
      ['There is a grouper that glows. It comes up at night.'], ['Wait for dark. Or take a boat and chase the night round the planet.'], ['Brighter than the lamp ever was! I will put it in the lagoon, where it can heckle me.', 'Did you see that? Something answered. Far out, and very deep.', 'Here, my old flippers and a breathing reed. If you want to know the deep, go and look at it.'], { open: 'dive', gift: { g_fins: 1, g_tank: 1 } }),
    T('tavi', 'Look at it yourself', 'Dive and open a sunken chest', { chest: 1 }, 1, 80,
      ['Try them out. There is always a chest or two on the sea bed. Dive down and open one.'], ['Swim out, dive, and look for the bubbles. Come up before you run out of air.'], ['What is it like down there? Dark? I knew it.', 'You are going to need a stronger line. No rope on this planet holds a moon.', 'Cole might be able to make one. Cole lives beside a volcano and thinks that is normal.']),
  ] },
  { name: 'A line of fire', at: 'ember', tasks: [
    T('cole', 'Fuel', 'Pick up 2 ember stones on Ember Isle', { item: 'emberstone' }, 2, 50,
      ['A line that can hold the moon. Ha! Finally, somebody asks me for something interesting.', 'It has to be forged hotter than my fire goes. Bring me two ember stones to start with. They lie about on the slopes.'], ['Two ember stones. They are only a little bit on fire.'], ['Beautiful. Still warm. But it is not enough. I need something that lives in the heat.', 'Take this obsidian rod. It is the only one that will not burn in the crater.'], { open: 'lava', gift: { x_lavarod: 1 } }),
    T('cole', 'Something from the crater', 'Catch a fish in the lava, with the obsidian rod', { at: 'lava' }, 1, 160,
      ['Climb up, stand on the rim, and fish in the lava. Choose the obsidian rod in your bag first.', 'Yes, there are fish in there. No, I do not know how either.'], ['Up the mountain, on the rim, with the obsidian rod. Do not fall in.'], ['Look at that glow! That goes straight into the fire.']),
    T('cole', 'The last bit', 'Find a pearl, on the sea bed or in a chest', { item: 'pearl' }, 1, 60,
      ['One thing left. A line this hot needs something cool in the middle, or it goes brittle. A pearl.'], ['A pearl. They lie on the sea bed near every island. Marlow never sells any, I asked.'], ['Done. I call it Moonthread. If this breaks, I will eat my hammer.', 'Now you have the rod and the line. What you do not have is a plan.', 'Go to Little Haven. They have been building something there ever since they heard about you.'], { gift: { g_line: 3 } }),
  ] },
  { name: 'The whole town helps', at: 'town', tasks: [
    T('nell', 'Planks', 'Pick up 4 pieces of driftwood', { item: 'driftwood' }, 4, 60,
      ['There you are! We are building you a boat. A big one, with a roof, so you can wait for that fish as long as it takes.', 'I am four planks short. Driftwood is fine. Driftwood is better, it already knows the sea.'], ['Four pieces of driftwood. The shores here and at the quay are full of it.'], ['That is the roof done. Basil wants to see you about supper. Everybody is hungry.']),
    T('basil', 'Supper for everybody', 'Catch 4 uncommon fish or better', { rare: 1 }, 4, 90,
      ['A whole town is hammering, and a whole town has to eat.', 'Four good fish. Uncommon, at least. I have standards.'], ['Four uncommon fish, from anywhere. The soup is already offended.'], ['Now that is a supper. The first bowl is yours.', 'Juniper has been thinking about bait for a fish that eats moons. It involves honey.']),
    T('juniper', 'Bait for a legend', 'Make a honeyed pearl, under Craft', { made: 'goldbait' }, 1, 80,
      ['What do you give a fish that has swallowed the moon? Something round and shiny.', 'Honey and a pearl. Put them together under Craft. Here is the honey, the pearl is up to you.'], ['Honey and a pearl, under Craft in your bag.'], ['It looks like a very small moon. It will do.', 'Nell has something to show you. Act surprised.'], { early: { honey: 1 } }),
    T('nell', 'Your own front door', 'Talk to Nell', null, 0, 100,
      ['It is finished! Your houseboat. Choose it under Menu, Your boat, and any boat you steer becomes one. Fish bite sooner around it. They are nosy.', 'And one more thing. We had a meeting, and the cottage at the back is yours. Any of the doors will do, they all lead home.', 'Now go and see Marlow. Tonight is the night.'], [], [], { open: 'house', gift: { x_houserig: 1 } }),
  ] },
  { name: 'Old Moonjaw', at: 'harbor', tasks: [
    T('marlow', 'Old Moonjaw', 'Fish at the moon marks off Pelican Quay, by night, with the moonsilver rod', { fish: 'moonjaw' }, 1, 300,
      ['You have the rod, the line and the bait. Well. I have never been so proud of a customer.', 'It comes back every night to the place where it took the moon. Out there, off the end of the jetty. We have put out lanterns.', 'Go after dark. Take friends, if you have some. And when it runs, let it run.'],
      ['After dark, by the lanterns off the jetty. Moonsilver rod. Good bait. You can do this.'], ['The moon is back in the water. I looked for an hour. I may have cried. Do not tell Ines.', 'You let it go, did you? Good. A sea needs a legend in it.', 'From now on you may see fish that shine like moonlight, on any night. They were there too, and some of it stuck to them.', 'Everybody has harder favours for you now. That is what you get for being good at something.']),
  ] },
]
const OPEN = { boat: 'You may use the boats after you have helped Ines and Marlow at Pelican Quay', craft: 'Bram at Maple Mirror will teach you this', fast: 'That one is too quick for a beginner. Yuki at Frostcap can put in a word for you', dive: 'Tavi at Coral Shallows will get you started with this', lava: 'Cole keeps that for later. Help with the line of fire first', moonrod: 'Opal has to find the silver first', house: 'The cottage is not ready yet. The people of Little Haven will tell you when it is' }
export const MOONPATH = ll(-17, 3) // where Old Moonjaw comes back to
const S = () => save.story, chapter = () => CHAPTERS[S()?.c], task = () => chapter()?.tasks[S().k] || null
export const tale = {
  begin(veteran) { // people who played before there was a story keep everything they could do already
    if (!save.open) save.open = veteran ? { all: 1 } : {}; if (!save.story) save.story = { c: veteran && save.quests.ines?.s === 'done' ? 1 : 0, k: 0, s: 'new', n: 0 }
    if (veteran && Object.keys(save.log).some((id) => FISH.find((f) => f.id === id)?.rare === 4)) save.extras.moonrod = true; tale.moon()
  },
  open: (k) => !!(save.open?.all || save.open?.[k]), why: (k) => OPEN[k],
  done: () => (S()?.c ?? 0) >= CHAPTERS.length, task, chapter, number: () => (S()?.c ?? 0) + 1,
  moon() { const s = S(); U.uMoon.value = !s || tale.done() || (s.c === 0 && s.k === 0) || (s.c === 7 && s.s === 'ready') ? 1 : 0 }, // is there a moon in the water?
  finale: () => S()?.c === 7 && S().s === 'on',
  wants: (id) => { const t = task(); return !!t && t.who === id && (S().s === 'new' || tale.ready()) },
  ready() { const s = S(), t = task(); if (!t || s.s === 'new') return false; if (t.need?.item) return have(t.need.item) >= t.count; return s.s === 'ready' },
  // what the note under the map says
  note(names) {
    const s = S(), t = task(); if (!t) return null; if (s.s === 'new') return [`See ${names(t.who)}`, region[PEOPLE.find((p) => p.id === t.who).region].name]
    if (tale.ready()) return [`Back to ${names(t.who)}`, t.title]; const n = t.need?.item ? Math.min(have(t.need.item), t.count) : s.n; return [t.title, t.task + (t.count > 1 ? `, ${n} of ${t.count}` : '')]
  },
  target(npcs) { // where the arrow leads
    const s = S(), t = task(), who = t && npcs.find((n) => n.id === t.who); if (!t) return null; if (s.s === 'new' || tale.ready()) return who.dir; const q = t.need
    if (q.fish === 'moonjaw') return MOONPATH; if (q.any) return offset(region.harbor.dir, 1.5, 20); if (q.at === 'lava') return region.ember.dir; if (q.at && region[q.at]) return region[q.at].dir; if (q.fish) return region[FISH.find((f) => f.id === q.fish).at].dir
    return q.item && q.item !== 'pearl' ? region[chapter().at].dir : null
  },
  // something happened: { t: 'fish', f } , { t: 'made', id } or { t: 'chest' }. True when that was the last one needed
  event(e) {
    const s = S(), t = task(), q = t?.need; if (!q || s.s !== 'on') return false
    const ok = e.t === 'fish' ? (q.any || (q.fish ? q.fish === e.f.id : (q.at || q.rare) && (!q.at || e.f.at === q.at) && e.f.rare >= (q.rare || 0))) : e.t === 'made' ? q.made === e.id : e.t === 'chest' ? !!q.chest : false
    if (!ok) return false; if (++s.n >= t.count) s.s = 'ready'; return s.s === 'ready'
  },
  keen: (f) => { const q = S()?.s === 'on' && task()?.need; return !!q && q.fish === f.id }, // the fish somebody asked for bites far more often
  // you speak to somebody. Returns what they say and what happens afterwards, or null when the story has nothing for them
  hear(id, busy) { // busy: this one also runs a shop or the like, which must stay open while you are still looking
    const s = S(), t = task(); if (!t || t.who !== id || (busy && s.s !== 'new' && !tale.ready())) return null
    if (s.s === 'new') { const last = !t.need; return { lines: t.ask, after: () => { if (t.early) hand(t.early); if (last) return next(t); s.s = 'on'; s.n = 0; return { on: t } } } }
    if (!tale.ready()) return { lines: t.wait, after: () => ({}) }
    const T2 = CHAPTERS[s.c].tasks[s.k + 1], same = T2?.who === id && T2.need // the same person goes straight on to the next favour
    return { lines: same ? [...t.done, ...T2.ask] : t.done, after: () => { if (t.need?.item) { save.items[t.need.item] -= t.count; if (save.items[t.need.item] <= 0) delete save.items[t.need.item] } const r = next(t); if (same) { if (T2.early) hand(T2.early); s.s = 'on'; s.n = 0; r.on = T2 } return r } }
  },
  skip() { const s = S(); if (s.c > 0) return; Object.assign(s, { c: 1, k: 0, s: 'new', n: 0 }); (save.open ??= {}).boat = 1; tale.moon() },
}
function hand(g) { // x_: a thing to wear or fit, g_: gear up to this level, anything else goes in the bag
  const out = []; for (const k in g) if (k.startsWith('x_')) save.extras[k.slice(2)] = true; else if (k.startsWith('g_')) save.gear[k.slice(2)] = Math.max(save.gear[k.slice(2)] || 0, g[k]); else { give(k, g[k]); out.push(`${g[k]} ${ITEMS[k].name.toLowerCase()}`) } return out
}
function next(t) { // this favour is done: pay, open what it opens, and turn the page
  const s = S(), at = s.c; save.coins += t.pay; if (t.gift) hand(t.gift); if (t.open) (save.open ??= {})[t.open] = 1; s.k++; s.s = 'new'; s.n = 0; if (s.k >= CHAPTERS[at].tasks.length) { s.c++; s.k = 0 } tale.moon()
  return { paid: t.pay, title: t.title, open: t.open, turned: s.c !== at ? at + 1 : 0, over: tale.done() }
}
export const OPENED = { boat: ['You can use the boats', 'Step up to one and press the boat button'], craft: ['You can make bait', 'Open your bag and choose Craft'], moonrod: ['The moonsilver rod', 'It holds legendary fish. Choose it in your bag'], fast: ['You can use the fast boats', 'Look for the ones with a sail, a dragon or a gold hull'], dive: ['Flippers and a breathing reed', 'You swim faster and stay under longer. Shops sell better ones now'], lava: ['The obsidian rod', 'It can fish in the crater. Choose it in your bag'], house: ['A cottage and a houseboat', 'The cottage is at the back of Little Haven. The houseboat is under Menu, Your boat'] }

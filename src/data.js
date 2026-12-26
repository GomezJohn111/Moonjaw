// All tunable content lives here: regions, fish, birds, shop, people. The server reads it too.
export const DAY = 600 // seconds for the sun to go once round
export const REGIONS = [
  { id: 'harbor', name: 'Pelican Quay', lat: 0, lon: 0, r: 0.3, grass: 0xa8b85a, grass2: 0x7c9c44 },
  { id: 'lake', name: 'Maple Mirror', lat: 38, lon: 50, r: 0.32, grass: 0xd8ac50, grass2: 0xb88440 },
  { id: 'frost', name: 'Frostcap', lat: 10, lon: 112, r: 0.34, grass: 0xf0f3f5, grass2: 0xd5e2ea },
  { id: 'tropic', name: 'Coral Shallows', lat: -35, lon: -55, r: 0.3, grass: 0x92b858, grass2: 0x66a050 },
  { id: 'fen', name: 'Willow Fen', lat: -40, lon: 40, r: 0.32, grass: 0x8a9a4a, grass2: 0x5f7a3c },
  { id: 'ember', name: 'Ember Isle', lat: 30, lon: -95, r: 0.32, grass: 0x8a7a50, grass2: 0x6a5a40 },
]
export const OPEN = { id: 'open', name: 'Open Water' } // everywhere far from land: boats only
// Small stretches of water with fish of their own, on top of the usual ones. ll: degrees north and east; on: metres from the middle of an island; r: how far they reach
const DROP = [-77, 156] // the middle of the Long Drop. Keep it 60 m or more from land: its storm reaches 57 m
export const WATERS = [
  { id: 'wreck', name: 'The Old Wreck', ll: [22, -34], r: 24, hint: 'The sunken ship between the quay and Ember Isle' },
  { id: 'trench', name: 'The Long Drop', ll: DROP, r: 26, hint: 'The deepest water there is, in the open sea at the bottom of the world' },
  { id: 'ice', name: 'The Ice Hole', on: ['frost', -4.2, 4.2], r: 6.5, hint: "The round pond beside Yuki's cabin" },
  { id: 'maple', name: 'Maple Deep', on: ['lake', -6, -14], r: 12, hint: 'The dark end of the lake at Maple Mirror' },
  { id: 'lava', name: 'The Crater', on: ['ember', 0, 0], r: 3.3, hint: 'The lava on top of Ember Isle. Only the obsidian rod can go in' },
]
// Places that bite back. Red flags float round the edge of each
export const DANGERS = [
  { id: 'serpent', kind: 'serpent', name: 'Serpent Deep', ll: [-8, -118], r: 42, warn: 'Something very long lives here. It chases boats' },
  { id: 'alley', kind: 'shark', name: 'Shark Alley', ll: [3, -50], r: 33, n: 5, warn: 'Sharks. They chase swimmers and ram boats' },
  { id: 'grey', kind: 'shark', name: 'The Grey Water', ll: [-32, 104], r: 38, n: 6, warn: 'Sharks. They chase swimmers and ram boats' },
  { id: 'jelly', kind: 'jelly', name: 'Jelly Drift', ll: [-60, -92], r: 34, n: 26, warn: 'Jellyfish. They drift towards swimmers' },
  { id: 'kraken', kind: 'kraken', name: 'The Long Drop', ll: DROP, r: 33, n: 8, warn: 'Something enormous lives down there. Do not dive' },
]

// rarity: 0 common .. 4 legendary, 5 mythical. The rarer the fish, the harder it pulls (see PULL in main.js)
export const RARITY = [
  { name: 'Common', col: '#7f8a86', w: 60 },
  { name: 'Uncommon', col: '#3d8a56', w: 28 },
  { name: 'Rare', col: '#2f6fb8', w: 12 },
  { name: 'Epic', col: '#8a4cc0', w: 5 },
  { name: 'Legendary', col: '#c8741a', w: 1.4 },
  { name: 'Mythical', col: '#d32f4d', w: 2.2 }, // only in the lava
]
// when: any | day | night | dawn | dusk | storm | snow (see bites below). shape: how long the body is drawn
const F = (id, name, at, rare, when, lo, hi, price, len, note, legend) => ({ id, name, at, rare, when, cm: [lo, hi], price, shape: [len], note, ...(legend && { legend }) })
export const FISH = [
  F('sardine', 'Pocket Sardine', 'harbor', 0, 'any', 9, 18, 6, 1, 'Travels in groups of forty. Shares one opinion.'),
  F('dabber', 'Rusty Dabber', 'harbor', 0, 'day', 18, 36, 12, 0.85, 'Eats barnacles off the ferry. The ferry is grateful.'),
  F('mackerel', 'Harbour Mackerel', 'harbor', 0, 'any', 20, 38, 9, 1.05, 'Its stripes are the quay timetable. It is always late.'),
  F('gurnard', 'Butterfly Gurnard', 'harbor', 1, 'any', 24, 44, 22, 1, 'Walks when it could swim. Says it is good for the back.'),
  F('clerk', 'Night Clerk', 'harbor', 1, 'night', 25, 48, 24, 1.1, 'Only comes up after hours. Very punctual.'),
  F('postcard', 'Airmail Flyer', 'harbor', 2, 'day', 18, 34, 52, 1, 'Leaps from the water with great purpose and no address.'),
  F('moonjaw', 'Old Moonjaw', 'harbor', 4, 'night', 240, 310, 400, 1.3, 'Older than the harbour. Remembers when the planet was smaller.', true),
  F('minnow', 'Leaf Minnow', 'lake', 0, 'any', 6, 13, 8, 0.9, 'Pretends to be a leaf. In autumn, nobody checks.'),
  F('perch', 'Acorn Perch', 'lake', 0, 'day', 14, 30, 13, 0.95, 'The hat is an acorn. The acorn was not asked.'),
  F('carp', 'Maple Carp', 'lake', 1, 'day', 35, 70, 28, 1.05, 'Turns red in October and refuses to discuss it.'),
  F('eel', 'Reading Eel', 'lake', 2, 'night', 50, 95, 48, 1.55, 'Found near campfires, over your shoulder.'),
  F('koi', 'Painter Koi', 'lake', 3, 'any', 40, 82, 130, 1.15, 'Every one is an original. Signed under the left fin.'),
  F('smelt', 'Snow Smelt', 'frost', 0, 'any', 10, 20, 12, 1, 'Tastes faintly of cold.'),
  F('cod', 'Scarf Cod', 'frost', 1, 'any', 38, 80, 32, 1.1, 'Somebody knitted that. Nobody has owned up.'),
  F('pike', 'Icicle Pike', 'frost', 2, 'day', 55, 110, 56, 1.45, 'Hangs very still from the ice, waiting for a compliment.'),
  F('aurora', 'Aurora Char', 'frost', 2, 'night', 40, 80, 70, 1.1, 'The sky borrowed the idea from this fish.'),
  F('narling', 'Candle Narling', 'frost', 3, 'night', 70, 140, 165, 1.35, 'The horn is wax. Please do not blow on it.'),
  F('button', 'Button Puffer', 'tropic', 0, 'any', 12, 24, 14, 0.72, 'Round when worried. Always a bit round.'),
  F('discus', 'Sunset Discus', 'tropic', 1, 'any', 14, 28, 30, 0.8, 'The same colour as six in the evening.'),
  F('parasol', 'Parasol Angel', 'tropic', 2, 'day', 22, 45, 58, 0.75, 'Will not be caught before noon. Has standards.'),
  F('ray', 'Kite Ray', 'tropic', 2, 'any', 60, 130, 66, 1.2, 'On windy days somebody has to hold the string.'),
  F('lantern', 'Lantern Grouper', 'tropic', 3, 'night', 60, 120, 140, 1, 'Leaves a light on for everyone else.'),
  F('dart', 'Reed Dart', 'fen', 0, 'any', 8, 17, 8, 0.95, 'Fast. Not fast enough, evidently.'),
  F('mudcat', 'Mud Whisker', 'fen', 0, 'any', 30, 66, 15, 1.15, 'Finds everything by feel, including your ankles.'),
  F('croaker', 'Froggy Croaker', 'fen', 1, 'any', 16, 32, 28, 0.85, 'Insists it is a fish. The frogs are not so sure.'),
  F('gar', 'Weed Gar', 'fen', 2, 'day', 80, 150, 64, 1.6, 'Has been mistaken for a stick by three separate dogs.'),
  F('boglantern', 'Bog Lantern', 'fen', 3, 'night', 45, 90, 150, 1, 'Follow the light. On second thoughts, do not.'),
  F('goby', 'Cinder Goby', 'ember', 0, 'any', 9, 19, 16, 0.85, 'Sold ready grilled, in a manner of speaking.'),
  F('asheel', 'Ash Eel', 'ember', 1, 'any', 60, 120, 40, 1.5, 'Leaves grey smudges on everything it touches.'),
  F('magma', 'Magma Snapper', 'ember', 2, 'any', 40, 78, 88, 1.05, 'Do not hold it for too long. Do not lick it at all.'),
  F('phoenix', 'Phoenix Fin', 'ember', 4, 'any', 90, 160, 420, 1.3, 'Has been caught many times. Comes back brighter.'),
  F('tuna', 'Barrel Tuna', 'open', 1, 'any', 90, 210, 70, 1.4, 'The hoops keep it from getting any rounder.'),
  F('sunfish', 'Grand Sunfish', 'open', 2, 'day', 120, 260, 120, 1.1, 'Forgot where it was going a hundred years ago. Content.'),
  F('sword', 'Captain Sword', 'open', 3, 'any', 160, 300, 240, 1.6, 'Will fence for its freedom. Bows afterwards.'),
  F('tide', 'The Tide', 'open', 4, 'night', 380, 520, 650, 1.9, 'When it turns over in its sleep, the harbour goes out.'),
  // fish that keep their own hours
  F('baker', "Baker's Bream", 'harbor', 1, 'dawn', 24, 46, 34, 1.05, 'Up before everyone else. Smells of warm bread.'),
  F('lamplighter', 'Lamplighter', 'harbor', 2, 'dusk', 28, 54, 72, 1.15, 'Goes round the quay at dusk, switching the evening on.'),
  F('grayling', 'Mist Grayling', 'lake', 2, 'dawn', 30, 58, 78, 1.15, 'About half fish and half early morning.'),
  F('tench', 'Fiddle Tench', 'lake', 1, 'dusk', 28, 52, 40, 1.1, 'Practises at sundown. The frogs have complained.'),
  F('mitten', 'Mitten Flounder', 'frost', 1, 'snow', 20, 40, 44, 0.95, 'Comes out when it snows. Has always lost the other one.'),
  F('globe', 'Snow Globe Puffer', 'frost', 3, 'snow', 30, 62, 190, 0.85, 'Shake it gently. It is snowing in there as well.'),
  F('brolly', 'Brolly Triggerfish', 'tropic', 2, 'storm', 28, 56, 96, 0.95, 'Opens in heavy rain. Has never once offered to share.'),
  F('firefly', 'Firefly Loach', 'fen', 2, 'dusk', 14, 30, 70, 1.05, 'Believes it is a firefly. The fireflies let it.'),
  F('thunder', 'Thunder Eel', 'ember', 3, 'storm', 80, 150, 210, 1.55, 'Keeps a little lightning in the drawer for later.'),
  F('teapot', 'Teapot Puffer', 'harbor', 1, 'any', 16, 32, 30, 0.8, 'Whistles when it is ready. Pours beautifully.'),
  F('herring', 'Silver Herring', 'open', 0, 'any', 20, 38, 18, 1.05, 'One of four million. Would like you to know its name is Colin.'),
  F('jester', 'Jester Wrasse', 'tropic', 0, 'any', 14, 30, 17, 0.95, 'Tells one joke, about a sponge, all day long.'),
  F('coal', 'Coal Carp', 'ember', 1, 'any', 30, 64, 46, 1.05, 'Keeps the kitchen warm. Best not hugged.'),
  F('lilycarp', 'Lily Carp', 'fen', 1, 'day', 32, 66, 36, 1.05, 'Grows its own umbrella and is smug in the rain.'),
  F('sunking', 'The Sun King', 'tropic', 4, 'day', 130, 200, 460, 1.2, 'Rises late, shines all day and expects applause.', true),
  F('mossback', 'Grandfather Mossback', 'fen', 4, 'dusk', 150, 240, 480, 1.25, 'So old that a small wood has moved in on top.', true),
  // these live in one special place each (WATERS)
  F('anchor', 'Anchor Grouper', 'wreck', 2, 'any', 60, 120, 92, 0.95, 'Swallowed it by accident. Has not been moved since.'),
  F('doubloon', 'Doubloon Fish', 'wreck', 3, 'any', 24, 48, 260, 0.8, 'Every scale is legal tender on ships that sank.'),
  F('ghost', 'The Ghost Captain', 'wreck', 4, 'night', 180, 280, 620, 1.35, 'Still going down with the ship. Any day now.', true),
  F('gulper', 'Midnight Gulper', 'trench', 2, 'any', 70, 150, 110, 1.3, 'Mostly mouth. The rest is an afterthought.'),
  F('diver', 'Brass Diver', 'trench', 3, 'any', 50, 95, 280, 0.95, 'Came down to have a look. Liked it. Stayed.'),
  F('abyss', 'The Abyss King', 'trench', 4, 'any', 320, 460, 800, 1.6, 'The bottom of the sea is his. He is waiting for you to leave.', true),
  F('lolly', 'Lolly Char', 'ice', 2, 'any', 26, 50, 88, 1.05, 'Strawberry at the front, regret at the back.'),
  F('glacier', 'The Glacier King', 'ice', 4, 'any', 150, 230, 560, 1.25, 'Moves four centimetres a year. Today he hurried.', true),
  F('oldmaple', 'Old Maple', 'maple', 4, 'any', 140, 210, 500, 1.25, 'Every ring in his scales is an autumn.', true),
  // these live in the lava. They fight harder than anything in the sea
  F('cinderling', 'Cinderling', 'lava', 2, 'any', 16, 34, 170, 0.9, 'Strikes itself on rocks when it cannot see.'),
  F('obsidian', 'Obsidian Pike', 'lava', 3, 'any', 60, 120, 340, 1.5, 'Cooled down once, in a temper. Stayed that way.'),
  F('furnace', 'Furnace Grouper', 'lava', 3, 'any', 70, 130, 390, 1, 'Swims with its door open and lets the heat out.'),
  F('drake', 'The Lava Drake', 'lava', 5, 'any', 170, 260, 1100, 1.5, 'Sailors swore it was a dragon. It has never corrected them.'),
  F('heart', 'Heart of the Mountain', 'lava', 5, 'night', 120, 180, 1400, 1.1, 'The island goes quiet when it leaves the lava. Then it beats again.'),
  F('bonelord', 'The Bone Lord', 'lava', 5, 'dusk', 200, 320, 1800, 1.6, 'Finished living long ago, and did not let that stop him.'),
  F('vane', 'Weathervane Marlin', 'open', 3, 'storm', 170, 310, 270, 1.7, 'Always points at the worst of it, then goes there.'),
]
// The parts of a day: e is how high the sun stands here (-1 to 1). kind is the weather.
export const partOf = (e, rising) => (e < -0.35 ? 'night' : e < 0.5 ? (rising ? 'dawn' : 'dusk') : 'day')
export const bites = (f, e, part, kind) => ({ any: true, day: e > 0, night: e < 0, dawn: part === 'dawn', dusk: part === 'dusk', storm: kind === 'storm', snow: kind === 'snow' || kind === 'blizzard' })[f.when]
export const WHEN = { any: 'Any time', day: 'By day', night: 'By night', dawn: 'Only at dawn', dusk: 'Only at dusk', storm: 'Only in a thunderstorm', snow: 'Only while it snows' }

// Once in a while a fish comes out different. x: how many times the price, w: how often compared with the others
export const MUTS = {
  giant: { name: 'Giant', x: 2, w: 30, note: 'Half as big again as it ought to be.' }, pale: { name: 'Moonpale', x: 2.5, w: 24, note: 'It has never once been outside.' }, ink: { name: 'Inky', x: 2.5, w: 20, note: 'Dark all the way through.' },
  glow: { name: 'Glowing', x: 4, w: 13, note: 'You could read by it.' }, gold: { name: 'Golden', x: 6, w: 7, note: 'Heavier than it looks, and it looks heavy.' }, rainbow: { name: 'Rainbow', x: 10, w: 2.5, note: 'Nobody will believe you.' },
}
export const MUT = 0.035 // the chance of one, before luck

// Things you find, make and use. bait: what it does on a hook (quick bites, rare fish, big fish, luck, night fish). use: what it does when you eat or open it
const N = (id, name, price, note, more) => ({ id, name, price, note, ...more })
export const ITEMS = Object.fromEntries([
  N('worm', 'Garden worm', 2, 'Dig in soft ground. Fish are not fussy about it.', { bait: { quick: 0.25 }, does: 'Fish bite sooner' }),
  N('dough', 'Acorn dough', 4, 'Smells of biscuits. Works on almost everything.', { bait: { quick: 0.4 }, does: 'Fish bite a good deal sooner' }),
  N('fly', 'Feather fly', 9, 'Looks like an insect, if you are a fish and in a hurry.', { bait: { quick: 0.15, rare: 0.9 }, does: 'Tempts rarer fish' }),
  N('glowbait', 'Glow bait', 12, 'A small light for fish that keep late hours.', { bait: { quick: 0.2, rare: 0.5, deep: 1.6 }, does: 'Best at night and over deep water' }),
  N('spicebait', 'Ember bait', 14, 'Only the big ones can handle it.', { bait: { big: 1, rare: 0.4 }, does: 'Bigger fish' }),
  N('goldbait', 'Honeyed pearl', 30, 'Expensive taste attracts expensive company.', { bait: { quick: 0.2, rare: 1.2, luck: 3 }, does: 'Rare fish, and odd-coloured ones far more often' }),
  N('clover', 'Four-leaf clover', 6, 'The fourth leaf does all the work.', { use: { luck: 4, for: 240 }, does: 'Eat it for 4 minutes of luck' }),
  N('honey', 'Wild honey', 9, 'The bees were very understanding.', { use: { breath: 4, rest: 1, for: 240 }, does: 'Eat it: full energy, and it lasts longer for 4 minutes' }),
  N('coconut', 'Coconut', 7, 'Three goes with a rock, then lunch.', { use: { speed: 4, for: 240 }, does: 'Drink it to be faster for 4 minutes' }),
  N('berries', 'Red berries', 4, 'The good kind. Probably.', { use: { heal: 1, power: 2, for: 180 }, does: 'Eat them: feel better, and reel harder for 3 minutes' }),
  N('acorn', 'Acorn', 3, 'A whole tree, if you have a hundred years.'), N('feather', 'Feather', 5, 'Dropped by somebody in a hurry.'), N('shroom', 'Fen mushroom', 7, 'Glows faintly. Do not ask why.'), N('herbs', 'Mountain herbs', 6, 'Smells like a tidy kitchen.'),
  N('driftwood', 'Driftwood', 4, 'Has seen more of the world than you.'), N('seaglass', 'Sea glass', 8, 'A bottle, after thirty years of thinking about it.'), N('icecrystal', 'Ice crystal', 14, 'Never melts. Nobody has asked it why.'), N('emberstone', 'Ember stone', 18, 'Still warm. Thrown out by the volcano.'), N('pearl', 'Pearl', 40, 'An oyster was annoyed for years to make this.'),
  N('starpiece', 'Piece of a star', 60, 'Fell last night. Hums a little.'), N('bottle', 'Message in a bottle', 10, 'Somebody wanted to be found.', { use: { open: 1 }, does: 'Open it and see' }),
].map((q) => [q.id, q]))
// what turns up in each place, and how often
export const FORAGE = {
  harbor: { worm: 5, clover: 2, driftwood: 3, seaglass: 2, berries: 2, bottle: 1 }, lake: { acorn: 6, berries: 3, honey: 2, worm: 3, feather: 2 }, frost: { icecrystal: 2, herbs: 5, feather: 3 }, tropic: { coconut: 5, seaglass: 3, driftwood: 2, bottle: 1.5 },
  fen: { shroom: 6, herbs: 2, worm: 3, clover: 2, honey: 1 }, ember: { emberstone: 4, driftwood: 2, feather: 1 }, sea: { pearl: 2, seaglass: 3, driftwood: 1 },
}
// give: what comes out, and how many. extras: a rod design to keep
export const RECIPES = [
  { give: ['dough', 3], from: { acorn: 1, berries: 1 } }, { give: ['fly', 2], from: { feather: 1, clover: 1 } }, { give: ['glowbait', 2], from: { shroom: 1, seaglass: 1 } }, { give: ['spicebait', 2], from: { emberstone: 1, herbs: 1 } }, { give: ['goldbait', 2], from: { honey: 1, pearl: 1 } },
  { extra: 'candyrod', name: 'Candy cane rod', note: 'A rod design to keep. Sticky in the rain.', from: { honey: 3, berries: 3, driftwood: 1 } }, { extra: 'goldrod', name: 'Golden rod', note: 'A rod design to keep. For showing off.', from: { starpiece: 3, pearl: 2, driftwood: 1 } }, { extra: 'lamprig', name: 'Lantern pole for boats', note: 'A light for the bow of any boat you steer.', from: { shroom: 3, driftwood: 3, seaglass: 2 } },
]
// what you get better at. One point for every level; levels come from doing things
export const STATS = {
  luck: { name: 'Luck', desc: 'Rarer fish, odd-coloured fish and better finds' }, speed: { name: 'Speed', desc: 'Walk, run and swim faster' }, power: { name: 'Strength', desc: 'Reel harder, and the line takes more' }, breath: { name: 'Stamina', desc: 'Swim further and stay under longer' }, trade: { name: 'Charm', desc: 'Everything you sell is worth more' },
}
export const TOP = 10, needXp = (lv) => 40 + lv * 30
export const levelOf = (xp) => { let lv = 1; while (xp >= needXp(lv)) { xp -= needXp(lv); lv++ } return { lv, xp, need: needXp(lv) } }

// rods and boat fittings you can choose between, all just for looks. rod: how good a rod you need first; extra: what you need to own
// what the books in the reading room have to say
export const LORE = [
  '"On Lava." It is only rock in a hurry. Obsidian does not mind it. Everything else does.', '"Who Lives in the Crater." Three fish that are fierce and three that are kings. One comes at night, one when the sun goes down.',
  '"Strike!" Wait for the float to go right under. The quicker you strike after that, the bigger the fish.', '"Let Go." When it runs, let go. When it jumps, let go. When it rests, reel. That is the whole book.',
  '"The Sea at Night." Glow bait and deep water. The rest is patience.', '"Red Flags." They were put there for a reason, by somebody who did not come back to say which.',
  '"Weather for Anglers." There is a marlin that only comes up in a thunderstorm. Take a boat, and a coat.', '"Knots, Volume Nine." It is all knots.', '"A Short History of the Quay." First there was a fish. Then somebody wanted it.',
  '"Fen Mushrooms." The big spotted ones throw you in the air. The small ones are for soup.', '"Odd Colours." One fish in thirty comes out different. Eat a clover first.', '"The Golden Chest." Map pieces turn up in ordinary chests, on the sea floor.', '"The Lighthouse Keeper." Went up to see the view in spring. Says it is still very good.',
]
export const RODS = [{ name: 'Driftwood', model: 'rod' }, { name: 'Bamboo', model: 'rod_bamboo', rod: 1 }, { name: 'Whalebone', model: 'rod_whale', rod: 2 }, { name: 'Starwood', model: 'rod_star', rod: 3 }, { name: 'Candy cane', model: 'rod_candy', extra: 'candyrod', how: 'Craft it' }, { name: 'Golden', model: 'rod_gold', extra: 'goldrod', how: 'Craft it' }, { name: 'Obsidian', model: 'rod_lava', extra: 'lavarod', lava: true, how: "Cole's boatyard sells it" }]
export const RIGS = [{ name: 'As it comes' }, { name: 'Sail', model: 'b_sail', extra: 'sailrig' }, { name: 'Dragon', model: 'b_dragon', extra: 'dragonrig' }, { name: 'Swan', model: 'b_swan', extra: 'swanrig' }, { name: 'Lantern', model: 'b_lamp', extra: 'lamprig', how: 'Craft it' }, { name: 'Black flag', model: 'b_pirate', extra: 'flagrig' }]

// Things that happen to everyone at once. len: seconds. own: also comes round by itself
export const EVENTS = {
  erupt: { name: 'The volcano is waking up', soon: 'Ember Isle is about to erupt', at: 'ember', len: 100, own: 3 }, stars: { name: 'Falling stars', soon: 'Stars are falling', len: 100, own: 3 }, frenzy: { name: 'Fish frenzy', soon: 'The fish have gone mad', len: 120, own: 4 }, monster: { name: 'Sea monster', soon: 'Something huge is coming to shore', len: 160, own: 3 }, moon: { name: 'Moon hour', soon: 'Everything weighs less', len: 75 },
  bolts: { name: 'Lightning storm', soon: 'The sky is angry', len: 60 }, quake: { name: 'Earthquake', soon: 'The ground is moving', len: 25 }, doom: { name: 'Meteors', soon: 'The sky is falling', len: 60 },
}
export const EVERY = { event: 420, first: 200 } // seconds between things that happen by themselves
export const BEAST = { hp: 420, pay: 150 } // the sea monster, and what everyone who helped gets

// Dev Mode. powers: a bolt you throw with R. dmg: how much it hurts; freeze: seconds; heal: for you and those near you
export const POWERS = {
  fire: { name: 'Fire', col: 0xff7a2a, dmg: 26, wait: 0.8, speed: 48, drop: 1.5 }, ice: { name: 'Ice', col: 0x9ae8ff, dmg: 12, wait: 1, speed: 52, drop: 1, freeze: 2.5 }, storm: { name: 'Lightning', col: 0xfff27a, dmg: 34, wait: 1.6, speed: 130, drop: 0 },
  wind: { name: 'Wind', col: 0xd8fff0, wait: 1.4, leap: 15 }, light: { name: 'Light', col: 0xffe9b0, wait: 5, heal: 40 },
}
export const FORMS = { '': 'Yourself', angel: 'Angel', demon: 'Demon', star: 'Celestial', gold: 'Living gold', shade: 'Shadow', giant: 'Giant', tiny: 'Tiny' }

// Catch every fish of one place (the legendary ones do not count) and this is yours to keep.
export const COLLECT = {
  harbor: { name: 'Golden captain coat', where: 'Change your look, Clothes' }, lake: { name: 'Autumn coat', where: 'Change your look, Clothes' }, frost: { name: 'Aurora parka', where: 'Change your look, Clothes' }, tropic: { name: 'Sunset shirt', where: 'Change your look, Clothes' },
  fen: { name: 'Frog hat', where: 'Change your look, Hat' }, ember: { name: 'Ember boat paint', where: 'Menu, Your boat' }, open: { name: 'Deep sea boat paint', where: 'Menu, Your boat' },
}
export const setOf = (id) => FISH.filter((f) => f.at === id && f.rare < 4)

// Contests: every so often everyone gets five minutes to land the biggest fish in one place. Times in seconds.
export const FEST = { every: 900, first: 420, notice: 60, len: 300, prize: [80, 45, 25], rest: 10 }
// Town orders, filled by everyone together. at: only fish from there; rare: this rare or more. A shared server asks for twice as many.
export const TOWN = [
  { name: 'Supper on the quay', ask: 'fish of any kind', need: 25, gives: 'Lanterns over the quay' },
  { name: 'Smoked fish for winter', ask: 'fish from Maple Mirror or Frostcap', at: ['lake', 'frost'], need: 20, gives: 'A fountain in the square' },
  { name: 'Something to show off', ask: 'uncommon fish or better', rare: 1, need: 20, gives: 'Fireworks anyone can set off' },
  { name: 'The long table', ask: 'fish of any kind', need: 60, gives: 'The Golden Gull, a fast boat for everyone' },
]
export const FEAST = [ // after that the town keeps ordering, for coins
  { name: 'Market day', ask: 'fish of any kind', need: 40, gives: 'Coins for everyone' }, { name: 'Sea food', ask: 'fish from the beach or the open water', at: ['tropic', 'open'], need: 24, gives: 'Coins for everyone' }, { name: 'The good plates', ask: 'rare fish or better', rare: 2, need: 15, gives: 'Coins for everyone' },
]
export const TOWN_PAY = 60
export const order = (n) => TOWN[n] || FEAST[(n - TOWN.length) % FEAST.length]
export const suits = (o, f) => (!o.at || o.at.includes(f.at)) && f.rare >= (o.rare || 0)
export const PIECES = 4 // pieces of map that make a whole one
// birds circle a spot: n of them, rad metres wide, h metres up, v metres a second
export const BIRDS = [
  { id: 'gull', name: 'Quay Gull', rare: 0, price: 5, n: 7, at: ['harbor', 'tropic'], rad: [6, 13], h: [6, 10], v: 4.5, size: 1.1, note: 'Has already eaten your lunch.' },
  { id: 'duck', name: 'Pond Duck', rare: 0, price: 7, n: 6, at: ['lake', 'fen'], rad: [5, 11], h: [3, 5], v: 4, size: 1, note: 'Would like some bread. Would always like some bread.' },
  { id: 'puffin', name: 'Quay Puffin', rare: 1, price: 16, n: 4, at: ['harbor', 'frost'], rad: [7, 15], h: [5, 9], v: 6, size: 0.95, note: 'Dressed for a wedding it was not invited to.' },
  { id: 'heron', name: 'Fen Heron', rare: 1, price: 20, n: 4, at: ['fen', 'lake'], rad: [10, 18], h: [6, 10], v: 5, size: 1.5, note: 'Better at fishing than you are. Knows it.' },
  { id: 'parrot', name: 'Coral Parrot', rare: 2, price: 38, n: 4, at: ['tropic'], rad: [7, 14], h: [5, 9], v: 7, size: 1.05, note: 'Repeats your secrets, but kindly.' },
  { id: 'pelican', name: 'Post Pelican', rare: 2, price: 44, n: 3, at: ['open', 'harbor'], rad: [16, 28], h: [8, 13], v: 6, size: 1.7, note: 'Delivers letters. Eventually.' },
  { id: 'owl', name: 'Snow Owl', rare: 3, price: 90, n: 2, at: ['frost'], rad: [12, 22], h: [8, 13], v: 6.5, size: 1.35, note: 'Asks who. Never waits for the answer.' },
  { id: 'ember', name: 'Ember Bird', rare: 4, price: 220, n: 1, at: ['ember'], rad: [14, 14], h: [16, 16], v: 9, size: 1.5, note: 'Warm to the touch. Relights itself.' },
  { id: 'robin', name: 'Post Robin', rare: 0, price: 6, n: 5, at: ['lake', 'frost'], rad: [4, 9], h: [3, 5], v: 5, size: 0.8, note: 'Brings bad news in a cheerful voice.' },
  { id: 'kingfisher', name: 'Kingfisher', rare: 2, price: 42, n: 3, at: ['fen', 'lake'], rad: [6, 12], h: [2.5, 4.5], v: 8, size: 0.85, note: 'The king of what it says on the tin.' },
  { id: 'swan', name: 'Lake Swan', rare: 2, price: 48, n: 3, at: ['lake'], rad: [12, 20], h: [5, 8], v: 5.5, size: 1.7, note: 'Beautiful, and fully aware of it.' },
  { id: 'flamingo', name: 'Flamingo', rare: 1, price: 26, n: 5, at: ['tropic'], rad: [9, 17], h: [4, 8], v: 5, size: 1.5, note: 'Pink because of lunch.' },
  { id: 'raven', name: 'Cinder Raven', rare: 1, price: 24, n: 4, at: ['ember'], rad: [9, 18], h: [6, 11], v: 6, size: 1.15, note: 'Knows how this ends. Will not say.' },
]
// Animals that live on land. You can say hello to them. gives: what they might bring you
export const ANIMALS = [
  { id: 'rabbit', name: 'Rabbit', at: ['harbor', 'lake'], n: 7, v: 3.2, shy: 3.4, hop: 1, gives: 'clover', note: 'All ears.' }, { id: 'sheep', name: 'Sheep', at: ['harbor'], n: 5, v: 0.9, gives: 'herbs', note: 'Counts people to get to sleep.' }, { id: 'squirrel', name: 'Squirrel', at: ['lake'], n: 5, v: 3.4, shy: 3, hop: 1, gives: 'acorn', note: 'Has forgotten where everything is.' },
  { id: 'fox', name: 'Fox', at: ['lake', 'frost'], n: 4, v: 2.6, shy: 4, gives: 'berries', note: 'Knows a shortcut. Will not share it.' }, { id: 'penguin', name: 'Penguin', at: ['frost'], n: 6, v: 0.9, waddle: 1, gives: 'icecrystal', note: 'Always dressed for dinner.' }, { id: 'crab', name: 'Crab', at: ['tropic'], n: 7, v: 1.5, side: 1, gives: 'seaglass', note: 'Goes sideways about everything.' },
  { id: 'turtle', name: 'Turtle', at: ['tropic'], n: 3, v: 0.35, gives: 'pearl', note: 'Was here first. Will be here last.' }, { id: 'frogling', name: 'Frog', at: ['fen'], n: 7, v: 2.4, hop: 1, gives: 'worm', note: 'Has written a song. It is one note.' }, { id: 'salamander', name: 'Fire salamander', at: ['ember'], n: 5, v: 1.6, gives: 'emberstone', note: 'Finds you a little chilly.' },
]

// Things to trade fish for. cost is worth in fish; steps are bought in order.
export const GEAR = {
  rod: { name: 'rod', desc: 'Casts further and reels in faster', cost: [60, 200, 480], level: ['Driftwood', 'Bamboo', 'Whalebone', 'Starwood'] },
  line: { name: 'line', desc: 'Takes more strain before it snaps', cost: [70, 220, 460], level: ['Cotton', 'Silk', 'Spider', 'Moonthread'] },
  lure: { name: 'lure', desc: 'Quicker bites and rarer fish', cost: [80, 240, 520], level: ['Bread', 'Feather', 'Star', 'Comet'] },
  bag: { name: 'bag', desc: 'Carries more', cost: [50, 180], level: ['Paper', 'Canvas', 'Trunk'], size: [12, 24, 40] },
  oars: { name: 'oars', desc: 'Every boat goes faster for you', cost: [120], level: ['Plain', 'Racing'] },
  coat: { name: 'lining', desc: 'Hits hurt a third less', cost: [150], level: ['Thin', 'Padded'] },
  boots: { name: 'boots', desc: 'Walk and run faster, and jump a little higher', cost: [90, 280], level: ['Worn', 'Trail', 'Spring'] },
  fins: { name: 'fins', desc: 'Swim and dive faster', cost: [80, 260], level: ['No', 'Rubber', 'Dolphin'] },
  tank: { name: 'breathing gear', desc: 'Stay under water for longer', cost: [110, 320], level: ['No', 'Reed', 'Brass'] },
}
export const TOOLS = {
  sling: { name: 'Slingshot', desc: 'For birds, and for rude neighbours', cost: 40, dmg: 14, wait: 0.7, speed: 55, drop: 5, model: 'slingshot' },
  harpoon: { name: 'Harpoon launcher', desc: 'Slow, heavy and very convincing', cost: 280, dmg: 45, wait: 2.2, speed: 72, drop: 2, model: 'harpoon' },
  paddle: { name: 'Paddle', desc: 'For close quarters', cost: 110, dmg: 24, wait: 0.75, reach: 2.6, model: 'paddle' },
  bow: { name: 'Bow', desc: 'Quiet and quick. Good for birds a long way up', cost: 130, dmg: 24, wait: 1, speed: 62, drop: 3.6, model: 'bow' },
  crossbow: { name: 'Crossbow', desc: 'Flies almost straight and hits hard. Sea monsters hate it', cost: 420, dmg: 38, wait: 1.8, speed: 90, drop: 1.4, model: 'crossbow' },
}
export const EXTRAS = {
  crown: { name: 'Crown', desc: 'Does nothing at all. Looks terrific', cost: 500 },
  sailrig: { name: 'Sail for boats', desc: 'Looks fast. Goes the same', cost: 160 }, swanrig: { name: 'Swan boat parts', desc: 'Turns any boat you steer into a swan', cost: 260 }, dragonrig: { name: 'Dragon boat parts', desc: 'Turns any boat you steer into a dragon', cost: 340 }, flagrig: { name: 'Black flag for boats', desc: 'Everyone will know you mean business', cost: 210 },
  lavarod: { name: 'Obsidian rod', desc: 'The only rod that can fish in the crater on Ember Isle. Pick it under Change your look, Rod', cost: 900 }, fireparka: { name: 'Fireproof parka', desc: 'Lava hurts half as much while you wear it', cost: 380 },
  sunhat: { name: 'Sun hat', desc: 'Wide enough for two', cost: 70 }, minerhat: { name: 'Miner helmet', desc: 'With a lamp on the front', cost: 120 }, viking: { name: 'Horned helmet', desc: 'Real vikings never wore these. Never mind', cost: 150 }, sharkhat: { name: 'Shark hood', desc: 'Fools nobody, least of all sharks', cost: 180 }, diverhat: { name: 'Diving helmet', desc: 'Brass, heavy, and splendid', cost: 320 },
  floatie: { name: 'Duck ring', desc: 'To wear round your middle', cost: 90 }, rosecoat: { name: 'Rose coat', desc: 'A wool coat and scarf in pink', cost: 160 }, nightcoat: { name: 'Midnight captain coat', desc: 'Black, with gold on the edges', cost: 240 },
}
// who sells what. bait: item and price
export const SHOPS = {
  marlow: { name: "Marlow's store", gear: Object.keys(GEAR), tools: ['sling', 'paddle', 'bow', 'harpoon'], extras: ['crown', 'sunhat', 'viking', 'floatie', 'rosecoat', 'nightcoat'], bait: { worm: 4, dough: 8, berries: 9, clover: 14 } },
  opal: { name: "Opal's herb table", gear: [], tools: [], extras: ['swanrig', 'sharkhat'], bait: { worm: 3, dough: 7, fly: 16, glowbait: 20, goldbait: 58, honey: 16, clover: 12 } },
  cole: { name: "Cole's boatyard", gear: ['oars', 'fins', 'tank'], tools: ['crossbow', 'harpoon'], extras: ['lavarod', 'fireparka', 'minerhat', 'diverhat', 'sailrig', 'dragonrig', 'flagrig'], bait: { spicebait: 24, coconut: 14 } },
}
export const HP = 100, SHIELD = 6 // seconds nobody can hurt you after you come back

export const BOATS = [
  { region: 'harbor', at: [5.2, 15.4], yaw: 0.2, col: 0xc8402f }, { region: 'harbor', at: [-2.4, 19.4], yaw: -0.3, col: 0x3a7a9c }, { region: 'harbor', at: [9.6, 19.2], yaw: 0.7, col: 0xe0b04a },
  { region: 'lake', at: [-3.6, -4], yaw: 0.8, col: 0xd09a40 }, { region: 'tropic', at: [4.8, 14.2], yaw: 0.2, col: 0x2f9a86 }, { region: 'fen', at: [-8.5, -2.5], yaw: 3.6, col: 0x6a8a4a }, { region: 'frost', coast: 1, yaw: 0, col: 0x8a94c8 }, { region: 'ember', coast: 1, yaw: 0, col: 0x5a3a44 },
  { region: 'harbor', at: [-6, 20.5], yaw: 0.5, col: 0xf0b428, town: 4, fast: 1.35 }, // the Golden Gull: here once the town has filled its fourth order
  { region: 'harbor', at: [-9.5, 23], yaw: 0.9, col: 0xf0ece0, rig: 1, fast: 1.1 }, { region: 'lake', at: [-1, -9.5], yaw: 2.2, col: 0xf4f0ea, rig: 3 }, { region: 'ember', coast: 1, turn: 2.4, yaw: 0, col: 0x8a2a24, rig: 2, fast: 1.15 }, { region: 'fen', coast: 1, yaw: 0, col: 0x4a5a3a, rig: 4 }, { region: 'tropic', at: [8.4, 15], yaw: 0.6, col: 0xf07a8a },
]
// boat colours; the first means the boat keeps its own
export const PAINTS = [{ name: 'Its own colour' }, { name: 'Ember', col: 0x2a2028, set: 'ember' }, { name: 'Deep sea', col: 0x22336a, set: 'open' }, { name: 'Tomato', col: 0xc8402f }, { name: 'Harbour blue', col: 0x3a7a9c }, { name: 'Sunflower', col: 0xe8b43c }, { name: 'Mint', col: 0x5ab89a }, { name: 'Cream', col: 0xf0ece0 }, { name: 'Rose', col: 0xf07a8a }, { name: 'Plum', col: 0x6a4a8c }]

export const PEOPLE = [
  { id: 'marlow', name: 'Marlow', region: 'harbor', at: [-3.4, 4.4], yaw: 0.5, shop: true,
    hello: ['I take fish. You take whatever is on the shelf. That is the whole economy.'],
    legend: ['You have met everyone, then. So I can tell you about Old Moonjaw.', 'It comes to this quay at night, when the sun is round the far side. Bring good line.'] },
  { id: 'ines', name: 'Ines', region: 'harbor', at: [5.2, 6.6], yaw: -0.5,
    quest: { need: 'any', count: 3, reward: 45, title: 'Three for Ines', task: 'Catch any 3 fish from the quay' },
    ask: ['New here? Walk far enough in any direction and you will be back for supper.', 'Stand on the dock, face the water, hold the cast button and let go. When the float goes under, strike!', 'Then hold to reel it in. When it runs, let go, or the line will snap. When it rests, reel again.', 'Bring in three of anything and I will pay you for them properly.'],
    wait: ['Three fish. Any fish. I am not picky.'],
    done: ['Look at you! A proper angler.', 'Bram is camped up north-east by the red maples, staring at one carp. Marlow will trade you a slingshot, too, if the gulls get cheeky.'] },
  { id: 'bram', name: 'Bram', region: 'lake', at: [5.4, 9.8], yaw: 2.6,
    quest: { need: 'carp', count: 1, reward: 90, title: 'The red one', task: 'Catch a Maple Carp at Maple Mirror, by day' },
    ask: ['Shh. There is a carp in there the colour of a post box.', 'It only shows itself in daylight. I have named it, so I cannot catch it. Could you?'],
    wait: ['Daylight. Red. About yea big. Do not tell it I said hello.'],
    done: ['There it is. Smaller than I had been telling people.', 'If you like the cold, Yuki is on the far side of Frostcap. Keep heading east.'] },
  { id: 'yuki', name: 'Yuki', region: 'frost', at: [-9.6, 3.2], yaw: 1.2,
    quest: { need: 'pike', count: 1, reward: 130, title: 'Cold case', task: 'Catch an Icicle Pike at Frostcap, by day' },
    ask: ['Oh! A person. I have been practising conversations with the snowman.', 'An Icicle Pike took my good glove. I want a word with it.'],
    wait: ['The pike bites by day. It pulls hard, so let go when it runs and do not rush.'],
    done: ['No glove. But it does look sorry.', 'Tavi lives on the warm side, past the quay. Send me a postcard. We have post, somewhere.'] },
  { id: 'tavi', name: 'Tavi', region: 'tropic', at: [6.6, -3.4], yaw: -2.0,
    quest: { need: 'lantern', count: 1, reward: 180, title: 'Leave a light on', task: 'Catch a Lantern Grouper at Coral Shallows, by night' },
    ask: ['My lamp went out, and I had an idea. Not a good idea. A big idea.', 'There is a grouper that glows. It comes up at night.'],
    wait: ['Wait for dark. Or borrow a boat and chase the night round the planet.'],
    done: ['Brighter than the lamp ever was! I will put it in the lagoon, where it can heckle me.'] },
  // these two came later and wear the same clothes players do (look: see look.js)
  { id: 'opal', name: 'Opal', region: 'fen', at: [-3.4, 5.4], yaw: 0.6, shop: true, look: { gender: 'girl', outfit: 3, skin: 4, hair: 8, hairCol: 5, coat: 7, trim: 3, hat: 10, hatCol: 7, glasses: 1, extra: 1, extraCol: 5 },
    hello: ['Mind the frogs. They are listening. Everything on this table grew within ten steps of it.', 'Bring me what you find and I will buy it. Or put it together yourself, under Menu, Craft.'] },
  { id: 'cole', name: 'Cole', region: 'ember', at: [21, 12], yaw: 1.2, shop: true, look: { gender: 'boy', outfit: 2, skin: 5, hair: 9, hairCol: 0, coat: 2, trim: 5, boots: 6, face: 2, extra: 3, extraCol: 5 },
    hello: ['Everybody says do not build boats beside a volcano. But you never run out of firewood.', 'When the ground hums, stand back from the smoke rings. Afterwards the ember stones are yours to pick up.'] },
]

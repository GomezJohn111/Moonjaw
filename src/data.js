// All tunable content lives here: regions, fish, birds, shop, people. The server reads it too.
export const DAY = 600 // seconds for the sun to go once round
export const REGIONS = [
  { id: 'harbor', name: 'Pelican Quay', lat: 0, lon: 0, r: 0.3, grass: 0xa8b85a, grass2: 0x7c9c44 },
  { id: 'lake', name: 'Maple Mirror', lat: 38, lon: 50, r: 0.32, grass: 0xd8ac50, grass2: 0xb88440 },
  { id: 'frost', name: 'Frostcap', lat: 10, lon: 112, r: 0.34, grass: 0xf0f3f5, grass2: 0xd5e2ea },
  { id: 'tropic', name: 'Coral Shallows', lat: -35, lon: -55, r: 0.3, grass: 0x92b858, grass2: 0x66a050 },
  { id: 'fen', name: 'Willow Fen', lat: -40, lon: 40, r: 0.32, grass: 0x8a9a4a, grass2: 0x5f7a3c },
  { id: 'ember', name: 'Ember Isle', lat: 30, lon: -95, r: 0.32, grass: 0x8a7a50, grass2: 0x6a5a40 },
  { id: 'town', name: 'Little Haven', lat: 10, lon: -52, r: 0.2, grass: 0xb4c062, grass2: 0x84a44a },
]
// Seasons: a new one every Monday, from the real calendar, so each comes round again after four weeks
export const SEASONS = [
  { id: 'spring', name: 'Blossom week', fest: 'The Blossom Cup', note: 'Petals in the air, and two fish that only come now', leaves: [0xf0a8c4, 0xf6c0d2, 0x9cbc5c, 0xeab0c8], col: 0xf6b0c8 },
  { id: 'summer', name: 'Midsummer week', fest: 'The Midsummer Cup', note: 'Long warm days, and two fish that only come now', leaves: null, col: 0xf6d860 },
  { id: 'autumn', name: 'Harvest week', fest: 'The Harvest Cup', note: 'Falling leaves, and two fish that only come now', leaves: [0xd8692c, 0xe8a03a, 0xc4502c, 0xa8a048], col: 0xe08a3a },
  { id: 'winter', name: 'Lantern week', fest: 'The Lantern Cup', note: 'A little snow everywhere, and two fish that only come now', leaves: [0xb4c8c4, 0xd0dcdc, 0x98b4a4], col: 0xf4f8ff },
]
export const seasonAt = (ms = Date.now()) => SEASONS[Math.floor((ms / 864e5 + 3) / 7) % 4]
export const seasonLeft = (ms = Date.now()) => 7 - Math.floor((ms / 864e5 + 3) % 7) // days
export const OPEN = { id: 'open', name: 'Open Water' } // everywhere far from land: boats only
// Small stretches of water with fish of their own, on top of the usual ones. ll: degrees north and east; on: metres from the middle of an island; r: how far they reach
const DROP = [56, 178] // the middle of the Long Drop. Keep it 60 m or more from land: its storm reaches 57 m
export const WATERS = [
  { id: 'wreck', name: 'The Old Wreck', ll: [22, -34], r: 24, hint: 'The sunken ship between the quay and Ember Isle' },
  { id: 'trench', name: 'The Long Drop', ll: DROP, r: 26, hint: 'The deepest water there is, in the open sea halfway between Frostcap and Ember Isle' },
  { id: 'ice', name: 'The Ice Hole', on: ['frost', -4.2, 4.2], r: 6.5, hint: "The round pond beside Yuki's cabin" },
  { id: 'maple', name: 'Maple Deep', on: ['lake', -6, -14], r: 12, hint: 'The dark end of the lake at Maple Mirror' },
  // pool: these exist only where the game puts them, never on the open sea (world.js)
  { id: 'grotto', name: 'The Glow Grotto', ll: [-20, -17.9], r: 3, pool: true, hint: 'A cave under the sea, south-west of the quay and just east of a small isle. Look for blue sparks on the water, dive, and swim in' },
  { id: 'sky', name: 'Cloud Pond', ll: [53.5, 5], r: 3, pool: true, hint: 'On the island in the sky, far north of the quay. Stand in the ring of stones on the small isle below, and the wind lifts you up' },
  { id: 'mist', name: 'The Wandering Isle', ll: [-14, 60], r: 17, pool: true, hint: 'Beside an island that comes and goes. Watch the chat for news of fog' },
  { id: 'lava', name: 'The Crater', on: ['ember', 0, 0], r: 3.3, hint: 'The lava on top of Ember Isle. Only the obsidian rod can go in' },
]
// Places that bite back. Red flags float round the edge of each
// hp: how much it takes to beat one of them, back: seconds until it returns, pay: coins
export const FOES = { shark: { name: 'Shark', done: 'One shark less', hp: 90, back: 120, pay: 40 }, jelly: { name: 'Jellyfish', done: 'One jellyfish less', hp: 26, back: 90, pay: 10 }, serpent: { name: 'The sea serpent', done: 'The sea serpent is beaten', hp: 320, back: 300, pay: 260 }, arm: { name: 'Tentacle', done: 'One arm less', hp: 66, back: 50, pay: 15 }, deep: { name: 'The thing at the bottom', done: 'The thing at the bottom gives up', hp: 6, back: 300, pay: 400 } } // the last one goes back down once six of its arms are beaten
export const DANGERS = [
  { id: 'serpent', kind: 'serpent', name: 'Serpent Deep', ll: [-8, -118], r: 42, warn: 'Something very long lives here. It chases boats' },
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
  // cousins: the same shape as another fish in other colours. like: whose shape, hue: colour at the head and at the tail
  ...[
    ['sardine', [[1.5, 1.1, 0.6], [0.7, 0.9, 1.5]], 'penny', 'Market Penny', 'town', 0, 'any', 8, 16, 12, 1, 'Small change. Very easily spent.'],
    ['perch', [[0.7, 1.2, 1.3], [1.4, 0.7, 0.5]], 'cobble', 'Cobblestone Bass', 'town', 0, 'any', 20, 40, 18, 1, 'Holds up half the harbour wall and never mentions it.'],
    ['koi', [[0.5, 0.9, 1.6], [1.5, 1.3, 0.8]], 'gingham', 'Gingham Koi', 'town', 2, 'day', 30, 62, 84, 1.15, 'Turns up wherever there is a picnic.'],
    ['lamplighter', [[1.7, 1, 0.5], [0.6, 0.5, 1.4]], 'curfew', 'Curfew Fish', 'town', 3, 'night', 40, 78, 170, 1.15, 'Goes from door to door making sure everyone got home.'],
    ['tench', [[0.4, 1.7, 1.5], [0.5, 0.7, 1.8]], 'glint', 'Glint Tench', 'grotto', 1, 'any', 20, 42, 74, 1.1, 'Ate one glowing shell, years ago. Still going.'],
    ['diver', [[1.3, 0.6, 1.8], [0.5, 1.5, 1.7]], 'crystalback', 'Crystalback', 'grotto', 3, 'any', 44, 88, 300, 0.95, 'The cave grew around it. It has asked for the cave back.'],
    ['narling', [[0.6, 1.6, 1.9], [1.6, 0.8, 1.8]], 'echo', 'The Echo', 'grotto', 4, 'any', 110, 170, 640, 1.35, 'You hear it first. You hear it second, too.'],
    ['ray', [[1.7, 1.7, 1.9], [1.2, 1.4, 1.9]], 'cirrus', 'Cirrus Ray', 'sky', 2, 'any', 50, 110, 130, 1.2, 'Mostly weather. Folds up small when it is tired.'],
    ['parasol', [[1.8, 1.5, 1], [1.5, 1.1, 1.8]], 'kitefin', 'Kitefin Angel', 'sky', 1, 'any', 18, 38, 60, 0.75, 'Swims in rain before it has landed.'],
    ['sunking', [[1.6, 1.6, 2], [0.7, 1, 1.9]], 'skylord', 'The Cloud Sultan', 'sky', 4, 'any', 120, 190, 700, 1.2, 'Rains on whoever forgets his birthday.'],
    ['mudcat', [[0.8, 1.1, 1.3], [0.5, 0.6, 0.9]], 'fogwhisker', 'Fog Whisker', 'mist', 1, 'any', 36, 74, 90, 1.15, 'Knows the way. Will not say to where.'],
    ['cod', [[1.5, 1.6, 1.6], [0.8, 0.9, 1.1]], 'stowaway', 'Stowaway Cod', 'mist', 3, 'any', 60, 110, 320, 1.1, 'Has been round the planet nine times without a ticket.'],
    ['discus', [[1.9, 0.9, 1.4], [1.8, 1.4, 1.7]], 'blossom', 'Blossom Discus', 'harbor', 1, 'any', 14, 28, 60, 0.8, 'Falls off a tree every spring and swims away.', 'spring'],
    ['smelt', [[1, 1.7, 0.8], [1.8, 1.7, 0.9]], 'daffodil', 'Daffodil Smelt', 'lake', 2, 'any', 12, 24, 110, 1, 'The first to arrive and the first to complain of the cold.', 'spring'],
    ['jester', [[1.9, 1.4, 0.4], [1.8, 0.6, 0.6]], 'melon', 'Melon Wrasse', 'tropic', 1, 'any', 16, 34, 62, 0.95, 'Best served in slices, it says, and laughs too long.', 'summer'],
    ['sunfish', [[1.9, 1.5, 0.5], [1.7, 1, 0.4]], 'solstice', 'Solstice Sunfish', 'open', 3, 'any', 130, 280, 300, 1.1, 'On the longest day it forgets to go home.', 'summer'],
    ['button', [[1.9, 0.9, 0.3], [1.5, 0.6, 0.2]], 'pumpkinfish', 'Pumpkin Puffer', 'fen', 1, 'any', 16, 32, 64, 0.72, 'Hollow, with a candle in it. Do not ask who lights it.', 'autumn'],
    ['carp', [[1.7, 0.7, 0.3], [1.3, 1.1, 0.3]], 'harvest', 'Harvest Carp', 'lake', 2, 'any', 40, 80, 130, 1.05, 'Fat, golden and entirely satisfied.', 'autumn'],
    ['aurora', [[1.9, 1.5, 0.8], [1.8, 0.7, 0.6]], 'candlefish', 'Candle Char', 'harbor', 2, 'any', 30, 62, 120, 1.1, 'Four of them in a row, and it is nearly the holidays.', 'winter'],
    ['pike', [[1.9, 1.9, 2], [1.3, 0.5, 0.5]], 'ribbon', 'Ribbon Pike', 'frost', 2, 'any', 50, 100, 140, 1.45, 'Somebody has already wrapped it.', 'winter'],
  ].map(([like, hue, ...a]) => ({ ...F(...a.slice(0, 11)), like, hue, ...(a[11] && { season: a[11] }) })),
]
// The parts of a day: e is how high the sun stands here (-1 to 1). kind is the weather.
export const partOf = (e, rising) => (e < -0.35 ? 'night' : e < 0.5 ? (rising ? 'dawn' : 'dusk') : 'day')
export const bites = (f, e, part, kind) => ({ any: true, day: e > 0, night: e < 0, dawn: part === 'dawn', dusk: part === 'dusk', storm: kind === 'storm', snow: kind === 'snow' || kind === 'blizzard' })[f.when] && (!f.season || f.season === seasonAt().id)
export const WHEN = { any: 'Any time', day: 'By day', night: 'By night', dawn: 'Only at dawn', dusk: 'Only at dusk', storm: 'Only in a thunderstorm', snow: 'Only while it snows' }

// How a fish fights once it is hooked. Anything not listed simply runs now and then
const WAYS = { wrap: 'eel asheel gar thunder firefly mudcat boglantern tench mossback ghost glint fogwhisker curfew ribbon', dive: 'ray mitten dabber gurnard lantern furnace diver anchor gulper abyss glacier cod crystalback cirrus stowaway cobble solstice', leap: 'vane sword postcard tuna aurora phoenix koi narling drake sunking dart obsidian grayling gingham echo skylord kitefin candlefish daffodil' }
export const wayOf = (id) => Object.keys(WAYS).find((w) => WAYS[w].split(' ').includes(id)) || 'run'
export const WAY_TIP = { run: 'Reel while it rests. Let go when it runs', wrap: 'Winds the line round the weeds. Steer it the other way, and let go if it gets caught', dive: 'Dives and sticks to the bottom. Tap quickly to shake it loose', leap: 'Jumps again and again. Let go the moment it leaves the water' }
// Fish mastery: up to three stars for each kind. e: what the log says about it
export const starsOf = (f, e) => (e ? [e.best >= f.cm[0] + (f.cm[1] - f.cm[0]) * 0.7, e.best >= f.cm[0] + (f.cm[1] - f.cm[0]) * 0.92, !!Object.keys(e.m || {}).length || e.n >= 25] : [false, false, false])
export const starCm = (f, k) => Math.ceil(f.cm[0] + (f.cm[1] - f.cm[0]) * k)
export const starCount = (log) => FISH.reduce((n, f) => n + starsOf(f, log[f.id]).filter(Boolean).length, 0)
export const STAR_PRIZES = [[5, 60], [15, 150], [30, 300], [50, 500], [80, 900], [120, 1500], [170, 2500]] // stars, coins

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
  // from the garden and the crab pots at Little Haven
  N('carrot', 'Carrot', 6, 'Grown by you. Slightly bent, like all the best ones.'), N('tomato', 'Tomato', 7, 'Still warm from the sun.'), N('pumpkin', 'Pumpkin', 14, 'It takes two hands and some pride.'), N('sunflower', 'Sunflower', 16, 'Turns round to see who came in.'), N('crabs', 'Basket of crabs', 18, 'They have opinions about the basket.'),
  // cooked in the café
  N('stew', "Fisher's stew", 26, 'Tastes of a good day on the water.', { use: { power: 5, heal: 1, for: 360 }, does: 'Reel harder for 6 minutes, and feel better' }), N('skewer', 'Harbour skewer', 26, 'Lunch on a stick, for people with somewhere to be.', { use: { speed: 5, for: 360 }, does: 'Run faster for 6 minutes' }), N('pie', 'Stargazy pie', 44, 'The fish look out of the crust, wishing you well.', { use: { luck: 6, for: 360 }, does: 'Six minutes of luck' }), N('chowder', 'Crab chowder', 48, 'So thick that the spoon stands up.', { use: { breath: 7, rest: 1, for: 480 }, does: 'Full energy, and you last far longer for 8 minutes' }), N('platter', 'The Haven platter', 120, 'Everything the island is proud of, on one plate.', { use: { luck: 6, power: 5, speed: 4, breath: 5, rest: 1, heal: 1, for: 600 }, does: 'Better at everything for 10 minutes' }),
  // from the hook. keep: these cannot be sold
  N('lockbox', 'Locked box', 0, 'It rattles. Edda would know what is in it, if she could remember.', { keep: true, use: { box: 1 }, does: 'Opens with a small brass key' }), N('letters', "Edda's letters", 0, 'All of them so far, in order.', { keep: true, use: { read: 1 }, does: 'Read them again' }), N('brasskey', 'Small brass key', 0, 'Smells of smoke and red leaves.', { keep: true, does: 'Opens every one of the locked boxes' }),
].map((q) => [q.id, q]))
// what turns up in each place, and how often. Only things a recipe under Craft asks for
export const FORAGE = {
  harbor: { clover: 2, driftwood: 3, seaglass: 2, berries: 3 }, lake: { acorn: 6, berries: 3, honey: 2, feather: 2 }, frost: { herbs: 5, feather: 3 }, tropic: { seaglass: 4, driftwood: 3, honey: 1 },
  town: { berries: 2, clover: 1, honey: 1, driftwood: 2 }, fen: { shroom: 6, herbs: 2, clover: 2, honey: 1 }, ember: { emberstone: 4, driftwood: 2, feather: 1 }, sea: { pearl: 2, seaglass: 3, driftwood: 1 },
}
// give: what comes out, and how many. extras: a rod design to keep
export const RECIPES = [
  { give: ['dough', 3], from: { acorn: 1, berries: 1 } }, { give: ['fly', 2], from: { feather: 1, clover: 1 } }, { give: ['glowbait', 2], from: { shroom: 1, seaglass: 1 } }, { give: ['spicebait', 2], from: { emberstone: 1, herbs: 1 } }, { give: ['goldbait', 2], from: { honey: 1, pearl: 1 } },
  { extra: 'candyrod', name: 'Candy cane rod', note: 'A rod design to keep. Sticky in the rain.', from: { honey: 3, berries: 3, driftwood: 1 } }, { extra: 'goldrod', name: 'Golden rod', note: 'A rod design to keep. For showing off.', from: { starpiece: 3, pearl: 2, driftwood: 1 } }, { extra: 'lamprig', name: 'Lantern pole for boats', note: 'A light for the bow of any boat you steer.', from: { shroom: 3, driftwood: 3, seaglass: 2 } },
]
// what the café cooks. fish: how many fish from your bag, rare: how rare at least
export const MEALS = [{ id: 'stew', fish: 1, from: { carrot: 1 } }, { id: 'skewer', fish: 1, from: { tomato: 1 } }, { id: 'pie', fish: 2, from: { pumpkin: 1 } }, { id: 'chowder', fish: 0, from: { crabs: 1, carrot: 1 } }, { id: 'platter', fish: 1, rare: 2, from: { crabs: 1, tomato: 1, pumpkin: 1 } }]
// what grows in the community garden. mins: real minutes, also while you are away
export const CROPS = { carrot: { mins: 5, n: 3 }, tomato: { mins: 8, n: 3 }, pumpkin: { mins: 14, n: 2 }, sunflower: { mins: 10, n: 3 } }, POTS = 10

// Your own house at Little Haven. Spots: x, z, turn; wall ones also y. Everything you buy can stand in as many places as you like
export const PLACES = {
  back: { name: 'By the back wall', x: 0.1, z: -2.5, turn: 0 }, corner: { name: 'Back corner', x: 2.5, z: -2.4, turn: 0 }, right: { name: 'Right side', x: 2.9, z: -0.1, turn: -1.571 }, left: { name: 'Left side', x: -2.95, z: 0.5, turn: 1.571 }, middle: { name: 'Middle of the room', x: 0.6, z: -0.5, turn: 0 }, doorleft: { name: 'Left of the door', x: -2.6, z: 2.2, turn: 0.8 }, doorright: { name: 'Right of the door', x: 2.6, z: 2.1, turn: -0.8 },
  wallback: { name: 'Back wall', wall: 1, x: 0.1, y: 2.3, z: -2.9, turn: 0 }, wallleft: { name: 'Left wall', wall: 1, x: -3.38, y: 1.75, z: -0.4, turn: 1.571 }, wallright: { name: 'Right wall', wall: 1, x: 3.38, y: 1.85, z: 1.1, turn: -1.571 },
}
const U = (name, cost, model, size, more) => ({ name, cost, model, size, ...more }) // size: how big it is in the room, in metres
export const FURN = {
  tank: U('Fish tank', 80, 'tank', 1.2, { fish: 3 }), bigtank: U('Grand aquarium', 260, 'tank', 1.65, { fish: 5 }), table: U('Table', 40, 'table', 1.5), chair: U('Chair', 20, 'chair', 0.6), shelf: U('Bookshelf', 45, 'shelf', 1.7), stove: U('Stove', 60, 'stove', 2), counter: U('Kitchen counter', 70, 'counter', 1.9), seat: U('Log bench', 25, 'seat', 1.3), barrel: U('Barrel', 15, 'barrel', 0.7), crate: U('Crate of apples', 12, 'crate', 0.65),
  chest: U('Treasure chest', 110, 'chest', 0.95), scope: U('Telescope', 140, 'scope', 0.9), cauldron: U('Cauldron', 90, 'cauldron', 0.95), postbox: U('Post box', 55, 'postbox', 0.55), snowman: U('Snowman', 95, 'snowman', 1.0), gnome: U('Garden gnome', 35, 'gnome', 0.45), duck: U('Very big duck', 160, 'bigduck', 1.1), coral: U('Pink coral', 45, 'coral0', 0.9), clam: U('Giant clam', 65, 'clam', 0.95), shroomy: U('Fen mushrooms', 45, 'mushrooms', 1.0), palmy: U('Potted palm', 60, 'palm', 1.5, { pot: 1, tint: { 6: 0x6aa84a } }), lilac: U('Little willow', 70, 'willow', 1.4, { pot: 1, tint: { 6: 0x9ab850 } }),
  minilight: U('Tiny lighthouse', 180, 'lighthouse', 0.85), miniwreck: U('Tiny shipwreck', 170, 'wreck', 1.2), minifountain: U('Fountain', 320, 'fountain', 1.4), minivolcano: U('Tiny volcano', 150, 'vent', 1.0),
  plaque: U('Mounted fish', 60, 'plaque', 1, { wall: 1, fish: 1 }), looking: U('Mirror', 40, 'mirror', 1.2, { wall: 1 }), oars: U('Old oar', 20, 'oar', 1.7, { wall: 1, lie: 1 }), ring: U('Lifebuoy', 30, 'ring', 0.9, { wall: 1 }), seaview: U('Painting of the sea', 55, 'seaview', 1.3, { wall: 1 }), sunset: U('Painting of a sunset', 55, 'sunset', 1.3, { wall: 1 }), harpoony: U('Harpoon on hooks', 70, 'harpoon', 1.4, { wall: 1, lie: 1 }),
  // one for each season, sold only in that week and yours for good
  blossomtree: U('Blossom tree', 90, 'leafy0', 1.5, { pot: 1, tint: { 6: 0xffb8d4 }, season: 'spring' }), parasoly: U('Garden parasol', 90, 'umbrella', 1.5, { season: 'summer' }), jack: U('Pumpkin lantern', 90, 'jack', 0.8, { season: 'autumn' }), firtree: U('Fir with lights', 90, 'firtree', 1.2, { season: 'winter' }),
}
export const WALLS = [['Peach', 0xe8b48c], ['Cream', 0xf0e0c0], ['Sea green', 0x9cc8bc], ['Sky', 0xa8c4dc], ['Lilac', 0xc8b4d4], ['Rose', 0xe8a8a0], ['Mustard', 0xe0b860], ['Forest', 0x8aa880]], RUGS = [['Blue', 0x3f6f90, 0xf0dcb0], ['Red', 0xb8503c, 0xe8c878], ['Green', 0x4a7a5a, 0xf0dcb0], ['Purple', 0x7a5a80, 0xf0dcb0], ['Orange', 0xe0843c, 0xfaf2e2], ['Grey', 0x5a6478, 0xe8e8e0]], WOODS = [['Cream', 0xf6ead2], ['Brown', 0x7a4a34], ['White', 0xfafafa], ['Honey', 0xc8964a]]
export const HOUSE = { open: true, wall: 0, rug: 0, wood: 0, put: { back: { id: 'table' }, corner: { id: 'stove' } } }
export const tidyHouse = (h) => { // whatever is sent in, only real furniture in real places comes out
  const o = { open: h?.open !== false, wall: 0, rug: 0, wood: 0, put: {} }; for (const [k, l] of [['wall', WALLS], ['rug', RUGS], ['wood', WOODS]]) if (Number.isInteger(h?.[k]) && l[h[k]]) o[k] = h[k]
  if (h?.put && typeof h.put === 'object') for (const k of Object.keys(PLACES)) { const q = Object.hasOwn(h.put, k) && h.put[k], F2 = q && typeof q.id === 'string' && Object.hasOwn(FURN, q.id) && FURN[q.id]; if (!F2 || !F2.wall !== !PLACES[k].wall) continue; o.put[k] = { id: q.id }; if (F2.fish && Array.isArray(q.f)) o.put[k].f = q.f.slice(0, F2.fish).filter((e) => Array.isArray(e) && FISH.some((f) => f.id === e[0])).map(([a, m]) => [a, typeof m === 'string' && Object.hasOwn(MUTS, m) ? m : '']) }
  return o
}
// what you get better at. One point for every level; levels come from doing things
export const STATS = {
  luck: { name: 'Luck', desc: 'Rarer fish, odd-coloured fish and better finds' }, speed: { name: 'Speed', desc: 'Walk, run and swim faster' }, power: { name: 'Strength', desc: 'Reel harder, and the line takes more' }, breath: { name: 'Stamina', desc: 'Swim further and stay under longer' }, trade: { name: 'Charm', desc: 'Everything you sell is worth more' },
}
// your level as an angler: everything you do adds to it
export const rankOf = (xp) => { let n = Object.values(xp || {}).reduce((a, b) => a + b, 0), lv = 1; while (n >= 60 + lv * 40) { n -= 60 + lv * 40; lv++ } return { lv, xp: Math.floor(n), need: 60 + lv * 40 } }
const TITLES = ['Small fry', 'Deckhand', 'Bait carrier', 'Line holder', 'Angler', 'Old hand', 'Sea dog', 'Harbour name', 'Storm chaser', 'Legend of the quay']
export const titleOf = (lv) => TITLES[Math.min(TITLES.length - 1, Math.floor((lv - 1) / 3))]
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
  erupt: { name: 'The volcano is waking up', soon: 'Ember Isle is about to erupt', at: 'ember', len: 100, own: 3 }, stars: { name: 'Falling stars', soon: 'Stars are falling', len: 100, own: 3 }, frenzy: { name: 'Fish frenzy', soon: 'The fish have gone mad', len: 120, own: 4 }, moon: { name: 'Moon hour', soon: 'Everything weighs less', len: 75 },
  bolts: { name: 'Lightning storm', soon: 'The sky is angry', len: 60 }, quake: { name: 'Earthquake', soon: 'The ground is moving', len: 25 }, doom: { name: 'Meteors', soon: 'The sky is falling', len: 60 },
}
// The giants: far too big for one person, though one patient person can do it. hue: colours of the head and the tail, len: metres
export const GIANTS = {
  gran: { name: 'Grandmother Carp', like: 'carp', len: 7, hue: [[0.95, 1.05, 0.9], [0.8, 0.85, 0.8]] }, baron: { name: 'The Silver Baron', like: 'tuna', len: 8, hue: [[1.2, 1.25, 1.35], [0.8, 0.95, 1.2]] }, moss: { name: 'Old Mossy', like: 'mudcat', len: 7.4, hue: [[0.8, 1.15, 0.6], [0.5, 0.85, 0.5]] },
}
export const GIANT = { first: 660, every: 1080, len: 210, share: 58 } // seconds, and how much pulling each person who joins adds
export const HAUL = { beat: 8, rest: 5.2 }, LINE = 27 // it rests, then thrashes; and how far a line will reach
export const GIANT_AT = { harbor: [-17, 3, 'off the jetty at Pelican Quay'], town: [6.6, -36.4, 'east of Little Haven'], lake: [44, 43.8, 'in the bay below Maple Mirror'], frost: [-10.7, 115.3, 'below Frostcap'], tropic: [-44.9, -47.8, 'off Coral Shallows'], ember: [23.3, -76.8, 'off Ember Isle'] }
export const TRIPS = [
  { name: 'The northern loop', stops: [[28, -50], [44, -60], [44, -36]] }, { name: 'The long lunch', stops: [[33, -36], [36, -12], [25, -24]] }, { name: 'The western round', stops: [[-6, -68], [4, -90], [12, -76]] }, { name: 'The far corner', stops: [[45, -48], [60, -80], [50, -64]] },
]
export const EVERY = { event: 420, first: 200 } // seconds between things that happen by themselves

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
export const setOf = (id) => FISH.filter((f) => f.at === id && f.rare < 4 && !f.season)

// Contests: every so often everyone gets five minutes to land the biggest fish in one place. Times in seconds.
export const FEST = { every: 900, first: 420, notice: 60, len: 300, prize: [80, 45, 25], rest: 10 }
// Town orders, filled by everyone together. at: only fish from there; rare: this rare or more. A shared server asks for twice as many.
export const TOWN = [
  { name: 'Supper on the quay', ask: 'fish of any kind', need: 25, gives: 'Lanterns over the quay' },
  { name: 'Smoked fish for winter', ask: 'fish from Maple Mirror or Frostcap', at: ['lake', 'frost'], need: 20, gives: 'A fountain in the square' },
  { name: 'Something to show off', ask: 'uncommon fish or better', rare: 1, need: 20, gives: 'Fireworks anyone can set off' },
  { name: 'The long table', ask: 'fish of any kind', need: 60, gives: 'The Golden Gull, a fast boat for everyone' },
  { name: 'A market for Little Haven', ask: 'fish from Little Haven or the open water', at: ['town', 'open'], need: 20, gives: 'Market stalls at Little Haven, with a free taste every day' }, { name: 'Light for the cottages', ask: 'fish of any kind', need: 45, gives: 'Lanterns over the square at Little Haven' },
  { name: 'Water for the square', ask: 'uncommon fish or better', rare: 1, need: 30, gives: 'A fountain at Little Haven' }, { name: 'Something to remember', ask: 'rare fish or better', rare: 2, need: 18, gives: 'A golden statue at Little Haven' },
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
  { id: 'fox', name: 'Fox', at: ['lake', 'frost'], n: 4, v: 2.6, shy: 4, gives: 'berries', note: 'Knows a shortcut. Will not share it.' }, { id: 'penguin', name: 'Penguin', at: ['frost'], n: 6, v: 0.9, waddle: 1, gives: 'feather', note: 'Always dressed for dinner.' }, { id: 'crab', name: 'Crab', at: ['tropic'], n: 7, v: 1.5, side: 1, gives: 'seaglass', note: 'Goes sideways about everything.' },
  { id: 'turtle', name: 'Turtle', at: ['tropic'], n: 3, v: 0.35, gives: 'pearl', note: 'Was here first. Will be here last.' }, { id: 'frogling', name: 'Frog', at: ['fen'], n: 7, v: 2.4, hop: 1, gives: 'shroom', note: 'Has written a song. It is one note.' }, { id: 'salamander', name: 'Fire salamander', at: ['ember'], n: 5, v: 1.6, gives: 'emberstone', note: 'Finds you a little chilly.' },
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
  crossbow: { name: 'Crossbow', desc: 'Flies almost straight and hits hard', cost: 420, dmg: 38, wait: 1.8, speed: 90, drop: 1.4, model: 'crossbow' },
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
  { region: 'town', at: [4.4, 31], yaw: 0.3, col: 0x5ab89a }, { region: 'town', at: [-4.4, 34], yaw: -0.4, col: 0xe8b43c, fast: 1.1 }, { region: 'town', at: [5, 36.5], yaw: 0.8, col: 0x7a5a80 },
]
// boat colours; the first means the boat keeps its own
export const PAINTS = [{ name: 'Its own colour' }, { name: 'Ember', col: 0x2a2028, set: 'ember' }, { name: 'Deep sea', col: 0x22336a, set: 'open' }, { name: 'Tomato', col: 0xc8402f }, { name: 'Harbour blue', col: 0x3a7a9c }, { name: 'Sunflower', col: 0xe8b43c }, { name: 'Mint', col: 0x5ab89a }, { name: 'Cream', col: 0xf0ece0 }, { name: 'Rose', col: 0xf07a8a }, { name: 'Plum', col: 0x6a4a8c }]

export const PEOPLE = [
  { id: 'marlow', name: 'Marlow', region: 'harbor', at: [-3.4, 4.4], yaw: 0.5, shop: true,
    hello: ['I take fish. You take whatever is on the shelf. That is the whole economy.'],
    legend: ['You have met everyone, then. So I can tell you about Old Moonjaw.', 'It comes to this quay at night, when the sun is round the far side. Bring good line.'] },
  { id: 'ines', name: 'Ines', region: 'harbor', at: [5.2, 6.6], yaw: -0.5,
    quest: { need: 'any', count: 3, reward: 45, title: 'Three for Ines', task: 'Catch any 3 fish from the quay' },
    first: ['New here? Lovely. I am Ines, and I will teach you to fish.', 'Go and stand at the end of the jetty. The note under your map tells you what to do, and I will watch from here.', 'Bring in three of anything and I will pay you for them properly.'],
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
  // Little Haven. opens: what they show you after a word
  { id: 'nell', name: 'Nell', region: 'town', at: [-8.2, 2.6], yaw: 1.3, opens: 'house', look: { gender: 'girl', outfit: 1, skin: 3, hair: 5, hairCol: 2, coat: 9, trim: 2, hat: 1, hatCol: 3, extra: 2, extraCol: 1 },
    hello: ['Welcome to Little Haven! One of the cottages at the back is yours. Any of the doors will do, they all lead home.', 'I build whatever goes inside: tanks for your fish, tables, a very big duck. Have a look.'] },
  { id: 'basil', name: 'Basil', region: 'town', at: [8.4, 3], yaw: -1.2, opens: 'cook', look: { gender: 'boy', outfit: 4, skin: 1, hair: 3, hairCol: 4, coat: 3, trim: 1, face: 1, extra: 1, extraCol: 2 },
    hello: ['Bring me a fish and something from the garden, and I will make it into supper.', 'A proper meal does more for your fishing than any gadget. Do not tell Marlow I said so.'] },
  { id: 'juniper', name: 'Juniper', region: 'town', at: [-7, 12.4], yaw: 0.4, opens: 'garden', look: { gender: 'neither', outfit: 0, skin: 2, hair: 7, hairCol: 6, coat: 6, trim: 4, hat: 4, hatCol: 2 },
    hello: ['The garden belongs to everybody. Plant something, go fishing, and it will be ready when you come back.', 'The crab pots on the jetty are for everybody, too. The crabs were not asked.'] },
  { id: 'pip', name: 'Pip', region: 'harbor', at: [-1.6, 10.4], yaw: 0.7, opens: 'board', look: { gender: 'boy', outfit: 2, skin: 2, hair: 2, hairCol: 1, coat: 7, trim: 0, hat: 2, hatCol: 1, extra: 0, extraCol: 0 },
    hello: ['I am Pip! I meet the boats and I mind the notice board. New requests go up on it every day.', 'Marlow has the shop, Ines pays for good fish, and the baker is behind the library. Everybody here will wave if you do.', 'When you want a place of your own, take a boat to Little Haven, over to the north-west. There is a cottage waiting for you. Expeditions leave from the jetty there.'] },
]

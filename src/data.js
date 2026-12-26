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

// rarity: 0 common .. 4 legendary. The rarer the fish, the harder it pulls (see PULL in main.js)
export const RARITY = [
  { name: 'Common', col: '#7f8a86', w: 60 },
  { name: 'Uncommon', col: '#3d8a56', w: 28 },
  { name: 'Rare', col: '#2f6fb8', w: 12 },
  { name: 'Epic', col: '#8a4cc0', w: 5 },
  { name: 'Legendary', col: '#c8741a', w: 1.4 },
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
  F('vane', 'Weathervane Marlin', 'open', 3, 'storm', 170, 310, 270, 1.7, 'Always points at the worst of it, then goes there.'),
]
// The parts of a day: e is how high the sun stands here (-1 to 1). kind is the weather.
export const partOf = (e, rising) => (e < -0.35 ? 'night' : e < 0.5 ? (rising ? 'dawn' : 'dusk') : 'day')
export const bites = (f, e, part, kind) => ({ any: true, day: e > 0, night: e < 0, dawn: part === 'dawn', dusk: part === 'dusk', storm: kind === 'storm', snow: kind === 'snow' || kind === 'blizzard' })[f.when]
export const WHEN = { any: 'Any time', day: 'By day', night: 'By night', dawn: 'Only at dawn', dusk: 'Only at dusk', storm: 'Only in a thunderstorm', snow: 'Only while it snows' }

// Catch every fish of one place (the legendary ones do not count) and this is yours to keep.
export const COLLECT = {
  harbor: { name: 'Golden captain coat', where: 'Change your look, Clothes' }, lake: { name: 'Autumn coat', where: 'Change your look, Clothes' }, frost: { name: 'Aurora parka', where: 'Change your look, Clothes' }, tropic: { name: 'Sunset shirt', where: 'Change your look, Clothes' },
  fen: { name: 'Frog hat', where: 'Change your look, Hat' }, ember: { name: 'Ember boat paint', where: 'Change your look, Boat' }, open: { name: 'Deep sea boat paint', where: 'Change your look, Boat' },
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
]

// Things to trade fish for. cost is worth in fish; steps are bought in order.
export const GEAR = {
  rod: { name: 'rod', desc: 'Casts further and reels in faster', cost: [60, 200, 480], level: ['Driftwood', 'Bamboo', 'Whalebone', 'Starwood'] },
  line: { name: 'line', desc: 'Takes more strain before it snaps', cost: [70, 220, 460], level: ['Cotton', 'Silk', 'Spider', 'Moonthread'] },
  lure: { name: 'lure', desc: 'Quicker bites and rarer fish', cost: [80, 240, 520], level: ['Bread', 'Feather', 'Star', 'Comet'] },
  bag: { name: 'bag', desc: 'Carries more', cost: [50, 180], level: ['Paper', 'Canvas', 'Trunk'], size: [12, 24, 40] },
  oars: { name: 'oars', desc: 'Every boat goes faster for you', cost: [120], level: ['Plain', 'Racing'] },
  coat: { name: 'lining', desc: 'Hits hurt a third less', cost: [150], level: ['Thin', 'Padded'] },
}
export const TOOLS = {
  sling: { name: 'Slingshot', desc: 'For birds, and for rude neighbours', cost: 40, dmg: 14, wait: 0.7, speed: 55, drop: 5, model: 'slingshot' },
  harpoon: { name: 'Harpoon launcher', desc: 'Slow, heavy and very convincing', cost: 280, dmg: 45, wait: 2.2, speed: 72, drop: 2, model: 'harpoon' },
  paddle: { name: 'Paddle', desc: 'For close quarters', cost: 110, dmg: 24, wait: 0.75, reach: 2.6, model: 'paddle' },
}
export const EXTRAS = { crown: { name: 'Crown', desc: 'Does nothing at all. Looks terrific', cost: 500 } }
export const HP = 100, SHIELD = 6 // seconds nobody can hurt you after you come back

export const BOATS = [
  { region: 'harbor', at: [5.2, 15.4], yaw: 0.2, col: 0xc8402f }, { region: 'harbor', at: [-2.4, 19.4], yaw: -0.3, col: 0x3a7a9c }, { region: 'harbor', at: [9.6, 19.2], yaw: 0.7, col: 0xe0b04a },
  { region: 'lake', at: [-3.6, -4], yaw: 0.8, col: 0xd09a40 }, { region: 'tropic', at: [4.8, 14.2], yaw: 0.2, col: 0x2f9a86 }, { region: 'fen', at: [-8.5, -2.5], yaw: 3.6, col: 0x6a8a4a }, { region: 'frost', coast: 1, yaw: 0, col: 0x8a94c8 }, { region: 'ember', coast: 1, yaw: 0, col: 0x5a3a44 },
  { region: 'harbor', at: [-6, 20.5], yaw: 0.5, col: 0xf0b428, town: 4, fast: 1.35 }, // the Golden Gull: here once the town has filled its fourth order
]
// boat colours; the first means the boat keeps its own
export const PAINTS = [{ name: 'Its own colour' }, { name: 'Ember', col: 0x2a2028, set: 'ember' }, { name: 'Deep sea', col: 0x22336a, set: 'open' }]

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
]

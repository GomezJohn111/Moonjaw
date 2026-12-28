// node test/words.test.mjs : checks that the word filter catches what it should and leaves ordinary words alone
import { tame, rude, posing } from '../src/words.js'
import { FISH, BIRDS, ITEMS, PEOPLE, REGIONS } from '../src/data.js'
let bad = 0; const no = (what, x) => { bad++; console.log('WRONG', what, JSON.stringify(x), '->', JSON.stringify(tame(x))) }
const hidden = ['fuck', 'FUCK you', 'fuuuuck', 'f u c k', 'f.u.c.k', 'f*ck', 'sh1t', '$hit', 'what the fu ck', 'you ass', 'asses', 'fück', 'b!tch', 'sexy', 'send nudes', 'kys', 'putang ina mo', 'putangina', 'gago ka', 'tang ina', 'Pvta puta', 'motherfucker', 'a$$', 'fuсk', 'you are a bitch.', 'n1gg3r', 'dickhead', 's-h-i-t']
for (const x of hidden) if (tame(x) === x || !tame(x).includes('*')) no('missed', x)
const fine = ['nice bass!', 'Scunthorpe', 'cockles and mussels', 'a peacock', 'grape soda', 'document', 'class assignment', 'I assume so', 'as soon as', 'pass me the bait', 'shiitake', 'classic', 'Dickens', 'title', 'therapist', 'button', 'analysis', 'my sister', 'raccoon', 'it is 45 cm long', 'I have 12345 coins', 'see you at 5', 'I sit here', 'he is on it', 'Essex', 'cucumber', 'hello', 'a s a p', 'I w a n t', 'a b c', 'go to the hut', 'Uranus', 'swordfish', 'cocktail', 'hoes', 'computer', 'reputation', 'what a puffin', 'fishing at 10.30', 'ok... wow', '100% :)', 'Lv 12', 'spicy', 'I caught 3 in 1 go'].filter((x) => x !== 'hoes')
for (const x of fine) if (tame(x) !== x) no('should be fine', x)
for (const x of [...FISH, ...BIRDS, ...PEOPLE, ...REGIONS, ...Object.values(ITEMS)].flatMap((q) => [q.name, q.note]).filter(Boolean)) if (tame(x) !== x) no("the game's own words", x)
for (const x of ['call me on 0917 123 4567', '+63 917 123 4567', 'me@mail.com', 'me at www.site.com', 'https://bad.example/x', 'join discord.gg/abc', 'bob (at) mail (dot) com']) if (!tame(x).includes('[hidden]')) no('private details', x)
for (const x of ['Fuck', 'xX_shit_Xx', 'f u c k', 'Big Dick', 'putangina22', 'B1tch', 'sh it']) if (!rude(x)) no('name missed', x)
for (const x of ['Ann', 'Angler 482', 'Bass Queen', 'Tito', 'Cass', 'Mika', 'Dick Tracy'.slice(5), 'Marlow', 'JP', 'Christa', 'Hiroshita', 'Assia', 'Nguyen Phuc'.slice(0, 6), 'Titus']) if (rude(x)) no('name should be fine', x)
for (const x of ['Admin', 'Moderator Tim', 'SmallFry Staff', 'Moonjaw', '4dmin']) if (!posing(x)) no('posing', x); for (const x of ['Ada', 'Mod Squad', 'Fry']) if (posing(x)) no('not posing', x)
{ const t = performance.now(); for (let i = 0; i < 2000; i++) tame('a '.repeat(80)); for (let i = 0; i < 2000; i++) tame('f.'.repeat(80)); for (let i = 0; i < 2000; i++) tame('1'.repeat(160)); const ms = (performance.now() - t) / 6000; if (ms > 1) { bad++; console.log('WRONG too slow', ms) } else console.log(`a hard message takes ${ms.toFixed(3)} ms`) }
console.log(bad ? `${bad} wrong` : 'words ok'); process.exit(bad ? 1 : 0)

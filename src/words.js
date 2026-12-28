// The word filter for chat and player names. The server runs it, so nobody can switch it off from their own browser.
// This file holds rude words on purpose. To block another word, add it to one of the two lists and run: node test/words.test.mjs
// No list catches everything. Players can also mute and report, and the owner can kick and ban.

// blocked wherever they turn up, even inside a longer word
const ANYWHERE = `fuck fuk fck phuck motherf shit bullsh bitch biatch cunt nigger nigga faggot whore slut penis vagina dildo blowjob handjob jizz porn hentai masturbat wanker pedoph paedoph killyourself killurself
putangina tangina tarantado kantot kantut puking puki pekpek pokpok gagong hindot jakol bwakanangina leche pendejo cabron chingar chinga maricon mierda connard salope encule putain hurensohn fotze arschloch schlampe caralho viado bangsat kontol memek ngentot`
// blocked only as a word of their own, because they also hide inside harmless ones (bass, cockle, document, grape)
const WHOLE = `ass asshole arse arsehole dumbass jackass bastard dick dickhead cock cocksucker cum cumming tit titty tits boob pussy anal anus rape rapist sex sexy sext sexting nude nudes naked horny fag dyke tranny retard spic chink kike gook coon paki negro nazi hitler hoe thot milf piss crap damn kys kms stfu gtfo wtf twat prick slag wank bollocks condom orgasm erection fap incest
puta puto gago gaga ulol olol bobo tanga inutil kupal burat tite titi bayag puke pakyu pakyo lintik hayop culo coño polla joder verga cazzo stronzo troia vaffanculo merde pute scheisse ficken porra buceta merda anjing babi`
// ordinary words that happen to hold a blocked one
const FINE = /^(scunthorpe|shiitakes?|shitakes?|[a-z]{3,}shita|spicy|snigger(s|ed|ing)?|cockles?|penistone|leches|fukuoka|fukushima)$/

const SWAP = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i', '|': 'i', '+': 't', '€': 'e' }
// small letters without accents, with numbers and signs turned back into the letters they stand for
const plain = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[а-яёα-ω]/g, (c) => ({ а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', к: 'k', α: 'a', ο: 'o', ε: 'e', ι: 'i', κ: 'k', υ: 'u' })[c] || c).replace(/[013457 89@$!|+€]/g, (c) => SWAP[c] || c)
// every letter may be stretched: fuuuck. A double letter must stay at least double, so that "as" is not "ass"
const stretch = (w) => w.replace(/(.)\1*/g, (m, c) => (m.length > 1 ? `${c}{${m.length},}` : `${c}+`))
const list = (s) => s.trim().split(/\s+/).map((w) => w.normalize('NFKD').replace(/\p{M}/gu, '')), any = list(ANYWHERE), whole = list(WHOLE)
const INSIDE = new RegExp(any.map(stretch).join('|')), ALONE = new RegExp(`^(?:${whole.map(stretch).join('|')})(?:e?s|ed|er|ers|ing|y|z)?$`), EXACT = new Set([...any, ...whole])
const bad = (w) => { const q = plain(w).replace(/[^a-z]/g, ''); return q.length > 1 && /\p{L}/u.test(w) && !FINE.test(q) && (INSIDE.test(q) || ALONE.test(q)) }
// f*ck, sh#t: the sign may stand for any one letter
const masked = (w) => { const q = plain(w).replace(/^[^a-z*#]+|[^a-z*#]+$/g, ''); if (!/^[a-z]+[*#]+[a-z*#]*$/.test(q) || q.length < 3) return false; const r = new RegExp(`^${q.replace(/[*#]/g, '.')}$`); return [...EXACT].some((x) => x.length === q.length && r.test(x)) }
const hide = (w) => '*'.repeat(Math.min(12, [...w].length))

// links, e-mail addresses and phone numbers: children should not be handing these out, or be sent somewhere else
const PRIVATE = [/\b(?:https?:\/\/|www\.)\S+/gi, /[\w.+-]+\s?(?:@|\(at\)|\[at\])\s?[\w-]+\s?(?:\.|\(dot\)|\[dot\])\s?[a-z]{2,}/gi, /\b[a-z0-9-]{2,}\.(?:com|net|org|gg|io|me|tv|ru|xyz|link|live|app|co|ph|ly)\b\S*/gi, /(?:\+|\b)\d(?:[\s().-]?\d){7,}\b/g]

// what everybody else gets to read. words: only the rude words, for names
export function tame(text, words = false) {
  let s = String(text); if (!words) for (const r of PRIVATE) s = s.replace(r, '[hidden]')
  s = s.replace(/(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$!][\s._*~-]+){2,}[\p{L}\p{N}@$!](?![\p{L}\p{N}])/gu, (m) => (bad(m) ? hide(m) : m)) // s p e l t   o u t
  s = s.replace(/[^\s,.;:?"()[\]]+/g, (w) => (w === 'hidden' ? w : bad(w) || masked(w) ? hide(w) : w))
  return s.replace(/([\p{L}\p{N}@$]+)([\s._-]+)(?=([\p{L}\p{N}@$]+))/gu, (m, a, gap, b) => (EXACT.has(plain(a + b)) && !EXACT.has(plain(b)) && any.includes(plain(a + b)) ? `${hide(a)}${gap}` : m)) // cut in two
}
export const rude = (name) => tame(name, true) !== name || INSIDE.test(plain(name).replace(/[^a-z]/g, '')) && !name.split(/\s+/).some((w) => FINE.test(plain(w)))
// what a player can report another player for
// Voice chat is built but hidden from players for now. true brings it back everywhere: the button, the T key, the settings, the server and the privacy page.
// It also needs a relay: docs/VOICE-SETUP.md
export const VOICE = false
export const WHYS = { mean: 'Mean or rude', adult: 'Sexual or creepy', info: 'Asks for private details', voice: 'Said something bad in voice chat', name: 'Has a bad name', cheat: 'Cheats or spoils the game', other: 'Something else' }
// nobody may pass themselves off as the people running the game
export const posing = (name) => /\b(admin|administrator|moderator|staff|official|support|small ?fry|moonjaw)\b/i.test(plain(name))

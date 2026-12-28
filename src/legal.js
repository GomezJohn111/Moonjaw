// The words on the Credits, Privacy, Rules and Support pages. Change them here.
// Keep the privacy page true: if the game starts saving or sending something new, say so below.
import { VOICE } from './words.js'
export const SITE = {
  contact: 'epsontcap@gmail.com', // an email address or a web link players can reach you at. Shown on the Support page
  updated: '28 December 2026',
}

const link = (c) => { const safe = c.replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`); return /^https:\/\//.test(c) ? `<a href="${safe}" target="_blank" rel="noopener">${safe}</a>` : /^[^\s@]+@[^\s@]+$/.test(c) ? `<a href="mailto:${safe}">${safe}</a>` : safe }

export const PAGES = {
  credits: ['Credits', () => `
<p>Moonjaw is an original game. Its models were made in Blender for this game, and its sounds are made by its own code. © 2026 Moonjaw.</p>
<h3>Built with</h3>
<ul>
<li><b>three.js</b>, the 3D drawing library. © 2010-2026 three.js authors.</li>
<li><b>Grandstander</b>, the lettering. © 2020 The Grandstander Project Authors. SIL Open Font License 1.1.</li>
<li><b>Blender</b>, used to make the models, and <b>Vite</b>, used to pack the game.</li>
</ul>
<details><summary>Full open-source notices</summary><div id="notices"></div></details>`],

  privacy: ['Privacy Policy', () => `
<p class="hint">Last updated ${SITE.updated}</p>
<p><b>No accounts, emails, passwords, ads, trackers or cookies.</b></p>
<h3>Solo play</h3>
<p>Your progress, inventory, name, look, settings, mute list, scores, bug reports and a random player ID stay in your browser. <b>New Game</b> wipes your progress, inventory and Solo scores. Clearing this site's data in your browser wipes everything.</p>
<h3>Multiplayer and chat</h3>
<p>Playing online sends your name, look, actions and chat to the game's server, so that other players can see them. The owner of the server can also see who is playing and roughly where. Chat and names are checked by a basic list of words on the server. It is not perfect. Chat is not stored unless somebody reports a player: that report keeps what the player wrote in the last ten minutes.</p>
<h3>What the server keeps</h3>
<ul>
<li>Leaderboard: your player ID, name, score, catches and knockouts</li>
<li>The town's progress</li>
<li>Bug reports and ideas you send, with your name, where you were in the game, your screen size, and whether you use touch or a mouse</li>
<li>Reports about players: both names, the reported player's ID, the reason, and the chat above. Deleted after 90 days</li>
<li>Kicks and bans: the player's name, ID and the reason, until the ban ends. For at most 7 days also a scrambled form of their internet address, so they cannot simply start again. The list of what the owner did is deleted after 180 days</li>
<li>Anonymous counts for each hour of the last 30 days</li>
<li>Crash information: the error, where in the game's code it happened and how often. No names</li>
</ul>
<p>The company that hosts the game may keep ordinary connection records, such as internet (IP) addresses.</p>
${VOICE ? `<h3>Voice chat</h3>
<p>Off unless you turn it on. Your voice goes through a relay run by Cloudflare to the players near you, so they cannot learn your internet address. The game does not record or listen to it. That also means nobody checks what is said: mute and report anybody who makes you uncomfortable.</p>
` : ''}<h3>Staying safe</h3>
<ul>
<li>Don't use your real name or share personal information.</li>
<li>Hide chat under Menu, Settings. Mute a player under Menu, Players.</li>
<li>Under 13? Ask a parent before you play Multiplayer. Solo has no other players and no chat.</li>
<li>Contact Support to ask about a ban, or to see or remove what the server keeps. Parents can ask for their child. Tell us the player name.</li>
</ul>`],

  terms: ['Terms', () => `
<p class="hint">Last updated ${SITE.updated}</p>
<h3>Rules</h3>
<ul>
<li>Be kind. No bullying, hate, threats or sexual content, in chat${VOICE ? ', voice' : ''} or names. Children play here.</li>
<li>Don't share your own or anyone else's personal details: no real names, addresses, schools, phone numbers or other accounts. Never ask another player for theirs, and never ask to meet.</li>
<li>No cheating, bots or attempts to break the server.</li>
<li>Fights with slingshots and bows are part of the game. Following someone around to spoil their fun is not.</li>
<li>Don't try to get round the word filter.</li>
<li>Mute anyone you don't want to hear, and report anyone who breaks these rules (Menu, then Players or Report). Don't send false reports.</li>
<li>If somebody makes you feel unsafe, tell a grown-up you trust. If anybody is in danger, call your local emergency number: we cannot watch the game all the time.</li>
</ul>
<h3>Terms of service</h3>
<ul>
<li>The game is free and provided as it is. It may change, break, be reset or close, and saves can be lost.</li>
<li>Coins, fish and outfits have no money value and cannot be bought or sold for money.</li>
<li>The people running a server may hide words, remove names, scores or messages, and take out anyone who breaks these rules: for ten minutes (a kick), or for a day, a week or for good (a ban). A banned player can still play Solo.</li>
<li>The word filter, mute and reports make the game safer, but they cannot catch everything. We do not promise that they will.</li>
<li>If you are not old enough to agree to terms where you live, a parent or guardian has to agree for you.</li>
<li>Ideas you send in may be used in the game without payment.</li>
<li>You are responsible for what you say and do while playing.</li>
<li>Moonjaw's own art, sounds and code belong to its makers.</li>
</ul>
<p>If you don't agree with these, please don't play.</p>
<p><b>By playing you agree to these rules.</b></p>`],

  support: ['Support', () => `
<h3>Something broken, or an idea?</h3>
<p>In the game, open the menu and choose <b>Report</b>. There you can report a player, too.</p>
<h3>Contact</h3>
<p>${SITE.contact ? `Write to ${link(SITE.contact)}. Use this for privacy requests, to ask about a ban, and for anything about a child's safety.` : 'No contact address has been added yet.'}</p>`],
}

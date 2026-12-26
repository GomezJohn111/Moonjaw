// The words on the Credits, Privacy, Rules and Support pages. Change them here.
// Keep the privacy page true: if the game starts saving or sending something new, say so below.
export const SITE = {
  contact: 'epsontcap@gmail.com', // an email address or a web link players can reach you at. Shown on the Support page
  updated: '26 December 2026',
}

const link = (c) => { const safe = c.replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`); return /^https:\/\//.test(c) ? `<a href="${safe}" target="_blank" rel="noopener">${safe}</a>` : /^[^\s@]+@[^\s@]+$/.test(c) ? `<a href="mailto:${safe}">${safe}</a>` : safe }

export const PAGES = {
  credits: ['Credits', () => `
<p>Small Fry is an original game. Its models were made in Blender for this game, and its sounds are made by its own code. © 2026 Small Fry.</p>
<h3>Built with</h3>
<ul>
<li><b>three.js</b>, the 3D drawing library. © 2010-2026 three.js authors.</li>
<li><b>Grandstander</b>, the lettering. © 2020 The Grandstander Project Authors. SIL Open Font License 1.1.</li>
<li><b>Blender</b>, used to make the models, and <b>Vite</b>, used to pack the game.</li>
</ul>
<details><summary>Full open-source notices</summary><div id="notices"></div></details>`],

  privacy: ['Privacy', () => `
<p class="hint">Last updated ${SITE.updated}</p>
<p><b>In short:</b> no account, no email, no password, no adverts, no tracking and no cookies.</p>
<h3>Kept on your own device</h3>
<p>Your browser stores your progress, the things in your bag, look, settings, player name and a random ID. When you play alone, your scores and any bug reports are stored there too. "Start over" erases your progress. Clearing this site's data in your browser erases everything.</p>
<h3>When you play with others</h3>
<p>Your name, look, movements, actions and chat are sent to the game's server and passed to other players. They can see when you fish, what you catch, and when you are talking or writing in chat. Chat and movements are not saved.</p>
<p>The server does save:</p>
<ul>
<li>the leaderboard: your random ID, name, score, catches and knockouts</li>
<li>the town's progress</li>
<li>bug reports and ideas you send, with your name, where you were standing, your screen size and whether you use touch or a mouse</li>
<li>counts for each hour of the last 30 days, such as how many people played and how many fish were caught. They hold no names</li>
<li>if the game breaks: the error message, where in the game's code it happened and how often. It holds no name</li>
</ul>
<p>The owner of the server can see who is playing right now and roughly where on the planet they are. In Dev Mode the owner can change the weather, start events, move players or give them powers.</p>
<p>The company hosting a server may keep ordinary connection records, such as your internet (IP) address.</p>
<h3>Voice chat</h3>
<p>Off unless you turn it on. Sound goes directly between players and is not recorded. This means the players you talk with can learn your IP address. Over the internet, a Cloudflare server (stun.cloudflare.com) is asked for that address to make the connection.</p>
<h3>Your choices</h3>
<p>What the server saves stays until the people running it remove it. Ask through the Support page to see or remove what is saved under your name.</p>
<p>If you are under 13, ask a parent before playing with others or turning on voice.</p>`],

  terms: ['Rules and terms', () => `
<p class="hint">Last updated ${SITE.updated}</p>
<h3>Rules</h3>
<ul>
<li>Be kind. No bullying, hate, threats or sexual content, in chat, voice or names.</li>
<li>Don't share your own or anyone else's personal details.</li>
<li>No cheating, bots or attempts to break the server.</li>
<li>Fights with slingshots and bows are part of the game. Following someone around to spoil their fun is not.</li>
<li>Mute anyone you don't want to hear (Menu, then Players).</li>
</ul>
<h3>Terms of service</h3>
<ul>
<li>The game is free and provided as it is. It may change, break, be reset or close, and saves can be lost.</li>
<li>Coins, fish and outfits have no money value and cannot be bought or sold for money.</li>
<li>The people running a server may remove names, scores or messages, and may refuse anyone who breaks these rules.</li>
<li>Ideas you send in may be used in the game without payment.</li>
<li>You are responsible for what you say and do while playing.</li>
<li>Small Fry's own art, sounds and code belong to its makers.</li>
</ul>
<p>If you don't agree with these, please don't play.</p>
<p><b>By playing you agree to these rules.</b></p>`],

  support: ['Support', () => `
<h3>Something broken, or an idea?</h3>
<p>In the game, open the menu and choose <b>Report a bug or an idea</b>.</p>
<h3>Contact</h3>
<p>${SITE.contact ? `Write to ${link(SITE.contact)}. Use this for privacy requests and to report a player, too.` : 'No contact address has been added yet.'}</p>`],
}

# Moonjaw

A cozy fishing game on a tiny planet, free in your browser.

**[Play it now at moonjaw.site](https://moonjaw.site/)** on a phone or computer. No download.

[![Moonjaw](public/og.jpg)](https://moonjaw.site/)

- 7 islands to explore and 86 kinds of fish to catch
- Play solo or with friends
- Story quests, three daily jobs, eight world events and contests
- Unlock coats, hats and boat paints
- Four kinds of sea monster waiting under your boat

## Screenshots

| | |
|---|---|
| <img src="docs/images/islands.jpg" alt="An autumn island and its lake seen from above"> | <img src="docs/images/catch.jpg" alt="A catch card for a legendary fish, The Abyss King"> |
| Islands to explore | Legendary catches |
| <img src="docs/images/sea-monster.jpg" alt="A sea serpent circling a boat inside a red warning ring"> | <img src="docs/images/friends.jpg" alt="A group of characters standing together on a dock"> |
| Sea monsters | Fish with friends |

## How to play

Walk to the water and hold to cast. When a fish bites, strike, then reel while it rests and let go when it runs. No bait, no bite: worms live in any soft ground, and Ines gives new players their first ones.

**On a phone:** the left thumb walks or steers, the right thumb looks around, and the big button does whatever it says.

**On a computer:** WASD walk or swim, Shift run, Space jump, Q dive, move or drag the mouse to look, Ctrl hides the cursor and locks the camera (Ctrl again gives it back), hold E to cast, press E to strike, hold E to reel and let go when the fish runs, X changes the bait, F boats, 1 to 5 what you hold, hold the mouse and let go to shoot, / or Enter chat, C change your look, I bag, L log, J notice board, N opens and closes the world map, Tab leaderboard, V lock or free the camera, P see through your own eyes, K craft, U skills, R use a power, G wave, M sound, Esc menu. At the telescope: wheel, + and −, or pinch to zoom, A and D to turn.

## For developers

Built with three.js and Vite, with a Node server or a Cloudflare Worker for the shared world.

    npm install
    npm run dev      # http://localhost:5183, for working on the game
    npm run server   # the shared world for that page (in a second window); without it you play alone

    npm run build    # finished game in dist/
    npm start        # serves dist/ and the shared world together; prints the address for others on your Wi-Fi

| File | What to change there |
|---|---|
| `src/data.js` | Fish, rarity, birds, prices, weapons, boats, people |
| `src/story.js` | The story of Old Moonjaw: eight chapters, what people say, what each favour pays and unlocks |
| `src/hunts.js` | Feeding frenzies and the race for a legendary fish |
| `src/words.js` | The word filter for chat and names. Add words here |
| `src/relay.js`, `server/turn.js` | Keeping voice on the relay; passes for it (`docs/VOICE-SETUP.md`) |
| `src/daily.js` | The neighbours' daily requests and the reward for coming back |
| `src/treasure.js`, `src/town.js` | Sunken chests; what the town builds, fireworks |
| `src/forage.js`, `src/stats.js` | Things to pick up, gnomes and the duck; the five skills |
| `src/fx.js` | Sparks, light flashes, electric arcs, and how a blow feels: the short freeze, the small shake, the view jumping closer |
| `src/danger.js`, `src/events.js`, `server/stats.js` | Sharks, jellyfish, the thing in the Long Drop and its storm; eruptions, falling stars, storms; hourly counts for the owner's page |
| `src/animals.js`, `src/line.js`, `src/bigmap.js` | Land animals; fishing lines of other players; the world map you can spin |
| `src/dev.js`, `src/icons.js` | Dev Mode; every drawn sign |
| `src/look.js` | Clothes, hair, hats, faces and colours |
| `src/world.js` | Land shape, buildings, plants |
| `src/rooms.js` | What is inside each house, the lighthouse and its lookout |
| `src/routine.js`, `src/prints.js`, `src/audio.js` | What the neighbours do all day; footprints; every sound |
| `src/main.js` | Controls, fishing, camera, favours |
| `src/move.js` | Walking, jumping, swimming, diving, strength and breath |
| `src/weather.js`, `src/shoal.js`, `src/map.js` | Weather, fish in the water, the round map |
| `src/boats.js`, `src/flock.js`, `src/arms.js`, `src/splash.js` | Boats, birds, weapons, water effects |
| `src/crowd.js`, `src/net.js`, `src/voice.js` | Other players, the connection, voice chat |
| `src/wardrobe.js`, `src/ui.js`, `src/style.css` | Changing your look, menus, text, the welcome board |
| `src/render.js` | Light, shadows, ground, water, sky, colour |
| `server/room.js` | The rules of the shared world: damage, boats, chat, leaderboard, contests, the town's order, reports, kicks and bans |
| `server/node.js`, `server/worker.js` | Running that world on a computer, or on Cloudflare (`wrangler.jsonc`) |
| `art/*.py`, `public/models/` | The Blender scripts and the models they make |

**Owner's page:** with `npm start` running, open `http://localhost:5190/admin`. It has charts for the last day, week or month (players, hours, catches, errors, traffic), how much of Cloudflare's free plan is used today, who is playing, the leaderboard, errors from players' browsers, and the bug reports and ideas, which can be downloaded as a CSV file. The password is in `server/admin-key.txt`, made on the first run. With that password it only opens on the computer running the game; set `ADMIN_KEY` to choose your own and open it from elsewhere (only behind https). On Cloudflare, set it with `npx wrangler secret put ADMIN_KEY`. Reports from people playing alone never reach it.

**Dev Mode:** in the game, Menu, Settings, Dev Mode, then the same password. The server checks it, so nobody without it can use any of it. Everybody sees "DEV HAS ARRIVED". Leaving puts weather, gravity, powers and shapes back to normal.

**Legal pages:** the words for Credits, Privacy, Rules and Support are in `src/legal.js`. Put your contact address in `SITE.contact` there.

**Where things are kept:** each player's own save is in their browser. The leaderboard, the town's progress, the bug reports and the hourly counts are in `server/data.json` on the computer that runs the server.

**What is trusted:** the server checks weapon reload times, distance, damage, boats, chat speed and fish sizes. It takes a player's word for where they are and what they caught, so a determined cheat could fake a score. There are no accounts. A ban goes by the player's ID and, for a week, their scrambled internet address, so somebody who clears their browser and waits can come back.

**Keeping it safe:** chat and names go through a word filter on the server. Players can mute and report each other. Reports show on the owner's page under Safety, with buttons to kick (ten minutes) or ban (a day, a week, for good). Nobody is removed by reports alone.

**Solo and Multiplayer:** both use the same character and progress. Solo has computer players in contests, gentler dangers and smaller giants, no race and no visits. Multiplayer has only people in contests, bigger prizes, frenzies anywhere and the race.

**Voice chat** is built but hidden from players. Set `VOICE` to `true` in `src/words.js` to bring it back; it also needs a relay, see `docs/VOICE-SETUP.md`. Text chat does not depend on it.

**Changing the pace:** in `src/data.js`, `FEST` sets how often contests run and what they pay, `TOWN` what the town orders and builds, `COLLECT` what finishing a place earns. `MUTS` sets how often a catch is unusual and what it is worth, `EVENTS` how often things happen, `RECIPES` what can be made. Fish with `when` set to dawn, dusk, storm or snow only bite then.

**Licences:** `npm run build` collects the three.js and Grandstander notices into `licenses.txt`. They ship in `dist/` and show under Credits, Full open-source notices. Keep them: both licences require it. If you add a library or font, add it to `scripts/licenses.mjs`.

**Checks**

- `node test/room.test.mjs` tests the shared-world rules.
- `node test/words.test.mjs` tests the word filter, `node test/safety.test.mjs` reports, bans, mute and the voice rules.
- `node test/odds.mjs` shows how hard each rarity is to land.
- On `http://localhost:5183/?slot=test` (a separate save), run `await import('/test/drive.js')` in the console, then `await follow()`, `await fish()` or `await visit('fen', 0, 12)`.
- `http://localhost:5183/?slot=robot&solo`: `await import('/test/story.js'); await story()` plays the whole story by itself in about a minute.
- `http://localhost:5183/test/sheet.html` shows any model or outfit on its own.

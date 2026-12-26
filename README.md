# Small Fry

A multiplayer fishing game on a small round planet.

    npm install
    npm run dev      # http://localhost:5183, for working on the game
    npm run server   # the shared world for that page (in a second window); without it you play alone

    npm run build    # finished game in dist/
    npm start        # serves dist/ and the shared world together; prints the address for others on your Wi-Fi

**Controls:** WASD walk or swim, Shift run, Space jump, Q dive, move or drag the mouse to look, Ctrl hides the cursor and locks the camera (Ctrl again gives it back), hold E to cast, press E to strike, hold E to reel and let go when the fish runs, X changes the bait, F boats, 1 to 6 what you hold, hold the mouse and let go to shoot, / or Enter chat, hold T to talk, C change your look, I bag, L log, J notice board, N opens and closes the world map, Tab leaderboard, V lock or free the camera, P see through your own eyes, K craft, U skills, R use a power, G wave, M sound, Esc menu. At the telescope: wheel, + and −, or pinch to zoom, A and D to turn.

| File | What to change there |
|---|---|
| `src/data.js` | Fish, rarity, birds, prices, weapons, boats, people, quests |
| `src/daily.js` | The neighbours' daily requests and the reward for coming back |
| `src/treasure.js`, `src/town.js` | Sunken chests; what the town builds, fireworks |
| `src/forage.js`, `src/stats.js` | Things to pick up, gnomes and the duck; the five skills |
| `src/fx.js` | Sparks, light flashes, electric arcs, and how a blow feels: the short freeze, the small shake, the view jumping closer |
| `src/danger.js`, `src/events.js`, `server/stats.js` | Sharks, jellyfish, the thing in the Long Drop and its storm; eruptions, falling stars, the sea monster; hourly counts for the owner's page |
| `src/animals.js`, `src/line.js`, `src/bigmap.js` | Land animals; fishing lines of other players; the world map you can spin |
| `src/dev.js`, `src/icons.js` | Dev Mode; every drawn sign |
| `src/look.js` | Clothes, hair, hats, faces and colours |
| `src/world.js` | Land shape, buildings, plants |
| `src/rooms.js` | What is inside each house, the lighthouse and its lookout |
| `src/routine.js`, `src/prints.js`, `src/audio.js` | What the neighbours do all day; footprints; every sound |
| `src/main.js` | Controls, fishing, camera, quests |
| `src/move.js` | Walking, jumping, swimming, diving, strength and breath |
| `src/weather.js`, `src/shoal.js`, `src/map.js` | Weather, fish in the water, the round map |
| `src/boats.js`, `src/flock.js`, `src/arms.js`, `src/splash.js` | Boats, birds, weapons, water effects |
| `src/crowd.js`, `src/net.js`, `src/voice.js` | Other players, the connection, voice chat |
| `src/wardrobe.js`, `src/ui.js`, `src/style.css` | Changing your look, menus, text, the welcome board |
| `src/render.js` | Light, shadows, ground, water, sky, colour |
| `server/room.js` | The rules of the shared world: damage, boats, chat, leaderboard, contests, the town's order, reports |
| `server/node.js`, `server/worker.js` | Running that world on a computer, or on Cloudflare (`wrangler.jsonc`) |
| `art/*.py`, `public/models/` | The Blender scripts and the models they make |

**Owner's page:** with `npm start` running, open `http://localhost:5190/admin`. It has charts for the last day, week or month (players, hours, catches, errors, traffic), how much of Cloudflare's free plan is used today, who is playing, the leaderboard, errors from players' browsers, and the bug reports and ideas, which can be downloaded as a CSV file. The password is in `server/admin-key.txt`, made on the first run. With that password it only opens on the computer running the game; set `ADMIN_KEY` to choose your own and open it from elsewhere (only behind https). On Cloudflare, set it with `npx wrangler secret put ADMIN_KEY`. Reports from people playing alone never reach it.

**Dev Mode:** in the game, Menu, Settings, Dev Mode, then the same password. The server checks it, so nobody without it can use any of it. Everybody sees "DEV HAS ARRIVED". Leaving puts weather, gravity, powers and shapes back to normal.

**Legal pages:** the words for Credits, Privacy, Rules and Support are in `src/legal.js`. Put your contact address in `SITE.contact` there.

**Where things are kept:** each player's own save is in their browser. The leaderboard, the town's progress, the bug reports and the hourly counts are in `server/data.json` on the computer that runs the server.

**What is trusted:** the server checks weapon reload times, distance, damage, boats, chat speed and fish sizes. It takes a player's word for where they are and what they caught, so a determined cheat could fake a score. There are no accounts and no word filter in chat; players can mute each other.

**Changing the pace:** in `src/data.js`, `FEST` sets how often contests run and what they pay, `TOWN` what the town orders and builds, `COLLECT` what finishing a place earns. `MUTS` sets how often a catch is unusual and what it is worth, `EVENTS` how often things happen, `RECIPES` what can be made. Fish with `when` set to dawn, dusk, storm or snow only bite then.

**Licences:** `npm run build` collects the three.js and Grandstander notices into `licenses.txt`. They ship in `dist/` and show under Credits, Full open-source notices. Keep them: both licences require it. If you add a library or font, add it to `scripts/licenses.mjs`.

**Checks**

- `node test/room.test.mjs` tests the shared-world rules.
- `node test/odds.mjs` shows how hard each rarity is to land.
- On `http://localhost:5183/?slot=test` (a separate save), run `await import('/test/drive.js')` in the console, then `await follow()`, `await fish()`, `await job('bram')` or `await visit('fen', 0, 12)`.
- `http://localhost:5183/test/sheet.html` shows any model or outfit on its own.

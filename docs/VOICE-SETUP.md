# Setting up voice chat

> **Voice is hidden from players at the moment.** To bring it back, open `src/words.js` and change `VOICE = false` to `VOICE = true`. Then restart the server and follow the steps below. The checks in part 5 need this change too.

Voice only works through a relay. Each player's sound goes to Cloudflare, and Cloudflare passes it on. Players never connect to each other, so nobody can find out another player's internet (IP) address.

If the relay is missing or down, voice stays off and the player sees a message. The game never falls back to a direct connection.

**Until you finish these steps, voice is off for everybody.** Everything else in the game works without it.

## 1. What it costs

From Cloudflare's own pages, read in December 2026:

- The first **1,000 GB** each month is free. After that it is **$0.05 per GB**. Only what Cloudflare sends to players counts.
- The free 1,000 GB is shared by all Cloudflare Realtime products on your account.
- My own estimate: one player hearing one other player uses about 25 to 30 MB an hour. So 1,000 GB is tens of thousands of hours of listening.

**Do you need a payment card?** Cloudflare's pages do not say clearly.

- The pages about Realtime do not mention a card.
- The billing pages say you need a payment method to buy Cloudflare products.
- One outside developer wrote that Realtime asked for a card even for the free part. I could not confirm that.

You will know for certain at step 2: if Cloudflare wants a card, it asks before you can make the key. If you add one, also set up a billing alert under **Manage Account > Billing**, or under **Notifications**, so a surprise cannot grow.

Sources: [prices](https://developers.cloudflare.com/realtime/sfu/platform/pricing/), [questions and answers](https://developers.cloudflare.com/realtime/turn/faq/), [making passes](https://developers.cloudflare.com/realtime/turn/generate-credentials/), [billing](https://developers.cloudflare.com/billing/get-started/create-billing-profile/), [the outside developer's note](https://github.com/gavalkadir2-tech/calcut/pull/75).

## 2. Make the key

1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com).
2. In the menu on the left, open **Realtime**, then **TURN Server**.
3. Press **Create** and give it a name, such as `small-fry-voice`.
4. Cloudflare shows two things: a **key ID** and a **secret** (it may be called an API token). The secret is shown **only once**. Keep the page open until step 3 or 4 is done.

Never put the secret in a chat, a screenshot or a file that goes to GitHub.

## 3. Try it on your own computer first

1. In the `small-fry` folder, make a file called `.dev.vars` with these two lines, using your own values:

   ```
   TURN_KEY_ID=your key ID
   TURN_KEY_API_TOKEN=your secret
   ```

   Git ignores this file, so it is never uploaded.
2. Stop `npm run server` if it is running, and start it again. It reads the file when it starts.
3. Run `npm run dev` in a second window and do the checks in part 5.

## 4. Turn it on for the live game

Do this only when you want voice to go live. **Saving a secret changes the live game straight away.** Put the new version of the game online first, because the old version does not know about the relay.

1. In the Cloudflare dashboard open **Workers & Pages**, then **small-fry**.
2. Open **Settings**, then **Variables and Secrets**, and press **Add**.
3. Choose the type **Secret**. Name: `TURN_KEY_ID`. Value: your key ID.
4. Add a second **Secret**. Name: `TURN_KEY_API_TOKEN`. Value: your secret.
5. Save and deploy.
6. Open the game's owner page (`/admin`), tab **Safety**. It says whether voice is set up.

To turn voice off again, delete the two secrets. To replace a secret that got out, delete the key under Realtime > TURN Server and make a new one.

## 5. Checks: does anybody's address leak?

### Without a Cloudflare key

There is a small practice relay in the project, so you can test everything before you have a key.

1. Stop `npm run server`, then run `node test/relay.mjs`. It starts the practice relay and the game's server together.
2. In a second window run `npm run dev`.
3. Open `http://localhost:5183/?slot=a` and `http://localhost:5183/?slot=b` in two windows and choose **Multiplayer** in both.
4. In both windows open the browser's console (F12) and run this **before** turning on voice:

   ```
   const v = await import('/test/voice.js'); v.watch(true)
   ```

5. Turn voice on in both windows with the microphone button and allow the microphone.
6. In both consoles run `await v.report()`.

### The checklist

- [ ] The report says the policy is `relay`, and the connection is relay to relay on both sides.
- [ ] Every server in the list starts with `turn:` or `turns:`. There is no `stun:`.
- [ ] The only addresses in the report belong to the relay. `0.0.0.0` and `127.0.0.1` are placeholders, not real addresses. Your own is not there. To see your own, run `ipconfig` for the one at home, and search the web for "what is my IP" for the public one.
- [ ] In Chrome, open `chrome://webrtc-internals` while voice is on. The selected pair says `relay` on both sides, and no candidate has the type `host`, `srflx` or `prflx`.
- [ ] Sound arrives in both directions.
- [ ] Stop the relay and turn voice on: a message appears and voice stays off. Nothing connects.
- [ ] Mute the other player under Menu, Players: their chat and their voice both stop. They stay muted after you reload.
- [ ] Do it again with your real key, with one phone on mobile data and one computer on Wi-Fi. This is the one that matters most, because the two are on different networks.

## How it is kept safe

- The secret stays on the server. A player's browser only gets a pass that ends by itself after two hours. The pass is cancelled when the player leaves or turns voice off.
- Only somebody who has joined the game can ask for a pass. One player can ask 6 times an hour, and all players together 300 times an hour.
- The server also checks the messages players send each other to start a call. Anything with an address that is not the relay's is thrown away.
- Voice is never recorded. The word filter works on typed words only: it cannot hear speech. Mute and report are the tools for voice.

The code: `server/turn.js` (passes), `src/relay.js` (the address checks), `src/voice.js` (the calls), `test/safety.test.mjs` (tests).

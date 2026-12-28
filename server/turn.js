// Passes for the voice relay. Voice goes through Cloudflare Realtime TURN, so players never learn each other's internet address.
// The secret key stays here on the server. A player who turns voice on gets a pass that stops working by itself after two hours.
// How to set it up: docs/VOICE-SETUP.md
import { relaysOnly } from '../src/relay.js'
export const PASS = 7200 // seconds

export function relay(env) {
  if (env.TURN_KEY_ID && env.TURN_KEY_API_TOKEN) {
    const base = `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials`, headers = { authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' }
    return {
      async get() { const r = await fetch(`${base}/generate-ice-servers`, { method: 'POST', headers, body: JSON.stringify({ ttl: PASS }), signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(`The voice relay answered ${r.status}`); const l = relaysOnly((await r.json()).iceServers); if (!l.length) throw new Error('The voice relay sent no relay addresses'); return l },
      drop: (name) => fetch(`${base}/${encodeURIComponent(name)}/revoke`, { method: 'POST', headers, signal: AbortSignal.timeout(6000) }).then(() => {}, () => {}),
    }
  }
  // any other relay, with one fixed name and password. For trying voice on your own computer (test/relay.mjs), not for the real game
  if (env.TURN_TEST_URL) return { get: async () => relaysOnly([{ urls: env.TURN_TEST_URL.split(','), username: env.TURN_TEST_USER, credential: env.TURN_TEST_PASS }]), drop: async () => {} }
  return null
}

// Talks to the shared world. If there is no server to reach, a private copy of the same world runs right here, so everything still works alone.
import { Room } from '../server/room.js'

// solo: you chose to play on your own, so nobody is called up. kicked: 'kick', 'banned' or 'full' when the server would not have you
export const net = { kicked: '', solo: false, id: 0, online: false, on: {}, players: 0, skew: 0, name: '', send() {}, now: () => local() }
const t0 = performance.now(); let begun = 0
const local = () => (performance.now() - t0) / 1000 - begun
export const dawn = () => { begun = (performance.now() - t0) / 1000 } // playing alone, the day starts when you do
const take = (raw) => { const m = JSON.parse(raw); if (['full', 'banned', 'kick'].includes(m.t)) net.kicked = m.t; if (m.t === 'welcome') { net.id = m.id; net.name = m.name; if (net.online) { const skew = m.clock - Date.now() / 1000; net.now = () => Date.now() / 1000 + skew } } net.on[m.t]?.(m) }

let timer, me, ws
function alone() {
  net.online = false; net.now = local
  const KEY = 'small-fry-world', room = new Room({ trust: true, now: () => local() * 1000, store: { load() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }, save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* private mode */ } } } })
  const c = room.open((s) => queueMicrotask(() => { if (net.room === room) take(s) })); net.room = room; net.send = (m) => room.recv(c, m); clearInterval(timer); timer = setInterval(() => room.tick(), 80); room.recv(c, { t: 'hello', ...me() })
}
const address = () => { if (import.meta.env.DEV && /[?&]alone/.test(location.search)) return null; const q = import.meta.env.VITE_SERVER; if (q) return q; if (!/^https?:$/.test(location.protocol)) return null; return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play` }
const dial = () => new Promise((ok) => {
  const url = address(); let s, done = false; const end = (v) => { if (!done) { done = true; ok(v) } }
  if (!url) return end(null)
  try { s = new WebSocket(url) } catch { return end(null) }
  const wait = setTimeout(() => { end(null); s.close() }, 3000); s.onopen = () => { clearTimeout(wait); end(s) }; s.onerror = s.onclose = () => { clearTimeout(wait); end(null) }
})
function join(s) {
  ws = s; net.online = true; net.room = null; clearInterval(timer); net.send = (m) => { if (s.readyState === 1) s.send(JSON.stringify(m)) }
  s.onmessage = (e) => take(e.data); s.onerror = null; s.onclose = () => { if (ws !== s) return; ws = null; net.on.lost?.(net.kicked); alone(); if (!net.kicked) retry(5) }; s.send(JSON.stringify({ t: 'hello', ...me() }))
}
let again; function retry(n) { clearTimeout(again); if (n > 0) again = setTimeout(async () => { const s = await dial(); if (s) { net.on.back?.(); join(s) } else retry(n - 1) }, 6000) }
export async function connect(who, solo) { me = who; net.solo = !!solo; net.kicked = ''; const s = solo ? null : await dial(); if (net.gone) return s?.close(); s ? join(s) : alone(); return net.online }
// back to the start screen: hang up and stop the private world
export function hangUp() { clearTimeout(again); clearInterval(timer); const s = ws; ws = null; net.room?.keep(); net.room = null; net.online = false; net.id = 0; net.send = () => {}; net.now = local; s?.close() }

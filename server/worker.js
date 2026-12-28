// The same shared world for Cloudflare Workers: one Durable Object holds the room, and the finished game is served as static files.
import { DurableObject } from 'cloudflare:workers'
import { Room } from './room.js'
import { adminCall } from './admin.js'
import { relay } from './turn.js'
import { VOICE } from '../src/words.js'

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.timer = null
    ctx.blockConcurrencyWhile(async () => { const d = await ctx.storage.get(['board', 'reports', 'town', 'stats', 'bans', 'log']); this.room = new Room({ key: env.ADMIN_KEY, turn: VOICE ? relay(env) : null, store: { load: () => Object.fromEntries(d), save: (x) => this.ctx.waitUntil(this.keep(x)) } }); this.room.disk = () => ctx.storage.sql.databaseSize })
  }
  async keep(x) { // stored values are limited in size, so keep the best scores and the newest reports
    const trim = (l, n) => { while (l.length > 1 && JSON.stringify(l).length > n) l = l.slice(0, Math.floor(l.length * 0.8)); return l }
    await this.ctx.storage.put({ board: Object.fromEntries(trim(Object.entries(x.board).sort((a, b) => b[1].score - a[1].score), 1.5e6)), reports: trim([...x.reports].reverse(), 1.5e6).reverse(), town: x.town, stats: x.stats, bans: trim([...x.bans].reverse(), 1e6).reverse(), log: trim([...x.log].reverse(), 5e5).reverse() })
  }
  async fetch(req) {
    if (new URL(req.url).pathname === '/admin/api') { // set the password with: npx wrangler secret put ADMIN_KEY
      const body = req.method === 'POST' ? (await req.text()).slice(0, 2000) : '', [status, data] = await adminCall(this.room, { method: req.method, auth: req.headers.get('authorization'), body, who: req.headers.get('cf-connecting-ip') || '' }, this.env.ADMIN_KEY)
      return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
    }
    if (req.headers.get('upgrade') !== 'websocket') return new Response('Expected a game connection', { status: 426 })
    // the internet address itself is not kept: only this scrambled form, and only while the player is here or banned
    const from = req.headers.get('cf-connecting-ip') || '', ip = from.includes(':') ? from.split(':').slice(0, 4).join(':') : from, addr = ip ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${this.env.ADMIN_KEY || 'small-fry'} ${ip}`)))].slice(0, 12).map((v) => v.toString(16).padStart(2, '0')).join('') : ''
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept()
    const c = this.room.open((m) => { try { ws.send(m) } catch { /* already gone */ } }, true, addr), end = () => { this.room.close(c); if (!this.room.people.size) { clearInterval(this.timer); this.timer = null; this.room.keep() } }
    c.end = () => { try { ws.close(4000, 'removed') } catch { /* already gone */ } }; ws.addEventListener('message', (e) => { try { this.room.recv(c, e.data) } catch (x) { console.error('A message was dropped', x) } }); ws.addEventListener('close', end); ws.addEventListener('error', end)
    this.timer ??= setInterval(() => this.room.tick(), 80); return new Response(null, { status: 101, webSocket: client })
  }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (u.pathname === '/admin/api') return env.WORLD.get(env.WORLD.idFromName('main')).fetch(req)
    if (u.pathname !== '/play') return env.ASSETS.fetch(req)
    const o = req.headers.get('origin'); if (o && new URL(o).host !== u.host) return new Response('Not from here', { status: 403 }) // only this game's own page may connect
    return env.WORLD.get(env.WORLD.idFromName('main')).fetch(req)
  },
}

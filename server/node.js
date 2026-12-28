// Runs the shared world and serves the finished game, with nothing to install:   npm run build && npm start
// Then everyone on the same Wi-Fi can open the address it prints. PORT and DATA can be set from outside.
// Voice chat needs a relay: put TURN_KEY_ID and TURN_KEY_API_TOKEN in a file called .dev.vars (docs/VOICE-SETUP.md).
// The owner's panel is at /admin. Its password is written to admin-key.txt beside the data, or set ADMIN_KEY.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash, randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Room } from './room.js'
import { adminCall } from './admin.js'
import { relay } from './turn.js'
import { VOICE } from '../src/words.js'

const here = path.dirname(fileURLToPath(import.meta.url)), dist = path.join(here, '../dist'), PORT = +process.env.PORT || 5190, file = process.env.DATA || path.join(here, 'data.json')
const store = {
  load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { if (e.code !== 'ENOENT') { console.error(`Could not read ${file}, so it is left alone and a new one is started beside it:`, e.message); fs.copyFileSync(file, `${file}.bad-${Date.now()}`) } return null } },
  save(d) { fs.writeFileSync(file + '.new', JSON.stringify(d)); fs.renameSync(file + '.new', file) },
}
// with a password made here, the panel only answers this computer: the connection is not encrypted. Set ADMIN_KEY (behind https) to open it from elsewhere
const keyFile = path.join(path.dirname(file), 'admin-key.txt'), own = !process.env.ADMIN_KEY
let KEY = process.env.ADMIN_KEY
if (own) { try { KEY = fs.readFileSync(keyFile, 'utf8').trim() } catch { /* first run */ } if (!KEY || KEY.length < 12) { KEY = randomBytes(12).toString('base64url'); fs.writeFileSync(keyFile, KEY + '\n') } }
try { process.loadEnvFile(path.join(here, '../.dev.vars')) } catch { /* no such file: no voice */ }
const room = new Room({ store, key: KEY, near: own, turn: VOICE ? relay(process.env) : null }); room.disk = () => { try { return fs.statSync(file).size } catch { return 0 } }; setInterval(() => room.tick(), 80)
function panel(q, r) {
  const who = q.socket.remoteAddress || '', reply = (status, data) => r.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(data))
  if (own && !/^(::1$|127\.|::ffff:127\.)/.test(who)) return reply(403, { error: 'The admin panel only opens on the computer running the game' })
  let body = ''; q.on('data', (d) => { body += d; if (body.length > 2000) q.destroy() })
  q.on('end', async () => reply(...await adminCall(room, { method: q.method, auth: q.headers.authorization, body, who }, KEY)))
}
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' }

const server = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname) } catch { r.writeHead(400).end(); return }
  if (p === '/health') return r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ players: room.people.size }))
  if (p === '/admin/api') return panel(q, r)
  const f = path.join(dist, p === '/' ? 'index.html' : p === '/admin' ? 'admin.html' : p); if (!f.startsWith(dist + path.sep)) return r.writeHead(403).end()
  fs.stat(f, (e, s) => { if (e || !s.isFile()) return r.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); r.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream', 'content-length': s.size, 'cache-control': p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff' }); fs.createReadStream(f).pipe(r) })
})

// --- WebSocket, just the parts a game needs: text messages, ping and close ---
const frame = (op, b) => { const n = b.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x80 | op; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x })(); return Buffer.concat([h, b]) }
const home = (a) => { a = String(a).replace(/^::ffff:/, ''); return a.includes(':') ? a.split(':').slice(0, 4).join(':') : a } // the newer long addresses change their second half all the time
server.on('upgrade', (q, s) => {
  const key = q.headers['sec-websocket-key'], origin = q.headers.origin
  let same = !origin; try { same ||= new URL(origin).host === q.headers.host || /^(localhost|127\.0\.0\.1)$/.test(new URL(origin).hostname) } catch { /* not an address */ }
  if (!key || !q.url.startsWith('/play') || !same) { s.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return } // only pages from this server may connect
  s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); s.setNoDelay(true)
  let buf = Buffer.alloc(0), text = [], size = 0, alive = true, closed = false
  const near = /^(::1$|127\.|::ffff:127\.)/.test(q.socket.remoteAddress || '') // the same computer. Everybody else: a scrambled form of their address, only used to keep a ban
  const c = room.open((m) => { if (!closed && s.writableLength < 2e6) s.write(frame(1, Buffer.from(m))) }, near, near ? '' : createHash('sha256').update(`${KEY} ${home(q.socket.remoteAddress)}`).digest('hex').slice(0, 24))
  const end = () => { if (closed) return; closed = true; clearInterval(beat); room.close(c); s.destroy() }
  const beat = setInterval(() => { if (!alive) return end(); alive = false; s.write(frame(9, Buffer.alloc(0))) }, 20000)
  c.end = () => setTimeout(end, 50)
  s.on('data', (d) => {
    alive = true; buf = buf.length ? Buffer.concat([buf, d]) : d
    while (buf.length >= 2) {
      const op = buf[0] & 15, fin = buf[0] & 128, masked = buf[1] & 128; let n = buf[1] & 127, o = 2
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4 } else if (n === 127) return end()
      if (!masked || n > 32768) return end(); if (buf.length < o + 4 + n) return
      const k = buf.subarray(o, o + 4), b = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) b[i] ^= k[i & 3]; buf = buf.subarray(o + 4 + n)
      if (op === 8) return end(); if (op === 9) { s.write(frame(10, b)); continue } if (op === 10) continue
      text.push(b); size += n; if (size > 65536) return end(); if (fin) { const m = Buffer.concat(text).toString(); text = []; size = 0; try { room.recv(c, m) } catch (e) { console.error('A message was dropped:', e) } }
    }
  })
  s.on('close', end); s.on('error', end)
})
const stop = () => { room.keep(); process.exit(0) }; process.on('SIGINT', stop); process.on('SIGTERM', stop)
server.listen(PORT, () => { console.log(`Moonjaw is running.\n  On this computer: http://localhost:${PORT}\n  Admin panel:      http://localhost:${PORT}/admin  (password: ${own ? keyFile : 'the ADMIN_KEY you set'})`); for (const l of Object.values(os.networkInterfaces()).flat()) if (l.family === 'IPv4' && !l.internal) console.log(`  On the same Wi-Fi: http://${l.address}:${PORT}`) })

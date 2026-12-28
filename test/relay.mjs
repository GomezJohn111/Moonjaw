// A tiny voice relay for trying voice chat on your own computer, without Cloudflare. For testing only: it has one fixed test password.
//   node test/relay.mjs      starts the relay and the shared world together (stop "npm run server" first), then in a second window: npm run dev
//   Open http://localhost:5183/?slot=a and http://localhost:5183/?slot=b, turn voice on in both, and see docs/VOICE-SETUP.md for what to check.
// It speaks the parts of TURN (RFC 8656) a browser needs, over UDP.
import dgram from 'node:dgram'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
const MAGIC = 0x2112a442, REALM = 'small-fry-test', USER = 'test', PASS = 'only-for-testing', KEY = createHash('md5').update(`${USER}:${REALM}:${PASS}`).digest(), NONCE = randomBytes(8).toString('hex')
const attr = (t, v) => { const h = Buffer.alloc(4); h.writeUInt16BE(t, 0); h.writeUInt16BE(v.length, 2); return Buffer.concat([h, v, Buffer.alloc((4 - (v.length % 4)) % 4)]) }
const xaddr = (ip, port) => { const b = Buffer.alloc(8); b[1] = 1; b.writeUInt16BE(port ^ (MAGIC >>> 16), 2); b.writeUInt32BE((ip.split('.').reduce((a, v) => a * 256 + +v, 0) ^ MAGIC) >>> 0, 4); return b }
const raddr = (b) => { const n = (b.readUInt32BE(4) ^ MAGIC) >>> 0; return { ip: [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.'), port: b.readUInt16BE(2) ^ (MAGIC >>> 16) } }
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b }
function pack(type, id, attrs, sign) { let body = Buffer.concat(attrs); const head = (n) => { const h = Buffer.alloc(8); h.writeUInt16BE(type, 0); h.writeUInt16BE(n, 2); h.writeUInt32BE(MAGIC, 4); return Buffer.concat([h, id]) }; if (sign) body = Buffer.concat([body, attr(8, createHmac('sha1', KEY).update(Buffer.concat([head(body.length + 24), body])).digest())]); return Buffer.concat([head(body.length), body]) }
export async function startRelay(ip, port = 3479) {
  const s = dgram.createSocket('udp4'), all = new Map(), seen = { clients: new Set(), relays: new Set(), bytes: 0, refused: 0 }
  s.on('message', async (m, from) => {
    const who = `${from.address}:${from.port}`, a = all.get(who), send = (b) => s.send(b, from.port, from.address)
    if (m.length >= 4 && m[0] >= 64 && m[0] < 128) { const p = a?.ch.get(m.readUInt16BE(0)); if (p) { const d = m.subarray(4, 4 + m.readUInt16BE(2)); seen.bytes += d.length; a.out.send(d, p.port, p.ip) } return }
    if (m.length < 20 || m.readUInt32BE(4) !== MAGIC) return; const type = m.readUInt16BE(0), id = m.subarray(8, 20), at = {}, peers = []; let sign = -1
    for (let o = 20; o + 4 <= m.length;) { const t = m.readUInt16BE(o), n = m.readUInt16BE(o + 2), v = m.subarray(o + 4, o + 4 + n); if (t === 8) sign = o; at[t] = v; if (t === 0x12) peers.push(raddr(v)); o += 4 + n + ((4 - (n % 4)) % 4) }
    if (type === 1) return send(pack(0x101, id, [attr(0x20, xaddr(from.address, from.port))]))
    if (type === 0x16) { if (a && at[0x13] && peers[0] && a.ok.has(peers[0].ip)) { seen.bytes += at[0x13].length; a.out.send(at[0x13], peers[0].port, peers[0].ip) } return }
    let good = false; if (sign > 0 && at[6]?.toString() === USER) { const h = Buffer.from(m.subarray(0, sign)); h.writeUInt16BE(sign - 20 + 24, 2); good = createHmac('sha1', KEY).update(h).digest().equals(at[8]) }
    if (!good) { seen.refused++; return send(pack(type | 0x110, id, [attr(9, Buffer.concat([Buffer.from([0, 0, 4, 1]), Buffer.from('Unauthorized')])), attr(0x14, Buffer.from(REALM)), attr(0x15, Buffer.from(NONCE))])) }
    if (type === 3) {
      let q = a; if (!q) { const out = dgram.createSocket('udp4'); q = { out, ok: new Set(), ch: new Map(), back: new Map() }; all.set(who, q); seen.clients.add(who); out.on('error', () => {}); out.on('message', (d, p) => { if (!q.ok.has(p.address)) return; const c = q.back.get(`${p.address}:${p.port}`); if (c) { const h = Buffer.alloc(4); h.writeUInt16BE(c, 0); h.writeUInt16BE(d.length, 2); send(Buffer.concat([h, d])) } else send(pack(0x17, randomBytes(12), [attr(0x12, xaddr(p.address, p.port)), attr(0x13, d)])) }); await new Promise((r) => out.bind(0, ip, r)); seen.relays.add(`${ip}:${out.address().port}`) }
      return send(pack(0x103, id, [attr(0x16, xaddr(ip, q.out.address().port)), attr(0x20, xaddr(from.address, from.port)), attr(0xd, u32(600))], true))
    }
    if (!a) return send(pack(type | 0x110, id, [attr(9, Buffer.from([0, 0, 4, 37]))], true))
    if (type === 4) { const life = at[0xd] ? at[0xd].readUInt32BE(0) : 600; if (!life) { a.out.close(); all.delete(who) } return send(pack(0x104, id, [attr(0xd, u32(life && 600))], true)) }
    for (const p of peers) a.ok.add(p.ip); if (type === 9 && peers[0]) { const c = at[0xc].readUInt16BE(0); a.ch.set(c, peers[0]); a.back.set(`${peers[0].ip}:${peers[0].port}`, c) } send(pack(type | 0x100, id, [], true))
  }); await new Promise((r) => s.bind(port, ip, r)); return { seen, stop: () => { for (const a of all.values()) a.out.close(); s.close() }, env: { TURN_TEST_URL: `turn:${ip}:${port}?transport=udp`, TURN_TEST_USER: USER, TURN_TEST_PASS: PASS } }
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const nets = Object.entries(os.networkInterfaces()).flatMap(([n, l]) => l.filter((x) => x.family === 'IPv4' && !x.internal).map((x) => [n, x.address])), ip = process.env.RELAY_IP || (nets.find(([n]) => /wi-?fi|wlan|en0|eth0/i.test(n)) || nets[0])?.[1]; if (!ip) { console.error('Connect this computer to a network first'); process.exit(1) }
  const r = await startRelay(ip); console.log(`Test voice relay on ${ip}:3479`); const child = spawn(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), '../server/node.js')], { stdio: 'inherit', env: { ...process.env, TURN_KEY_ID: '', TURN_KEY_API_TOKEN: '', ...r.env } })
  let last = ''; setInterval(() => { const x = `relay: ${r.seen.clients.size} browser connections, ${r.seen.relays.size} relay addresses, ${(r.seen.bytes / 1000).toFixed(0)} KB of sound passed on`; if (x !== last) console.log(last = x) }, 5000); child.on('exit', (c) => process.exit(c ?? 0)); process.on('SIGINT', () => child.kill())
}

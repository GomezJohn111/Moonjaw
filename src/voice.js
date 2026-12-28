// Optional voice chat. Off until you turn it on. Sound fades with distance, and always goes through a relay (Cloudflare Realtime TURN):
// your browser only ever talks to the relay, so no other player can learn your internet address. If the relay cannot be used there is no voice.
// There is no other way round on purpose. Never add a "stun" server or take out iceTransportPolicy.
import { R, angle, clamp } from './geo.js'
import { P } from './core.js'
import { crowd, muted } from './crowd.js'
import { net } from './net.js'
import { cleanIce, cleanSdp, relaysOnly } from './relay.js'

const peers = new Map(), rest = new Map(), FAR = 34; let ear = null, level = null, loud = 0, servers = null, until = 0, asked = null, renewing = 0; export const voice = { on: false, quiet: false, stream: null, peers, trouble() {} }
const secs = () => performance.now() / 1000
// the server hands out a pass for the relay. It works for two hours, and a fresh one is fetched before that
const ask = (more) => new Promise((ok) => { const end = (m) => { clearTimeout(late); asked = null; ok(m) }, late = setTimeout(() => end({ no: 'The voice relay did not answer, so voice stays off. Try again later' }), 12000); asked = end; net.send({ t: 'voice', on: true, ...(more && { more: true }) }) })
export function heardRelay(m) { asked?.(m) }
const take = (m) => { if (m.no) return m.no; servers = relaysOnly(m.s || []); until = secs() + (m.secs || 600); return servers.length ? '' : 'The voice relay is not ready, so voice stays off' }
function open() { // the one place a connection is made
  if (!servers?.length) throw new Error('no relay'); const c = new RTCPeerConnection({ iceServers: servers, iceTransportPolicy: 'relay' })
  if (c.getConfiguration().iceTransportPolicy !== 'relay') { c.close(); throw new Error('this browser cannot stay on the relay') } return c
}
// can this network reach the relay at all? Better to find out now than to stand there talking to nobody
const reach = () => new Promise((ok) => { let c; try { c = open() } catch { return ok(false) } const end = (v) => { clearTimeout(late); c.close(); ok(v) }, late = setTimeout(() => end(false), 9000); c.onicecandidate = (e) => { if (cleanIce(e.candidate)) end(true) }; c.addTransceiver('audio'); c.createOffer().then((o) => c.setLocalDescription(o)).catch(() => end(false)) })

export async function voiceOn() { // returns a sentence to show if it could not start
  if (!net.online) return 'Voice needs other players, and you are playing alone right now'
  if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) return 'Your browser only allows the microphone on a secure (https) address'
  const why = take(await ask()); if (why) { net.send({ t: 'voice', on: false }); return why }
  const stop = (x) => { net.send({ t: 'voice', on: false }); servers = null; return x }; if (!(await reach())) return stop('The voice relay cannot be reached from your network, so voice stays off. Everything else works as before')
  try { voice.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) } catch (e) { return stop(e.name === 'NotAllowedError' ? 'The microphone was not allowed' : 'No microphone was found') }
  if (!net.online) { voice.stream.getTracks().forEach((t) => t.stop()); return 'The connection was lost' }
  try { ear = new AudioContext(); const a = ear.createAnalyser(); a.fftSize = 512; ear.createMediaStreamSource(voice.stream).connect(a); level = { a, d: new Float32Array(512) } } catch { level = null }
  voice.on = true; voice.quiet = false; rest.clear(); net.send({ t: 'voice', on: true, live: true })
}
// is anything being said right now? Keeps saying yes for a moment, so the sign over your head does not flicker
export function talking(dt) { loud -= dt; if (voice.on && !voice.quiet && level) { level.a.getFloatTimeDomainData(level.d); let s = 0; for (const v of level.d) s += v * v; if (Math.sqrt(s / 512) > 0.012) loud = 0.45 } return voice.on && !voice.quiet && loud > 0 }
export function voiceOff(say = true) { voice.on = false; loud = 0; level = null; servers = null; ear?.close().catch(() => {}); ear = null; voice.stream?.getTracks().forEach((t) => t.stop()); voice.stream = null; for (const id of [...peers.keys()]) drop(id); if (say) net.send({ t: 'voice', on: false }) }
export function hush(q) { voice.quiet = q; voice.stream?.getAudioTracks().forEach((t) => (t.enabled = !q)) }
export function drop(id) { const p = peers.get(id); if (p) { peers.delete(id); p.c.close(); p.a.srcObject = null } }
function link(id) {
  const old = peers.get(id); if (old) return old
  const c = open(), a = new Audio(), p = { c, a, wait: [], at: secs() }; a.autoplay = true; peers.set(id, p)
  voice.stream.getTracks().forEach((t) => c.addTrack(t, voice.stream)); c.ontrack = (e) => { a.srcObject = e.streams[0]; a.play().catch(() => {}) }
  c.onicecandidate = (e) => { const ice = cleanIce(e.candidate?.toJSON()); if (ice) net.send({ t: 'rtc', to: id, d: { ice } }) }; c.onconnectionstatechange = () => { if (['failed', 'closed'].includes(c.connectionState) && peers.get(id) === p) drop(id) }; return p
}
const tell = (id, c) => { const sdp = cleanSdp(c.localDescription); if (sdp) net.send({ t: 'rtc', to: id, d: { sdp } }) }
export async function heardVoice({ from, d }) {
  if (!voice.on || !crowd.has(from) || muted.has(from)) return; const sdp = d.sdp && cleanSdp(d.sdp), ice = !sdp && cleanIce(d.ice); if (!sdp && !ice) return
  try {
    if (sdp?.type === 'offer' && peers.get(from)?.c.remoteDescription) drop(from) // they have started afresh
    if (!sdp && !peers.has(from)) return; const p = link(from), c = p.c
    if (sdp) { await c.setRemoteDescription(sdp); for (const i of p.wait.splice(0)) await c.addIceCandidate(i); if (sdp.type === 'offer') { await c.setLocalDescription(await c.createAnswer()); tell(from, c) } }
    else c.remoteDescription ? await c.addIceCandidate(ice) : p.wait.push(ice)
  } catch (e) { console.warn('Voice could not connect', e); drop(from) }
}
async function renew() { const why = take(await ask(true)); if (!voice.on) return; if (why) { voiceOff(); return voice.trouble(why) } for (const id of [...peers.keys()]) drop(id) } // everybody is joined up again with the new pass, which takes a second
let tick = 0
export function updateVoice(dt) {
  if (!voice.on || (tick += dt) < 0.25) return; tick = 0; const now = secs(); if (until - now < 600 && now > renewing) { renewing = now + 120; renew() }
  for (const id of [...peers.keys()]) if (!crowd.get(id)?.voice || muted.has(id)) drop(id) // muted: the connection itself goes, so neither hears the other
  for (const q of crowd.values()) {
    if (!q.voice || !q.dir || muted.has(q.id)) continue; const d = angle(q.dir, P.dir) * R, p = peers.get(q.id)
    if (!p && d < FAR + 6 && net.id < q.id && peers.size < 8 && !(rest.get(q.id) > now)) { try { const { c } = link(q.id); c.createOffer().then((o) => c.setLocalDescription(o)).then(() => tell(q.id, c)).catch(() => drop(q.id)) } catch { rest.set(q.id, now + 60) } } // the older player calls the newer one
    if (p) { p.a.volume = clamp(1.15 - d / FAR) ** 1.4; if (d > FAR + 20) drop(q.id); else if (p.c.connectionState !== 'connected' && now - p.at > 20) { drop(q.id); rest.set(q.id, now + 45) } } // no luck: a pause, then once more
  }
}

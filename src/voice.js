// Optional voice chat. Off until you turn it on. Sound goes straight between players and fades with distance.
import { R, angle, clamp } from './geo.js'
import { P } from './core.js'
import { crowd, muted } from './crowd.js'
import { net } from './net.js'

const peers = new Map(), FAR = 34; let ear = null, level = null, loud = 0; export const voice = { on: false, quiet: false, stream: null, peers }
export async function voiceOn() { // returns a sentence to show if it could not start
  if (!net.online) return 'Voice needs other players, and you are playing alone right now'
  if (!navigator.mediaDevices?.getUserMedia) return 'Your browser only allows the microphone on a secure (https) address'
  try { voice.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) } catch (e) { return e.name === 'NotAllowedError' ? 'The microphone was not allowed' : 'No microphone was found' }
  try { ear = new AudioContext(); const a = ear.createAnalyser(); a.fftSize = 512; ear.createMediaStreamSource(voice.stream).connect(a); level = { a, d: new Float32Array(512) } } catch { level = null }
  voice.on = true; voice.quiet = false; net.send({ t: 'voice', on: true })
}
// is anything being said right now? Keeps saying yes for a moment, so the sign over your head does not flicker
export function talking(dt) { loud -= dt; if (voice.on && !voice.quiet && level) { level.a.getFloatTimeDomainData(level.d); let s = 0; for (const v of level.d) s += v * v; if (Math.sqrt(s / 512) > 0.012) loud = 0.45 } return voice.on && !voice.quiet && loud > 0 }
export function voiceOff(say = true) { voice.on = false; loud = 0; level = null; ear?.close().catch(() => {}); ear = null; voice.stream?.getTracks().forEach((t) => t.stop()); voice.stream = null; for (const id of [...peers.keys()]) drop(id); if (say) net.send({ t: 'voice', on: false }) }
export function hush(q) { voice.quiet = q; voice.stream?.getAudioTracks().forEach((t) => (t.enabled = !q)) }
function drop(id) { const p = peers.get(id); if (p) { peers.delete(id); p.c.close(); p.a.srcObject = null } }
function link(id) {
  const old = peers.get(id); if (old) return old
  const nearby = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname), c = new RTCPeerConnection({ iceServers: nearby ? [] : [{ urls: 'stun:stun.cloudflare.com:3478' }] }), a = new Audio(), p = { c, a, wait: [] }; a.autoplay = true; peers.set(id, p)
  voice.stream.getTracks().forEach((t) => c.addTrack(t, voice.stream)); c.ontrack = (e) => { a.srcObject = e.streams[0]; a.play().catch(() => {}) }
  c.onicecandidate = (e) => { if (e.candidate) net.send({ t: 'rtc', to: id, d: { ice: e.candidate.toJSON() } }) }; c.onconnectionstatechange = () => { if (['failed', 'closed'].includes(c.connectionState)) drop(id) }; return p
}
export async function heardVoice({ from, d }) {
  if (!voice.on || !crowd.has(from)) return; const p = link(from), c = p.c
  try {
    if (d.sdp) { await c.setRemoteDescription(d.sdp); for (const i of p.wait.splice(0)) await c.addIceCandidate(i); if (d.sdp.type === 'offer') { await c.setLocalDescription(await c.createAnswer()); net.send({ t: 'rtc', to: from, d: { sdp: { type: c.localDescription.type, sdp: c.localDescription.sdp } } }) } }
    else if (d.ice) c.remoteDescription ? await c.addIceCandidate(d.ice) : p.wait.push(d.ice)
  } catch (e) { console.warn('Voice could not connect', e); drop(from) }
}
let tick = 0
export function updateVoice(dt) {
  if (!voice.on || (tick += dt) < 0.25) return; tick = 0
  for (const id of [...peers.keys()]) if (!crowd.get(id)?.voice) drop(id)
  for (const q of crowd.values()) {
    if (!q.voice || !q.dir) continue; const d = angle(q.dir, P.dir) * R, p = peers.get(q.id)
    if (!p && d < FAR + 6 && net.id < q.id && peers.size < 8) { const { c } = link(q.id); c.createOffer().then((o) => c.setLocalDescription(o)).then(() => net.send({ t: 'rtc', to: q.id, d: { sdp: { type: c.localDescription.type, sdp: c.localDescription.sdp } } })).catch(() => drop(q.id)) } // the older player calls the newer one
    if (p) { p.a.volume = muted.has(q.id) ? 0 : clamp(1.15 - d / FAR) ** 1.4; if (d > FAR + 20) drop(q.id) }
  }
}

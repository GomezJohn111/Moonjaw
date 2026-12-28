// Two-player voice check, for the browser console. How to use it: docs/VOICE-SETUP.md
//   In each window, before turning voice on:  const v = await import('/test/voice.js'); v.watch()
//   Later, in each window:  await v.report()
// watch(fake): fake = true plays a steady tone instead of using the microphone.
const pcs = [], Real = window.RTCPeerConnection, sent = [], got = []
export function watch(fake) {
  const g = window.__game; class Spy extends Real { constructor(c) { super(c); this.asked = c; pcs.push(this) } } window.RTCPeerConnection = Spy
  if (fake) navigator.mediaDevices.getUserMedia = async () => { const a = new AudioContext(), o = a.createOscillator(), d = a.createMediaStreamDestination(); o.connect(d); o.start(); a.resume(); return d.stream }
  const real = g.net.send; g.net.send = (m) => { if (m.t === 'rtc') sent.push(m); return real(m) }; const h = g.net.on.rtc; g.net.on.rtc = (m) => { got.push(m); h(m) }; return 'watching'
}
const kinds = (l) => { const t = JSON.stringify(l), c = [...t.matchAll(/candidate:[^"\\]*? typ (\w+)/g)].map((m) => m[1]); return Object.fromEntries([...new Set(c)].map((k) => [k, c.filter((x) => x === k).length])) }
const ips = (l) => [...new Set(JSON.stringify(l).replace(/a=fingerprint:.*?\\r/g, '').match(/\b\d{1,3}(\.\d{1,3}){3}\b|\b(?:[0-9a-f]{1,4}:){4,7}[0-9a-f]{0,4}\b/gi) || [])]
export async function report() {
  const links = []; for (const c of pcs) { const s = [...(await c.getStats()).values()], pair = s.find((x) => x.type === 'candidate-pair' && x.state === 'succeeded' && (x.nominated || x.selected)), of = (id) => s.find((x) => x.id === id), inn = s.find((x) => x.type === 'inbound-rtp'); links.push({ policy: c.getConfiguration().iceTransportPolicy, servers: c.asked.iceServers.flatMap((x) => x.urls), state: c.connectionState, mine: pair && of(pair.localCandidateId)?.candidateType, theirs: pair && of(pair.remoteCandidateId)?.candidateType, heardBytes: inn?.bytesReceived || 0, loudness: +(inn?.totalAudioEnergy || 0).toFixed(4) }) }
  return { links, sentKinds: kinds(sent), gotKinds: kinds(got), addressesISent: ips(sent), addressesIGot: ips(got) }
}

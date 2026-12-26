// Every sound is synthesised, so there are no audio files to load.
let ac, out, wet, sea, rain, gale, muted = false, buf
export function start() {
  if (ac) return ac.resume()
  ac = new (window.AudioContext || window.webkitAudioContext)()
  out = ac.createGain(); out.gain.value = muted ? 0 : 0.6; wet = ac.createBiquadFilter(); wet.type = 'lowpass'; wet.frequency.value = 20000; out.connect(wet).connect(ac.destination) // the filter closes when your head goes under
  buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const n = ac.createBufferSource(); n.buffer = buf; n.loop = true
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480
  sea = ac.createGain(); sea.gain.value = 0.05
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.025; lfo.connect(lg).connect(sea.gain); lfo.start()
  n.connect(f).connect(sea).connect(out); n.start()
  const loop = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random()); return g }
  rain = loop('highpass', 2400, 0.4); gale = loop('bandpass', 330, 0.9)
  setInterval(tune, 380)
}
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.6, ac.currentTime, 0.05) }
let wx = ''
export function weather(r, w, under) { if (!ac) return; const k = `${r.toFixed(2)}${w.toFixed(2)}${under}`; if (k === wx) return; wx = k; const t = ac.currentTime; rain.gain.setTargetAtTime(r * 0.085, t, 0.3); gale.gain.setTargetAtTime(Math.max(0, w - 0.25) * 0.20, t, 0.6); wet.frequency.setTargetAtTime(under ? 520 : 20000, t, 0.06) }
// a voice without words: a buzz shaped by two moving resonances, the way a mouth does it
const VOWELS = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [640, 1190]]
function say(pitch, dur, { vol = 0.1, v = Math.floor(Math.random() * 6), to = v, bend = 1, at = 0, size = 1 } = {}) {
  if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch, t); o.frequency.linearRampToValueAtTime(pitch * bend, t + dur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3)); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.linearRampToValueAtTime(0, t + dur)
  for (const i of [0, 1]) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7; f.frequency.setValueAtTime(VOWELS[v][i] * size, t); f.frequency.linearRampToValueAtTime(VOWELS[to][i] * size, t + dur); const k = ac.createGain(); k.gain.value = i ? 1.3 : 2.2; o.connect(f).connect(k).connect(g) } g.connect(out); o.start(t); o.stop(t + dur + 0.02)
}
// how each neighbour sounds: Marlow, Ines, Bram, Yuki, Tavi. pitch, liveliness, size of the mouth
const VOICES = [[104, 0.10, 0.84], [232, 0.24, 1.14], [128, 0.08, 0.90], [268, 0.20, 1.20], [172, 0.28, 1.02]]

function tone(freq, dur, { type = 'triangle', vol = 0.15, to, at = 0, attack = 0.005 } = {}) {
  if (!ac || muted) return
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02)
}
function burst(freq, dur, vol, type = 'bandpass', q = 1) {
  if (!ac || muted) return
  const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain()
  n.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  n.connect(f).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + dur)
}
export const sfx = {
  step: (wood, wet) => wet ? burst(900, 0.16, 0.12) : burst(wood ? 320 : 180, 0.07, wood ? 0.3 : 0.22, 'lowpass', 3),
  cast: () => burst(2200, 0.35, 0.12, 'bandpass', 0.7),
  plop: () => { tone(420, 0.16, { to: 130, vol: 0.25, type: 'sine' }); burst(1300, 0.25, 0.14) },
  nibble: () => tone(300, 0.08, { to: 220, vol: 0.12, type: 'sine' }),
  bite: () => { tone(660, 0.12, { vol: 0.2 }); tone(990, 0.2, { vol: 0.2, at: 0.09 }); burst(1500, 0.3, 0.18) },
  reel: () => burst(3200, 0.025, 0.1, 'bandpass', 6),
  splash: () => burst(1000, 0.4, 0.2),
  snap: () => { burst(2600, 0.08, 0.35); tone(300, 0.4, { to: 90, vol: 0.18 }) },
  win: (big) => [0, 4, 7, 12, ...(big ? [16, 19, 24] : [])].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.35, { at: i * 0.09, vol: 0.16 })),
  fizz: () => burst(2600, 0.7, 0.09, 'bandpass', 2), pop: () => { burst(160, 0.9, 0.55, 'lowpass', 1); burst(3200, 0.8, 0.07, 'highpass', 0.7) },
  coin: () => { tone(880, 0.1, { vol: 0.12 }); tone(1320, 0.22, { vol: 0.12, at: 0.07 }) },
  ui: () => tone(520, 0.06, { vol: 0.09 }),
  talk: (seed, ch = 'a') => { const [p, l, s] = VOICES[seed % 5], c = ch.toLowerCase().charCodeAt(0); if (ch < 'A') return; say(p * (1 + (((c * 7) % 11) / 11 - 0.5) * 2 * l), 0.075, { v: c % 6, to: (c * 5) % 6, vol: 0.13, size: s }) },
  // small noises you make yourself; g: girl, boy or neither
  hup: (g) => say(self(g) * 1.12, 0.1, { v: 3, to: 5, bend: 1.3, vol: 0.09 }), hoot: (g) => { say(self(g), 0.13, { v: 0, to: 1, bend: 1.35, vol: 0.13 }); say(self(g) * 1.35, 0.3, { v: 0, to: 0, bend: 1.12, at: 0.15, vol: 0.13 }) }, gasp: (g) => { burst(1700, 0.32, 0.22, 'bandpass', 1.2); say(self(g) * 1.2, 0.16, { v: 0, to: 3, bend: 0.8, at: 0.12, vol: 0.09 }) }, puff: (g) => say(self(g) * 0.9, 0.16, { v: 3, to: 4, bend: 0.8, vol: 0.05 }), hey: (g) => say(self(g), 0.26, { v: 1, to: 2, bend: 1.3, vol: 0.13 }),
  thunder: () => { burst(90, 2.6, 0.9, 'lowpass', 1); burst(240, 0.7, 0.35, 'lowpass', 1); setTimeout(() => burst(70, 2.2, 0.6, 'lowpass', 1), 420) }, bubble: () => tone(300 + Math.random() * 300, 0.09, { to: 900, vol: 0.05, type: 'sine' }), stroke: () => burst(850, 0.3, 0.09, 'bandpass', 0.9), pant: () => burst(1300, 0.2, 0.07, 'bandpass', 1.4),
  good: (n = 0) => tone(520 * 2 ** (n / 12), 0.16, { vol: 0.16 }),
  gold: () => { tone(880, 0.12, { vol: 0.16 }); tone(1318, 0.26, { vol: 0.16, at: 0.06 }) },
  miss: () => tone(190, 0.2, { to: 110, vol: 0.2 }),
  sling: () => { burst(1800, 0.09, 0.22, 'bandpass', 2); tone(320, 0.12, { to: 160, vol: 0.12 }) },
  harpoon: () => { burst(700, 0.25, 0.45, 'lowpass'); tone(130, 0.3, { to: 60, vol: 0.25 }) },
  swing: () => burst(900, 0.18, 0.16, 'bandpass', 0.8),
  hit: () => { burst(500, 0.12, 0.4, 'lowpass', 2); tone(240, 0.1, { to: 140, vol: 0.18 }) },
  hurt: () => { burst(400, 0.18, 0.45, 'lowpass', 2); tone(170, 0.25, { to: 90, vol: 0.22 }) },
  ko: () => [7, 4, 0, -5].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.3, { at: i * 0.14, vol: 0.15 })),
  thud: () => burst(160, 0.14, 0.5, 'lowpass', 2), tick: () => burst(1500, 0.04, 0.14, 'bandpass', 4),
  row: () => burst(700, 0.35, 0.08, 'bandpass', 0.8),
  door: () => { burst(260, 0.12, 0.3, 'lowpass', 4); tone(150, 0.2, { to: 210, vol: 0.06 }) },
  jump: () => tone(240, 0.14, { to: 420, vol: 0.09, type: 'sine' }),
}
const self = (g) => (g === 'girl' ? 268 : g === 'boy' ? 168 : 214)
// slow wandering pentatonic plucks
const scale = [0, 3, 5, 7, 10, 12, 15, 17]; let deg = 3, beat = 0; export const mood = { night: 0 }
function tune() {
  if (!ac || muted || document.hidden) return
  beat++
  const root = mood.night > 0.5 ? 196 : 233
  if (beat % 16 === 1) for (const n of [0, 7]) tone(root / 2 * 2 ** (n / 12), 5.5, { type: 'sine', vol: 0.05, attack: 1.2 })
  if (Math.random() < (beat % 4 === 0 ? 0.6 : 0.22)) { deg = Math.max(0, Math.min(7, deg + Math.floor(Math.random() * 5) - 2)); tone(root * 2 ** (scale[deg] / 12), 1.5, { vol: 0.045 }) }
}

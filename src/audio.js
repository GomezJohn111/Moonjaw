// Every sound is synthesised, so there are no audio files to load.
let doom, dreadful = 0, ac, out, fxOut, music, world, wet, sea, rain, hush, gale, roof, muted = false, vol = { all: 1, music: 1, world: 1, fx: 1 }, buf, drops = 0, indoors = false
export function start() {
  if (ac) return ac.resume()
  ac = new (window.AudioContext || window.webkitAudioContext)()
  out = ac.createGain(); out.gain.value = muted ? 0 : 0.6 * vol.all; fxOut = ac.createGain(); music = ac.createGain(); world = ac.createGain(); fxOut.gain.value = vol.fx; music.gain.value = vol.music; world.gain.value = vol.world; for (const g of [fxOut, music, world]) g.connect(out); wet = ac.createBiquadFilter(); wet.type = 'lowpass'; wet.frequency.value = 20000; out.connect(wet).connect(ac.destination) // the filter closes when your head goes under
  buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const n = ac.createBufferSource(); n.buffer = buf; n.loop = true
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480
  sea = ac.createGain(); sea.gain.value = 0.05
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.025; lfo.connect(lg).connect(sea.gain); lfo.start()
  n.connect(f).connect(sea).connect(world); n.start()
  const loop = (type, freq, q, top) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); if (top) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = top; f2.Q.value = 0.1; f.connect(f2).connect(g) } else f.connect(g); g.connect(world); s.start(0, Math.random()); g.tone = f.frequency; return g }
  rain = loop('lowpass', 620, 0.1, 900); hush = loop('bandpass', 340, 0.3, 700); gale = loop('bandpass', 330, 0.9)
  { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 190; doom = ac.createGain(); doom.gain.value = 0; for (const [hz, type, v] of [[36.7, 'sawtooth', 0.5], [38.4, 'sawtooth', 0.5], [55.2, 'sine', 0.9], [77.9, 'triangle', 0.35]]) { const o = ac.createOscillator(), k = ac.createGain(); o.type = type; o.frequency.value = hz; k.gain.value = v; o.connect(k).connect(f); o.start() } f.connect(doom).connect(world) }
  roof = loop('lowpass', 380, 0.2, 800)
  setInterval(tune, 380); setInterval(patter, 55)
}
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : 0.6 * vol.all, ac.currentTime, 0.05) }
export function loud(v) { vol = { ...vol, ...v }; if (!ac) return; const t = ac.currentTime; setMuted(muted); fxOut.gain.setTargetAtTime(vol.fx, t, 0.05); music.gain.setTargetAtTime(vol.music, t, 0.05); world.gain.setTargetAtTime(vol.world, t, 0.05) }
let wx = '', soft = 1
// What the rain falls on decides how it sounds. cut: how much of the brightness is left; v: how loud; drip: how high single drops ring
const RAIN = { harbor: { cut: 640, v: 1, drip: 0.85 }, lake: { cut: 500, v: 0.8, drip: 0.7 }, frost: { cut: 380, v: 0.5, drip: 0.55 }, tropic: { cut: 580, v: 0.9, drip: 0.75 }, fen: { cut: 440, v: 0.8, drip: 0.6 }, ember: { cut: 540, v: 0.7, drip: 0.65 }, town: { cut: 620, v: 0.9, drip: 0.8 }, open: { cut: 480, v: 0.9, drip: 0.55 } }
export function weather(r, w, under, room, at) {
  if (!ac) return; const q = RAIN[at] || RAIN.open; drops = under ? 0 : r * q.v; soft = q.drip; indoors = !!room; const k = `${r.toFixed(2)}${w.toFixed(2)}${under}${room}${at}`; if (k === wx) return; wx = k; const t = ac.currentTime
  rain.tone.setTargetAtTime(q.cut, t, 1.5); rain.gain.setTargetAtTime(r * q.v * (room ? 0.012 : 0.075), t, 1.6); hush.gain.setTargetAtTime(r * q.v * (room ? 0.008 : 0.06), t, 1.6); roof.gain.setTargetAtTime(r * (room ? 0.26 : 0.03), t, 0.8); gale.gain.setTargetAtTime(Math.max(0, w - 0.25) * 0.16, t, 0.6); wet.frequency.setTargetAtTime(under ? 520 : 20000, t, 0.06)
}
// single drops landing close by, round and quiet, on top of the wash of the rain
function patter() { if (!ac || muted || drops < 0.1 || document.hidden || Math.random() > drops * 0.42) return; const f = (300 + Math.random() * 430) * soft * (indoors ? 0.55 : 1); tone(f, 0.08, { to: f * 0.7, vol: (indoors ? 0.02 : 0.011) * (0.3 + Math.random()), type: 'sine', attack: 0.014, bus: world }) }
export function dread(v) { if (!ac || Math.abs(v - dreadful) < 0.02) return; dreadful = v; doom.gain.setTargetAtTime(v * 0.17, ac.currentTime, 1.2) } // a hum too low to place, over deep water
// water running off a hand: many tiny bubbles, each a short note that slides up. That, not hiss, is what makes a sound wet
function trickle(n, at, span, v, low = 380, high = 1000) { for (let i = 0; i < n; i++) { const u = Math.random(), f = low * (high / low) ** Math.random(); tone(f, 0.045 + Math.random() * 0.05, { to: f * (1.15 + Math.random() * 0.4), vol: v * (1 - u * 0.65) * (0.5 + Math.random() * 0.5), type: 'sine', at: at + u * span, attack: 0.004 }) } }
// a voice without words: a buzz shaped by two moving resonances, the way a mouth does it
const VOWELS = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [640, 1190]]
function say(pitch, dur, { vol = 0.1, v = Math.floor(Math.random() * 6), to = v, bend = 1, at = 0, size = 1 } = {}) {
  if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch, t); o.frequency.linearRampToValueAtTime(pitch * bend, t + dur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3)); g.gain.setValueAtTime(vol, t + dur * 0.55); g.gain.linearRampToValueAtTime(0, t + dur)
  for (const i of [0, 1]) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7; f.frequency.setValueAtTime(VOWELS[v][i] * size, t); f.frequency.linearRampToValueAtTime(VOWELS[to][i] * size, t + dur); const k = ac.createGain(); k.gain.value = i ? 1.3 : 2.2; o.connect(f).connect(k).connect(g) } g.connect(fxOut); o.start(t); o.stop(t + dur + 0.02)
}
// how each neighbour sounds: Marlow, Ines, Bram, Yuki, Tavi, Opal, Cole. pitch, liveliness, size of the mouth
const VOICES = [[104, 0.10, 0.84], [232, 0.24, 1.14], [128, 0.08, 0.90], [268, 0.20, 1.20], [172, 0.28, 1.02], [206, 0.12, 1.04], [92, 0.16, 0.8]]

function tone(freq, dur, { type = 'triangle', vol = 0.15, to, at = 0, attack = 0.005, bus = fxOut } = {}) {
  if (!ac || muted) return
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02)
}
function burst(freq, dur, vol, type = 'bandpass', q = 1, { at = 0, to = 0, attack = 0, bus = fxOut } = {}) {
  if (!ac || muted) return
  const t = ac.currentTime + at, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain()
  n.buffer = buf; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = q; if (attack) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack) } else g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  n.connect(f).connect(g).connect(bus); n.start(t, Math.random()); n.stop(t + dur)
}
export const sfx = {
  heart: (k = 1) => { tone(62, 0.13, { to: 44, vol: 0.2 * k, type: 'sine', attack: 0.012 }); tone(54, 0.13, { to: 38, vol: 0.14 * k, type: 'sine', at: 0.14, attack: 0.012 }) },
  // one footstep. on: what is underfoot; v: how loud
  step: (on, v = 1) => { const r = 0.88 + Math.random() * 0.24, k = v * (0.85 + Math.random() * 0.3)
    if (on === 'water') { burst(520 * r, 0.24, 0.13 * k, 'bandpass', 0.7, { attack: 0.03, to: 980 }) }
    else if (on === 'snow') { burst(820 * r, 0.15, 0.13 * k, 'lowpass', 0.6, { attack: 0.035, to: 420 }); burst(1050 * r, 0.11, 0.045 * k, 'bandpass', 0.9, { at: 0.06, attack: 0.03, to: 620 }) }
    else if (on === 'sand') burst(950 * r, 0.19, 0.12 * k, 'lowpass', 0.5, { attack: 0.045, to: 380 })
  }, // soil, grass, rock and boards are silent on purpose
  land: (on, v = 1) => { burst(120, 0.13, 0.16 * v, 'lowpass', 0.7, { attack: 0.012 }); sfx.step(on, v) },
  cast: () => burst(2200, 0.35, 0.12, 'bandpass', 0.7),
  plop: () => { tone(420, 0.16, { to: 130, vol: 0.25, type: 'sine' }); burst(1300, 0.25, 0.14) },
  nibble: () => tone(300, 0.08, { to: 220, vol: 0.12, type: 'sine' }),
  bite: () => { tone(660, 0.12, { vol: 0.2 }); tone(990, 0.2, { vol: 0.2, at: 0.09 }); burst(1500, 0.3, 0.18) },
  reel: () => burst(3200, 0.025, 0.1, 'bandpass', 6),
  splash: () => burst(1000, 0.4, 0.2),
  gong: () => { [131, 196, 262, 393].forEach((f, i) => tone(f, 2.2 - i * 0.35, { vol: 0.13 - i * 0.022, at: i * 0.03 })) },
  snap: () => { burst(2600, 0.08, 0.35); tone(300, 0.4, { to: 90, vol: 0.18 }) },
  win: (big) => [0, 4, 7, 12, ...(big ? [16, 19, 24] : [])].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.35, { at: i * 0.09, vol: 0.16 })),
  fizz: () => burst(2600, 0.7, 0.09, 'bandpass', 2), pop: () => { burst(160, 0.9, 0.55, 'lowpass', 1); burst(3200, 0.8, 0.07, 'highpass', 0.7) },
  coin: () => { tone(880, 0.1, { vol: 0.12 }); tone(1320, 0.22, { vol: 0.12, at: 0.07 }) },
  ui: () => tone(520, 0.06, { vol: 0.09 }),
  talk: (seed, ch = 'a') => { const [p, l, s] = VOICES[seed % 7], c = ch.toLowerCase().charCodeAt(0); if (ch < 'A') return; say(p * (1 + (((c * 7) % 11) / 11 - 0.5) * 2 * l), 0.075, { v: c % 6, to: (c * 5) % 6, vol: 0.13, size: s }) },
  pick: () => { tone(740, 0.09, { vol: 0.11, type: 'sine' }); tone(1110, 0.16, { vol: 0.1, at: 0.06, type: 'sine' }) }, warn: () => { for (const i of [0, 1, 2]) tone(440, 0.16, { type: 'square', vol: 0.055, at: i * 0.22, to: 330 }) }, boom: (k = 1) => { burst(75, 1.8, 0.8 * k, 'lowpass', 1); burst(300, 0.5, 0.25 * k, 'lowpass', 1) }, zap: () => { tone(1500, 0.2, { type: 'sawtooth', to: 160, vol: 0.075 }); tone(100, 0.42, { type: 'sawtooth', vol: 0.09 }); tone(151, 0.42, { type: 'square', vol: 0.03 }); for (let i = 0; i < 6; i++) burst(2400 + Math.random() * 2600, 0.03, 0.12, 'bandpass', 2, { at: i * 0.05 + Math.random() * 0.03 }); burst(150, 0.2, 0.4, 'lowpass', 1) },
  quack: () => { say(330, 0.16, { v: 0, to: 3, bend: 0.72, vol: 0.2, size: 1.1 }); say(300, 0.24, { v: 0, to: 3, bend: 0.6, vol: 0.2, size: 1.1, at: 0.2 }) }, shark: () => { for (let i = 0; i < 6; i++) tone(i % 2 ? 87 : 82, 0.2, { type: 'triangle', vol: 0.2, at: i * (0.34 - i * 0.025) }) }, roar: () => { say(62, 1.3, { v: 3, to: 0, bend: 0.7, vol: 0.34, size: 0.6 }); burst(180, 1.3, 0.35, 'lowpass', 1) }, bow: () => { tone(190, 0.18, { to: 90, vol: 0.2 }); burst(2600, 0.14, 0.13) }, magic: () => [0, 7, 12, 19].forEach((n, i) => tone(330 * 2 ** (n / 12), 0.3, { at: i * 0.05, vol: 0.09, type: 'sine' })), craft: () => { burst(700, 0.07, 0.3); setTimeout(() => burst(900, 0.07, 0.3), 160); setTimeout(() => tone(990, 0.25, { vol: 0.12 }), 330) },
  dev: () => { [0, 3, 7, 12, 15, 19].forEach((n, i) => tone(131 * 2 ** (n / 12), 1.4, { type: 'sawtooth', at: i * 0.12, vol: 0.055, attack: 0.05 })); burst(70, 2.6, 0.7, 'lowpass', 1) }, chomp: () => burst(700, 0.1, 0.25, 'bandpass', 2), pet: (id) => ({ sheep: () => say(300, 0.5, { v: 1, to: 1, bend: 0.94, vol: 0.12 }), frogling: () => { tone(150, 0.12, { type: 'square', to: 230, vol: 0.06 }); tone(150, 0.14, { type: 'square', to: 240, vol: 0.06, at: 0.17 }) }, penguin: () => say(230, 0.3, { v: 3, to: 0, bend: 1.2, vol: 0.1 }), fox: () => say(420, 0.16, { v: 0, to: 1, bend: 1.4, vol: 0.09 }) }[id] || (() => { tone(1100, 0.08, { to: 1500, vol: 0.09, type: 'sine' }); tone(1250, 0.1, { to: 1650, vol: 0.08, at: 0.1, type: 'sine' }) }))(),
  // small noises you make yourself; g: girl, boy or neither
  hup: (g) => say(self(g) * 1.12, 0.1, { v: 3, to: 5, bend: 1.3, vol: 0.09 }), hoot: (g) => { say(self(g), 0.13, { v: 0, to: 1, bend: 1.35, vol: 0.13 }); say(self(g) * 1.35, 0.3, { v: 0, to: 0, bend: 1.12, at: 0.15, vol: 0.13 }) }, gasp: (g) => { burst(1700, 0.32, 0.22, 'bandpass', 1.2); say(self(g) * 1.2, 0.16, { v: 0, to: 3, bend: 0.8, at: 0.12, vol: 0.09 }) }, puff: (g) => say(self(g) * 0.9, 0.16, { v: 3, to: 4, bend: 0.8, vol: 0.05 }), hey: (g) => say(self(g), 0.26, { v: 1, to: 2, bend: 1.3, vol: 0.13 }),
  groan: (v = 1) => { const p = 40 + Math.random() * 12; say(p, 3.2, { v: 3, to: 4, bend: 0.72, vol: 0.3 * v, size: 0.5 }); say(p * 1.51, 2.6, { v: 4, to: 3, bend: 1.2, vol: 0.12 * v, size: 0.55, at: 0.35 }); burst(110, 3, 0.25 * v, 'lowpass', 1.2, { attack: 0.8 }) },
  heart: () => { tone(58, 0.16, { to: 38, vol: 0.3, type: 'sine' }); tone(50, 0.2, { to: 34, vol: 0.22, type: 'sine', at: 0.24 }) },
  gape: () => { burst(140, 1.5, 0.5, 'lowpass', 1.4, { attack: 1.1, to: 420 }); say(52, 1.5, { v: 0, to: 3, bend: 1.7, vol: 0.3, size: 0.6 }) },
  chomp2: () => { burst(90, 0.5, 0.9, 'lowpass', 1); burst(1400, 0.09, 0.3, 'bandpass', 1.4); tone(120, 0.24, { to: 45, vol: 0.35 }); burst(520, 0.3, 0.3, 'bandpass', 0.8, { at: 0.06 }) },
  crackle: (v = 1) => { for (let i = 0; i < 3; i++) burst(3200 + Math.random() * 2600, 0.022, 0.07 * v, 'bandpass', 2.4, { at: i * 0.03 + Math.random() * 0.03 }); tone(118, 0.09, { type: 'sawtooth', vol: 0.022 * v }) },
  thunder: () => { burst(90, 2.6, 0.9, 'lowpass', 1); burst(240, 0.7, 0.35, 'lowpass', 1); setTimeout(() => burst(70, 2.2, 0.6, 'lowpass', 1), 420) }, bubble: () => tone(300 + Math.random() * 300, 0.09, { to: 900, vol: 0.05, type: 'sine' }), stroke: (v = 1) => { const r = 0.88 + Math.random() * 0.24; burst(820 * r, 0.36, 0.17 * v, 'lowpass', 0.6, { attack: 0.06, to: 260 }); tone(250 * r, 0.16, { to: 130 * r, vol: 0.045 * v, type: 'sine', attack: 0.03 }); trickle(11, 0.09, 0.38, 0.05 * v) }, // a hand goes in, then water runs off it
  kick: () => { burst(230, 0.2, 0.13, 'lowpass', 0.7, { attack: 0.05, to: 120 }); trickle(4, 0.04, 0.26, 0.05, 260, 620) }, clink: (v = 1) => { tone(1850 + Math.random() * 160, 0.16, { to: 1500, vol: 0.05 * v, type: 'triangle' }); burst(2600, 0.04, 0.16 * v, 'bandpass', 2) }, scorch: () => burst(3000, 0.5, 0.14, 'highpass', 0.7, { to: 1200 }), bitten: () => { burst(520, 0.09, 0.5, 'bandpass', 2); burst(260, 0.16, 0.5, 'lowpass', 2, { at: 0.07 }) }, pant: () => burst(1300, 0.2, 0.07, 'bandpass', 1.4),
  good: (n = 0) => tone(520 * 2 ** (n / 12), 0.16, { vol: 0.16 }),
  gold: () => { tone(880, 0.12, { vol: 0.16 }); tone(1318, 0.26, { vol: 0.16, at: 0.06 }) },
  miss: () => tone(190, 0.2, { to: 110, vol: 0.2 }),
  sling: () => { burst(1800, 0.09, 0.22, 'bandpass', 2); tone(320, 0.12, { to: 160, vol: 0.12 }) },
  harpoon: () => { burst(700, 0.25, 0.45, 'lowpass'); tone(130, 0.3, { to: 60, vol: 0.25 }) },
  swing: () => burst(900, 0.18, 0.16, 'bandpass', 0.8),
  whack: (k = 1) => { burst(120, 0.16, 0.75 * k, 'lowpass', 1.6); burst(1900, 0.035, 0.34 * k, 'bandpass', 1.1); burst(620, 0.12, 0.3 * k, 'lowpass', 2, { at: 0.012 }); tone(210, 0.13, { to: 82, vol: 0.24 * k }); burst(3400, 0.12, 0.05 * k, 'highpass', 0.7, { at: 0.03 }) }, windup: () => burst(420, 0.13, 0.1, 'bandpass', 0.9, { attack: 0.09, to: 760 }),
  latch: (i = 0) => { burst(900 + i * 240, 0.03, 0.26, 'bandpass', 3); tone(150 + i * 26, 0.06, { to: 105, vol: 0.14 }) }, creak: () => { for (let i = 0; i < 6; i++) tone(170 + i * 23 + Math.random() * 14, 0.05, { type: 'sawtooth', vol: 0.03, at: i * 0.05 }); burst(520, 0.34, 0.07, 'bandpass', 5, { attack: 0.12, to: 980 }) },
  pop: (gold) => { burst(140, 0.22, 0.6, 'lowpass', 1.4); burst(1500, 0.06, 0.24, 'bandpass', 1); [0, 4, 7, 12, 16, ...(gold ? [19, 24] : [])].forEach((n, i) => tone(523 * 2 ** (n / 12), 0.5, { at: 0.04 + i * 0.045, vol: 0.085, type: 'sine' })); for (let i = 0; i < (gold ? 16 : 8); i++) tone(1900 + Math.random() * 1700, 0.09, { type: 'sine', vol: 0.045, at: 0.12 + i * 0.05 + Math.random() * 0.03 }) },
  set: (k = 1) => { burst(2400, 0.05, 0.2, 'bandpass', 1.6); tone(180, 0.18, { to: 420, vol: 0.13 * k }); burst(700, 0.2, 0.16, 'bandpass', 0.8, { to: 1800 }) }, heave: (g, k = 1) => { const p = self(g) * (0.8 + Math.random() * 0.12); say(p, 0.22 + k * 0.16, { v: 3, to: 4, bend: 0.78, vol: 0.06 + 0.05 * k }) }, strain: (k = 1) => tone(240 + k * 420 + Math.random() * 30, 0.1, { type: 'sawtooth', vol: 0.012 + 0.016 * k, to: 260 + k * 460 }),
  hit: () => { burst(500, 0.12, 0.4, 'lowpass', 2); tone(240, 0.1, { to: 140, vol: 0.18 }) },
  hurt: () => { burst(400, 0.18, 0.45, 'lowpass', 2); tone(170, 0.25, { to: 90, vol: 0.22 }) },
  ko: () => [7, 4, 0, -5].forEach((n, i) => tone(392 * 2 ** (n / 12), 0.3, { at: i * 0.14, vol: 0.15 })),
  glass: () => { for (let i = 0; i < 7; i++) burst(2600 + Math.random() * 3800, 0.09, 0.16, 'bandpass', 9, { at: i * 0.028 + Math.random() * 0.02 }); burst(5200, 0.12, 0.22, 'highpass', 0.8) }, crack: () => { burst(700, 0.07, 0.5, 'bandpass', 1.4); burst(240, 0.16, 0.5, 'lowpass', 1.6); burst(1300, 0.05, 0.3, 'bandpass', 2, { at: 0.05 }) },
  thud: () => burst(160, 0.14, 0.5, 'lowpass', 2), tick: () => burst(1500, 0.04, 0.14, 'bandpass', 4),
  row: () => burst(700, 0.35, 0.08, 'bandpass', 0.8),
  door: () => { burst(260, 0.12, 0.3, 'lowpass', 4); tone(150, 0.2, { to: 210, vol: 0.06 }) },
  jump: () => tone(240, 0.14, { to: 420, vol: 0.09, type: 'sine' }), boing: () => { tone(160, 0.32, { to: 620, vol: 0.2, type: 'sine' }); tone(320, 0.2, { to: 900, vol: 0.07, at: 0.04 }) },
}
const self = (g) => (g === 'girl' ? 268 : g === 'boy' ? 168 : 214)
// slow wandering pentatonic plucks
const scale = [0, 3, 5, 7, 10, 12, 15, 17]; let deg = 3, beat = 0; export const mood = { night: 0 }
function tune() {
  if (!ac || muted || document.hidden) return
  beat++
  const root = mood.night > 0.5 ? 196 : 233
  if (beat % 16 === 1) for (const n of [0, 7]) tone(root / 2 * 2 ** (n / 12), 5.5, { type: 'sine', vol: 0.05, attack: 1.2, bus: music })
  if (Math.random() < (beat % 4 === 0 ? 0.6 : 0.22)) { deg = Math.max(0, Math.min(7, deg + Math.floor(Math.random() * 5) - 2)); tone(root * 2 ** (scale[deg] / 12), 1.5, { vol: 0.045, bus: music }) }
}

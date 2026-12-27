// The giant and the expeditions, played by a robot:  await import('/test/together.js')
await import('/test/seven.js'); const g = window.__game, { ll } = await import('/src/geo.js'); window.ll = ll
const room = g.net.room, v0 = g.net.now(); window.vt = v0; g.net.now = () => window.vt; room.now = () => window.vt * 1000
const step1 = g.step; g.step = (dt) => { window.vt += dt; if ((window.tk = (window.tk || 0) + 1) % 5 === 0) room.tick(); step1(dt) }
window.big = async (id = 'gran') => { room.giant = null; g.G.shift = 0; room.summon(id, ll(-17, 3).toArray(), 'off the jetty at Pelican Quay'); await run(0.2) }
window.tugging = async (max = 120, late = 0.25) => { const s0 = window.vt; let on = null, snaps = 0; while (g.giant.g && window.vt - s0 < max) { if (g.G.mode === 'walk') { if (on !== null) snaps++; g.release(); await run(0.1); await tap(); on = 0 } const s = (window.vt - g.giant.g.start) % 8, want = s > late && s < 5.2 + late; if (want) g.press(); else g.release(); await run(1 / 30) } g.release(); return { secs: +(window.vt - s0).toFixed(1), snaps, left: !!g.giant.g } }

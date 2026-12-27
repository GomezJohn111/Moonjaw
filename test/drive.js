// Helpers for trying the game by hand from the browser console:  await import('/test/drive.js')
// Time is stepped by code, so results do not depend on how often the browser draws.
while (!window.__game) await new Promise((r) => setTimeout(r, 200))
const g = window.__game
export const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0) })
window.run = async (sec, keys = '') => { for (const k of keys.split(' ')) if (k) g.keys[k] = true; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { g.step(1 / 60); g.world.garden(g.P.dir, 1); if (i % 10 === 0) await breathe() } for (const k of keys.split(' ')) if (k) g.keys[k] = false; g.draw(); return `${g.G.mode} h ${g.P.h.toFixed(2)} v ${g.P.speed.toFixed(1)}` }
window.visit = async (id, x, z, yaw = 0, p = 0.3, zoom = 7) => { if (g.P.boat) g.leaveBoat(true); const d = g.offset(g.region[id].dir, x, z); g.put(d); const f = g.offset(d, Math.sin(yaw), Math.cos(yaw)).sub(d).normalize(); g.P.face.copy(f); g.camF.copy(f); g.look(p, zoom); g.snap(); g.world.garden(d, 999); await run(0.1); g.snap(); g.draw() }
window.tap = async () => { g.press(); g.step(1 / 60); g.release(); g.step(1 / 60); await breathe() }
if (g.G.mode === 'title') { g.begin(); await new Promise((r) => { const w = () => (g.net.id ? r() : setTimeout(w, 50)); w() }) }
let clock = g.net.now(); if (!g.net.online) g.net.now = () => clock
if (g.net.room) { const r = g.net.room, recv = r.recv; r.recv = (c, m) => { c.tick = -1e9; recv.call(r, c, m) } } // stepped time sends faster than the message limit allows
const step0 = g.step; g.step = (dt) => { clock += dt; step0(dt) } // birds and the sun follow stepped time too
await run(0.3)
// fish once: cast, wait, strike, then work the reel meter. slip: seconds you are late to let go when it runs
window.fish = async (slip = 0.15, ms = 0.9) => {
  g.press(); await run(ms); g.release(); let t = 0; while (g.G.mode !== 'bite' && t < 40) { g.step(1 / 60); t += 1 / 60; if (Math.round(t * 60) % 20 === 0) await breathe(); if (g.G.mode === 'walk') return 'no cast' }
  if (window.pauseAt === 'bite') return 'bite'; await tap(); const F = g.G.fight; if (!F || g.G.mode !== 'reel') return 'missed'; if (window.pauseAt === 'reel') return 'reel'; let secs = 0, late = 0
  while (g.G.mode === 'reel' && secs < 120) { const bad = F.run || F.wrap || F.stuck; late = bad ? late + 1 / 60 : 0; const st = Math.abs(F.lat) > 0.45 ? -Math.sign(F.lat) : 0; g.keys.KeyA = st < 0; g.keys.KeyD = st > 0; if (F.stuck) { if (Math.round(secs * 60) % 15 === 0) { g.release(); g.press() } } else (bad ? late < slip && F.tension < 0.9 : F.tension < 0.68) ? g.press() : g.release(); g.step(1 / 60); secs += 1 / 60; if (Math.round(secs * 60) % 30 === 0) await breathe(); if (window.pauseAt === 'mid' && secs > (window.midAt || 3)) return 'mid' } g.release(); g.keys.KeyA = g.keys.KeyD = false
  const out = `${F.f.name} ${F.cm} cm rare ${F.f.rare}: ${g.G.mode} in ${secs.toFixed(1)}s`; if (g.G.mode === 'show' && window.pauseAt !== 'show') { g.shut(); await run(0.2) } return out
}
// hold the weapon on the nearest bird the way a person would: cross on the bird, no leading
window.shoot = async (maxd = 30, hold = 0.9) => {
  g.press(); await run(0.2); let b = null, bd = 1e9; for (const q of g.flock) { if (q.back > g.G.now) continue; const d = g.where(q, g.G.now).distanceTo(g.P.mid); if (d < bd) { bd = d; b = q } } if (bd > maxd) { g.G.stop(); return null }
  for (let k = 0; k < hold * 60; k++) { const v = g.where(b, g.G.now).clone().sub(g.cam.position).normalize(), u = g.P.dir; g.camF.copy(v).addScaledVector(u, -v.dot(u)).normalize(); g.aim(Math.asin(v.dot(u))); g.step(1 / 60) } const n = g.save.coins + g.save.bag.length, was = b.back; g.release(); await run(0.8); return { m: +bd.toFixed(1), hit: b.back !== was || g.save.coins + g.save.bag.length !== n }
}
// walk where the arrow points, the way a person holding W and Shift would
window.follow = async (max = 90, stop = 2) => {
  const { P } = g; let t = 0, stuck = 0, last = P.dir.clone(), jumps = 0
  g.keys.KeyW = g.keys.ShiftLeft = true
  while (t < max) { const to = g.goal(); if (!to || (g.angle(to, P.dir) * 120 < stop && g.angle(g.target() || to, P.dir) * 120 < stop)) break
    const v = to.clone().sub(P.dir); v.addScaledVector(P.dir, -v.dot(P.dir)).normalize(); if (stuck > 0.6) { v.applyAxisAngle(P.dir, Math.sin(t * 1.3) > 0 ? 1.2 : -1.2) } g.camF.lerp(v, 0.15); g.step(1 / 60); g.world.garden(P.dir, 1); t += 1 / 60
    if (Math.round(t * 60) % 30 === 0) { const m = g.angle(last, P.dir) * 120; stuck = m < 0.7 ? stuck + 0.5 : Math.max(0, stuck - 0.25); if (m < 0.7) jumps++; last = P.dir.clone(); await breathe() } }
  g.keys.KeyW = g.keys.ShiftLeft = false; g.draw(); return `${t.toFixed(0)}s, ${jumps} snags, ${(g.angle(g.target() || P.dir, P.dir) * 120).toFixed(1)} m away in ${g.regionAt(P.dir).name}`
}
window.chatter = async () => { await run(0.1); await tap(); let n = 0; while (g.ui.advance && n++ < 40) { g.ui.advance(); await breathe() } await run(0.2); return g.ui.panel ? document.querySelector('#sheet h2').textContent : g.G.mode }
// stand where the wanted fish lives and catch until the job is done
window.job = async (id) => { const n = g.npcs.find((q) => q.id === id), rid = n.quest.need === 'any' ? 'harbor' : g.FISH.find((f) => f.id === n.quest.need).at; let tries = 0
  const c = g.region[rid].dir; let s; out: for (let m = 3; m < 55; m += 1.5) for (let a = 0; a < 6.28; a += 0.3) { const d = g.offset(c, Math.cos(a) * m, Math.sin(a) * m), h = g.ground(d).h; if (h < 0.05 || h > 1.6) continue; for (let y = 0; y < 6.28; y += 0.5) if ([4, 6, 7].every((k) => { const q = g.offset(d, Math.sin(y) * k, Math.cos(y) * k); return g.fishable(q) && g.watersAt(q).id === rid })) { s = [Math.cos(a) * m, Math.sin(a) * m, y]; break out } }
  await visit(rid, ...s); g.wield('rod'); while (g.save.quests[id].s === 'on' && tries++ < 30) { await fish(); if (g.ui.panel) { g.shut(); await run(0.2) } } return `${tries} fish` }

// row ashore at eight places round every island, get out, then get back in and leave again
window.ferry = async (ids = ['fen', 'ember', 'frost', 'tropic', 'lake']) => {
  const { P } = g, b = g.boats[0], srv = g.net.room.boats[0], bad = []; let tried = 0; const wait = () => new Promise((r) => setTimeout(r, 15))
  for (const id of ids) for (let k = 0; k < 8; k++) {
    const a = k / 8 * 6.283, c = g.region[id].dir, at = (m) => g.offset(c, Math.cos(a) * m, Math.sin(a) * m); let s = 0; for (let m = 75; m > 12; m -= 0.5) if (g.height(at(m)) > -0.3) { s = m; break }
    const start = at(s + 12); if (!s || g.height(start) > -1) continue; tried++; if (P.boat) { g.net.send({ t: 'ashore' }); await wait(); P.boat = null }
    b.dir.copy(start); b.face.copy(c).sub(start); b.face.addScaledVector(start, -b.face.dot(start)).normalize(); b.to = null; g.put(start); srv.d = start.toArray(); srv.f = b.face.toArray(); srv.s = [0, 0]; b.seats = [0, 0]
    g.board(b); await wait(); if (P.boat !== b) { bad.push([id, k, 'could not board']); continue } await run(5, 'KeyW'); g.alt(); await run(0.1); await wait(); if (P.boat) { bad.push([id, k, 'could not get out']); continue }
    const q = g.angle(P.dir, b.dir) * 120, h = +g.height(b.dir).toFixed(1); g.alt(); await run(0.1); await wait(); if (P.boat !== b) { bad.push([id, k, 'no way back in', +q.toFixed(1), h]); continue }
    const p0 = b.dir.clone(); await run(4, 'KeyS'); const m = g.angle(p0, b.dir) * 120; if (m < 1.5) bad.push([id, k, 'stuck', +m.toFixed(1), h])
  }
  return JSON.stringify({ tried, bad })
}
// look closely at the nearest fish from above: puts the camera there and pauses the game's own drawing
window.peek = (up = 3, back = 2.5) => { const s = g.shoal.filter((q) => q.dir).sort((a, b) => g.angle(a.dir, g.P.dir) - g.angle(b.dir, g.P.dir))[0]; if (!s) return 'none'; const c = g.cam, p = s.dir.clone().multiplyScalar(120 + s.h); window.requestAnimationFrame = () => 0; c.position.copy(s.dir).multiplyScalar(120 + up).addScaledVector(g.P.face, -back); c.up.copy(s.dir); c.lookAt(p); c.updateMatrixWorld(); g.draw(); return `len ${s.len.toFixed(2)} at ${s.h.toFixed(2)}, floor ${g.height(s.dir).toFixed(2)}, ${(g.angle(s.dir, g.P.dir) * 120).toFixed(0)} m off` }
// jump the clock until the sun stands where you want it: e is its height here (-1..1), rising or setting
window.sun = async (e, rising) => { const s = g.net; let best = [9, 0]; const D = 600, base = clock, d = g.P.dir; for (let k = 0; k < 600; k++) { const a = ((base + k) / D % 1) * Math.PI * 2 + window.sunOff, v = [Math.sin(a) * 0.94, 0.3, Math.cos(a) * 0.94], l = Math.hypot(...v), h = (v[0] * d.x + v[1] * d.y + v[2] * d.z) / l, up = Math.cos(a) * d.x - Math.sin(a) * d.z > 0; if (up === rising && Math.abs(h - e) < best[0]) best = [Math.abs(h - e), k] } clock += best[1]; await run(0.4); return best }
// follow the real clock instead of stepped time: things that happen to everybody run on the server's clock
window.live = async (sec) => { let l = performance.now(); const e = l + sec * 1000; while (performance.now() < e) { await new Promise((r) => setTimeout(r, 14)); const n = performance.now(); g.step(Math.min(0.05, (n - l) / 1000)); l = n } g.draw() }
window.zz = (ms) => new Promise((r) => setTimeout(r, ms))
// turn to face a spot on the planet
window.face = (d, p = 0.2, zoom = 8) => { const f = d.clone().sub(g.P.dir); f.addScaledVector(g.P.dir, -f.dot(g.P.dir)).normalize(); g.P.face.copy(f); g.camF.copy(f); g.look(p, zoom); g.snap() }

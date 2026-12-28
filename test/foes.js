// Close-ups of the creatures that bite:  await import('/test/foes.js'); await foe('serpent')   (also grey, jelly, kraken, arms)
const g = window.__game; await import('/test/together.js'); const V = g.P.dir.constructor, raf = window.requestAnimationFrame, pos = (o) => { o.updateMatrixWorld(true); return new V().setFromMatrixPosition(o.matrixWorld) }
g.shut(); document.getElementById('ui').style.opacity = 0
const near = async (id, off, secs) => { window.requestAnimationFrame = raf; const z = g.zones.find((q) => q.id === id); g.put(g.offset(z.d, off, 0)); for (let k = 0; k < 120; k++) { g.step(0.001); if (g.U.uSun.value.dot(g.P.dir) > 0.75) break; g.G.shift += 5 } g.P.hp = 100; await window.run(secs); return z }
const aim = (p, from) => { const c = g.cam, n = requestAnimationFrame(() => 0); for (let i = 0; i < 9; i++) cancelAnimationFrame(n - i); window.requestAnimationFrame = () => 0; c.position.copy(from); c.up.copy(from).normalize(); c.lookAt(p); c.updateMatrixWorld(true); g.draw() }
const by = (c, u, f, up, fwd, side) => c.clone().addScaledVector(u, up).addScaledVector(f, fwd).addScaledVector(new V().crossVectors(f, u).normalize(), side)
window.foe = async (id) => {
  if (id === 'grey') { const s = (await near('grey', 30, 1.2)).live.all[0], c = pos(s.g), u = c.clone().normalize(); s.g.open(0.9); return aim(c, by(c, u, s.f, 0.3, 3.4, -4.6)) }
  if (id === 'jelly') { const j = (await near('jelly', 28, 1)).live.all.slice().sort((a, b) => b.h - a.h)[3], c = pos(j.g), u = c.clone().normalize(), f = new V(0, 0, 1).applyQuaternion(j.g.m.getWorldQuaternion(j.g.quaternion.clone())); return aim(by(c, u, f, -0.4, 0, 0), by(c, u, f, 0.1, 3.4, 0.6)) }
  if (id === 'serpent') { const L = (await near('serpent', 20, 5)).live, h = pos(L.head), u = h.clone().normalize(); L.head.open(0.8); return aim(by(h, u, L.f, 2.5, -2, 0), by(h, u, L.f, 4.5, 7, -15)) }
  if (id === 'kraken') { const L = (await near('kraken', 14, 6)).live, c = pos(L.deep), u = c.clone().normalize(); return aim(by(c, u, L.f, 1, 0, 0), by(c, u, L.f, 7, 11, 0)) }
  const L = (await near('kraken', 5, 4)).live, u = g.P.dir, p = u.clone().multiplyScalar(120); return aim(by(p, u, L.f, 1, 0, 0), by(p, u, L.f, 6, 0, 13))
}

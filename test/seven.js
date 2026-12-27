// Quick set-up for looking at anything:  await import('/test/seven.js')
await import('/test/drive.js'); await import('/test/look.js'); await import('/test/deep.js')
const g = window.__game; g.save.seen = true; g.shut?.(); await run(0.2); if (g.G.mode !== 'walk') g.shut?.(); await fine()
window.near = (l, d = g.P.dir) => [...l].sort((a, b) => g.angle(a.d, d) - g.angle(b.d, d))[0]
window.face3 = (p) => { const u = g.P.dir, v = p.clone().normalize().sub(u); v.addScaledVector(u, -v.dot(u)).normalize(); g.P.face.copy(v); g.camF.copy(v); g.snap() }

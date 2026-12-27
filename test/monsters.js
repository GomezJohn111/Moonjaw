// The big animals up close, held still:  await import('/test/monsters.js'); await zoo()   needs drive.js and look.js first
const g = window.__game, D = await import('/src/danger.js')
window.zoo = async (list, far = 3.4, gap = 3) => { // list: [function that makes a group, turn, tip]
  const V = g.P.dir.constructor, O = g.scene.children.find((q) => q.isGroup).constructor, u = g.P.dir.clone(), f = g.camF.clone(), r = new V().crossVectors(f, u), o = u.clone().multiplyScalar(170), M = g.cam.matrix.constructor, q0 = g.cam.quaternion.clone().setFromRotationMatrix(new M().makeBasis(r.clone(), u.clone(), f.clone().negate()))
  { const n = requestAnimationFrame(() => 0); for (let i = 0; i < 9; i++) cancelAnimationFrame(n - i) } window.requestAnimationFrame = () => 0; for (const w of window.shown || []) g.scene.remove(w); window.shown = []
  list.forEach(([make, yaw = 0, tip = 0], i) => { const m = make(), a = new O(), w = new O(); m.position.set(0, 0, 0); m.quaternion.identity(); m.visible = true; g.scene.remove(m); a.add(m); a.rotation.set(tip, yaw, 0); w.add(a); w.position.copy(o).addScaledVector(r, (i - (list.length - 1) / 2) * gap); w.quaternion.copy(q0); g.scene.add(w); window.shown.push(w) })
  const c = g.cam; c.position.copy(o).addScaledVector(f, -far); c.up.copy(u); c.lookAt(o); c.updateMatrixWorld(); document.getElementById('ui').style.display = 'none'; g.draw()
}
window.sharkAt = (open, s = 1) => () => { const q = D.sharkBody(s); q.open(open); return q }

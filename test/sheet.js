// Look at models side by side:  await import('/test/sheet.js'); await sheet(['rod_lava', 'drake'], { t_sun: { 1: 0xf0d890 } })
const g = window.__game
window.sheet = async (names, tints = {}, yaw = 0.5, cols = 5) => {
  const O = g.scene.children.find((q) => q.isGroup).constructor, V = g.P.dir.constructor, u = g.P.dir.clone(), f = g.camF.clone(), r = new V().crossVectors(f, u), o = u.clone().multiplyScalar(180), q0 = g.cam.quaternion.clone().setFromRotationMatrix(new g.cam.matrix.constructor().makeBasis(r.clone(), u.clone(), f.clone().negate())), rows = Math.ceil(names.length / cols)
  { const n = requestAnimationFrame(() => 0); for (let i = 0; i < 9; i++) cancelAnimationFrame(n - i) } window.requestAnimationFrame = () => 0; for (const w of window.shown || []) g.scene.remove(w); window.shown = []
  names.forEach((n, i) => { const m = g.one(n, tints[n]); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, c = b.getCenter(new V()), z = b.getSize(new V()), a = new O(), w = new O(); m.position.copy(c).multiplyScalar(-1); a.add(m); a.scale.setScalar(1.75 / Math.max(z.x, z.y, z.z)); a.rotation.set(0.15, yaw, 0); w.add(a); w.position.copy(o).addScaledVector(r, ((i % cols) - (cols - 1) / 2) * 2).addScaledVector(u, ((rows - 1) / 2 - Math.floor(i / cols)) * 2); w.quaternion.copy(q0); g.scene.add(w); window.shown.push(w) })
  const c = g.cam; c.position.copy(o).addScaledVector(f, -Math.max(cols * 1.75, rows * 2.4)); c.up.copy(u); c.lookAt(o); c.updateMatrixWorld(); document.getElementById('ui').style.display = 'none'; g.draw(); return names.length
}

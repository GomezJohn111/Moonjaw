// More helpers for looking at things while they change:  await import('/test/look.js')  after drive.js
const g = window.__game
// clear sky and a high sun wherever you are
window.fine = async () => { g.setEvent(null, true); Object.defineProperty(g.wx, 'force', { configurable: true, get: () => 'clear', set() {} }); await noon(); await run(1) }
// the camera stands off to one side of you: yaw round you, metres away, metres up
window.from = (yaw, far = 4, up = 1.4, aim = 0.8) => { g.draw(); const { P, cam } = g, side = P.face.clone().applyAxisAngle(P.dir, yaw), eye = P.dir.clone().multiplyScalar(120 + P.h); cam.position.copy(eye).addScaledVector(side, far).addScaledVector(P.dir, up); cam.up.copy(P.dir); cam.lookAt(eye.addScaledVector(P.dir, aim)); cam.updateMatrixWorld(true); g.rr.render(g.scene, cam, eye.addScaledVector(P.dir, -aim)) }
// a strip of pictures on one page: await strip(n, (i) => {...step...})
window.strip = async (n, f, [x, y, w, h] = [312, 184, 400, 400], cols = 6) => { document.getElementById('strip')?.remove(); const W = 1024 / cols, H = W * h / w, o = document.createElement('canvas'); o.id = 'strip'; o.width = 1024 * 1.5; o.height = Math.ceil(n / cols) * H * 1.5; o.style.cssText = 'position:fixed;left:0;top:0;width:1024px;z-index:99'; const c = o.getContext('2d'), s = document.getElementById('c'); for (let i = 0; i < n; i++) { await f(i); const k = s.width / innerWidth; c.drawImage(s, x * k, y * k, w * k, h * k, (i % cols) * W * 1.5, Math.floor(i / cols) * H * 1.5, W * 1.5 - 3, H * 1.5 - 3) } document.body.append(o) }
window.unstrip = () => document.getElementById('strip')?.remove()
document.getElementById('title')?.style.setProperty('display', 'none')
document.getElementById('ui').classList.add('peek'); window.bare = (on = true) => (document.getElementById('ui').style.display = on ? 'none' : '')
// the shared clock moves with stepped time too, and noon() winds it on until the sun is high where you stand
if (g.net.online) { const s0 = g.step; g.G.shift ??= 0; let real = performance.now(); g.step = (dt) => { const n = performance.now(); g.G.shift += dt - (n - real) / 1000; real = n; s0(dt) } }
window.noon = async (low = 0.7) => { for (let k = 0; k < 120; k++) { g.step(0.001); if (g.U.uSun.value.dot(g.P.dir) > low) break; g.G.shift += 5 } await run(0.3) }

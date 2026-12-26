// The round map in the corner: the land about you, seen from above, turned so that up is the way you look.
import { R, V, angle, clamp, frame } from './geo.js'
import { P } from './core.js'
import { quick, regionAt } from './world.js'

const N = 104, SPAN = 58, land = document.createElement('canvas'), lx = land.getContext('2d'), img = lx.createImageData(N, N); land.width = land.height = N
let from = null, F = null, t = 0, next = null // next: the land being drawn a few rows at a time while the old one still shows
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), hex = (h) => [h >> 16, (h >> 8) & 255, h & 255], SEA = [[47, 96, 122], [66, 134, 150], [124, 186, 180]], SAND = [228, 206, 158]
function paint(rows) {
  next ??= { from: P.dir.clone(), F: frame(P.dir), H: new Float32Array(N * N), j: 0 }; const { H, F, from } = next, d = V(), end = Math.min(N, next.j + rows)
  for (let j = next.j, o = j * N; j < end; j++) for (let i = 0; i < N; i++, o++) {
    const x = (i + 0.5) / N * 2 - 1, y = (j + 0.5) / N * 2 - 1; if (x * x + y * y > 1.02) continue
    d.copy(from).multiplyScalar(R).addScaledVector(F.X, x * SPAN * 1.25).addScaledVector(F.Z, y * SPAN * 1.25).normalize(); const h = (H[o] = quick(d)); let c
    if (h < 0) c = h < -1.6 ? SEA[0] : h < -0.5 ? SEA[1] : SEA[2]
    else { const r = regionAt(d); c = h < (r.id === 'tropic' ? 1.05 : r.id === 'fen' ? 0.1 : 0.45) ? (r.id === 'ember' ? [92, 80, 84] : r.id === 'frost' ? [196, 208, 218] : SAND) : mix(hex(r.grass), hex(r.grass2), 0.35); if (h > 6 && r.id !== 'fen') c = mix(c, r.id === 'frost' ? [255, 255, 255] : [140, 124, 112], clamp((h - 6) / 4)); if (i && j) { const s = clamp((h - (H[o - 1] + H[o - N]) / 2) * 0.22, -0.2, 0.2); c = c.map((v) => v * (1 + s)) } if (r.id === 'ember' && h > 11.6 && angle(d, r.dir) * R < 4) c = [236, 110, 48] }
    img.data[o * 4] = c[0]; img.data[o * 4 + 1] = c[1]; img.data[o * 4 + 2] = c[2]; img.data[o * 4 + 3] = 255
  }
  if ((next.j = end) < N) return; lx.putImageData(img, 0, 0); done()
}
const done = () => { from = next.from; F = next.F; next = null }
// marks: { d: direction on the planet, c: colour, r: size, rim: stays on the edge when too far to show }
export function drawMap(cv, dt, camF, marks) {
  if (!from || angle(from, P.dir) * R > 16) { next = null; paint(N) } else if (next || angle(from, P.dir) * R > 2.5) paint(4)
  if ((t += dt) < 0.05) return; t = 0
  const px = Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!px) return; if (cv.width !== px) cv.width = cv.height = px
  const x = cv.getContext('2d'), h = px / 2, k = h / SPAN, turn = -Math.PI / 2 - Math.atan2(camF.dot(F.Z), camF.dot(F.X)), c = Math.cos(turn), s = Math.sin(turn)
  const spot = (d) => { const a = angle(P.dir, d) * R, v = d.clone().sub(P.dir); let u = v.dot(F.X), w = v.dot(F.Z); const l = Math.hypot(u, w) || 1; u *= a / l; w *= a / l; return [(u * c - w * s) * k, (u * s + w * c) * k, a] }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, px, px); x.save(); x.beginPath(); x.arc(h, h, h, 0, 7); x.clip(); x.translate(h, h); x.save(); x.rotate(turn)
  const ox = (P.dir.dot(F.X) - from.dot(F.X)) * R, oz = (P.dir.dot(F.Z) - from.dot(F.Z)) * R, w = SPAN * 1.25 * k; x.imageSmoothingQuality = 'high'; x.drawImage(land, -w - ox * k, -w - oz * k, w * 2, w * 2); x.restore()
  const dot = (a, b, r, col) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = '#fdf6e6'; x.fill(); x.beginPath(); x.arc(a, b, r * 0.68, 0, 7); x.fillStyle = col; x.fill() }, u = px / 132
  for (const m of marks) { let [a, b] = spot(m.d); const l = Math.hypot(a, b), max = h - 9 * u; if (l > max) { if (!m.rim) continue; a *= max / l; b *= max / l } if (m.sq) { x.fillStyle = '#fdf6e6'; x.fillRect(a - 3.2 * u, b - 3.2 * u, 6.4 * u, 6.4 * u); x.fillStyle = m.c; x.fillRect(a - 2 * u, b - 2 * u, 4 * u, 4 * u) } else dot(a, b, (m.r || 4) * u, m.c) }
  const f = Math.atan2(P.face.dot(F.Z), P.face.dot(F.X)) + turn; x.save(); x.rotate(f); x.beginPath(); x.moveTo(8 * u, 0); x.lineTo(-5.5 * u, 5.5 * u); x.lineTo(-2.6 * u, 0); x.lineTo(-5.5 * u, -5.5 * u); x.closePath(); x.lineWidth = 3 * u; x.strokeStyle = '#fdf6e6'; x.lineJoin = 'round'; x.stroke(); x.fillStyle = '#2a3048'; x.fill(); x.restore(); x.restore()
}
export const north = (camF) => { const f = frame(P.dir); return Math.atan2(-camF.dot(f.X), -camF.dot(f.Z)) } // where north sits on the rim, clockwise from the top

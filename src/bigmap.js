// The whole planet as a globe you can hold: drag to spin it, let go and it keeps turning, roll the wheel or pinch to come closer. Press anywhere to send the arrow there.
import { R, V, angle, clamp, lerp, ll } from './geo.js'
import { P } from './core.js'
import { DANGERS, REGIONS } from './data.js'
import { quick, region, regionAt, waters } from './world.js'
import { U } from './render.js'

const W = 1200, H = 600, skin = new Uint8ClampedArray(W * H * 3), NORTH = V(0, 1, 0); let row = 0, above = new Float32Array(W), cv = null, marks = null, press = null, hot = [], globe = null
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), hex = (h) => [h >> 16, (h >> 8) & 255, h & 255]
const seen = { lon: 0, lat: 0, vx: 0, vy: 0, zoom: 1, near: 1, still: 0 }, pts = new Map() // where the globe is turned to, how fast it spins, how close it is
// colour the skin of the globe a few rows at a time
function paint(rows) {
  const d = V(), end = Math.min(H, row + rows); for (; row < end; row++) {
    const la = Math.PI / 2 - (row + 0.5) / H * Math.PI, y = Math.sin(la), c = Math.cos(la); let left = 0; for (let i = 0, o = row * W * 3; i < W; i++, o += 3) {
      const lo = (i + 0.5) / W * Math.PI * 2 - Math.PI, h = quick(d.set(Math.sin(lo) * c, y, Math.cos(lo) * c)); let q
      if (h < 0) q = h < -9 ? [22, 50, 84] : h < -5 ? [36, 82, 114] : h < -1.6 ? [50, 108, 134] : h < -0.5 ? [74, 148, 162] : [130, 194, 188]
      else { const r = regionAt(d); q = h < (r.id === 'tropic' ? 1.05 : r.id === 'fen' ? 0.1 : 0.45) ? (r.id === 'ember' ? [92, 80, 84] : r.id === 'frost' ? [196, 208, 218] : [232, 210, 160]) : mix(hex(r.grass), hex(r.grass2), 0.35); if (h > 6 && r.id !== 'fen') q = mix(q, r.id === 'frost' ? [255, 255, 255] : [140, 124, 112], clamp((h - 6) / 4)); const e = clamp((h - (left + above[i]) / 2) * 0.24, -0.24, 0.24); q = q.map((w) => w * (1 + e)); if (r.id === 'ember' && h > 11.6 && angle(d, r.dir) * R < 4) q = [240, 112, 46] }
      left = above[i] = h; skin[o] = q[0]; skin[o + 1] = q[1]; skin[o + 2] = q[2]
    } }
  return row >= H
}
export function warmMap() { const later = window.requestIdleCallback || ((f) => setTimeout(f, 60)), go = () => { if (!paint(6)) later(go) }; later(go) }

const c = V(), rt = V(), up = V(), face = (lon, lat) => { c.set(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)); rt.crossVectors(NORTH, c).normalize(); up.crossVectors(c, rt) }
const wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2, aim = (d) => [Math.atan2(d.x, d.z), Math.asin(clamp(d.y, -1, 1))]
let goal = null // where the globe is turning by itself, if anywhere
export const turnTo = (d) => { goal = aim(d); seen.vx = seen.vy = 0 }, closer = (k) => { seen.near = clamp(seen.near * k, 1, 3.4) }
// open the map on this canvas. what(): markers; pick(direction, name): somebody pressed there
export function openMap(canvas, what, pick) {
  cv = canvas; marks = what; press = pick; paint(H); const [lo, la] = aim(P.dir); seen.lon = lo - 1.5; seen.lat = la * 0.3; seen.zoom = 0.82; seen.near = 1; pts.clear(); turnTo(P.dir); let moved = 0, gap = 0, t0 = 0, last = performance.now(), lx = 0
  const size = () => Math.min(cv.clientWidth, cv.clientHeight) / 2 * seen.zoom * 0.94
  cv.onpointerdown = (e) => { cv.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { moved = 0; t0 = performance.now() } gap = 0; goal = null; seen.vx = seen.vy = 0; cv.classList.add('held') }
  cv.onpointermove = (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.hypot(dx, dy)
    if (pts.size > 1) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) closer(g / gap); seen.zoom = seen.near; gap = g; moved = 99; return }
    if (moved < 6) return; const n = performance.now(), dt = Math.max(0.008, (n - lx) / 1000), k = 1 / size(), ax = -dx * k / Math.max(0.35, Math.cos(seen.lat)), ay = dy * k; lx = n; seen.lon += ax; seen.lat = clamp(seen.lat + ay, -1.45, 1.45); seen.vx = lerp(seen.vx, clamp(ax / dt, -7, 7), 0.4); seen.vy = lerp(seen.vy, clamp(ay / dt, -5, 5), 0.4) }
  const up2 = (e) => { const had = pts.delete(e.pointerId); gap = 0; if (pts.size) return; cv.classList.remove('held'); if (performance.now() - lx > 90) seen.vx = seen.vy = 0; if (had && e.type === 'pointerup' && moved < 6 && performance.now() - t0 < 700) tap(e) }; cv.onpointerup = up2; cv.onpointercancel = up2
  cv.onwheel = (e) => { e.preventDefault(); closer(Math.exp(-e.deltaY * 0.0016)) }
  cv.onkeydown = (e) => { const k = { ArrowLeft: [-2.2, 0], ArrowRight: [2.2, 0], ArrowUp: [0, 1.6], ArrowDown: [0, -1.6] }[e.key]; if (k) { goal = null; seen.vx = k[0] / seen.zoom; seen.vy = k[1] / seen.zoom } else if (e.key === '+' || e.key === '=') closer(1.3); else if (e.key === '-') closer(1 / 1.3); else if (e.key === 'Enter') press(c.clone(), 'The place you marked'); else return; e.preventDefault(); e.stopPropagation() }
  const tap = (e) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null; for (const h of hot) { const m = Math.hypot(h.x - x, h.y - y); if (m < 22 && (!best || m < best.m)) best = { ...h, m } } if (best) return press(best.d, best.name); const r = size(), u = (x - b.width / 2) / r, v = (b.height / 2 - y) / r, z = 1 - u * u - v * v; if (z > 0) press(c.clone().multiplyScalar(Math.sqrt(z)).addScaledVector(rt, u).addScaledVector(up, v).normalize(), 'The place you marked') }
  const loop = () => {
    if (!cv?.isConnected || !cv.clientWidth) { cv = null; return } const n = performance.now(), dt = Math.min(0.05, (n - last) / 1000); last = n
    if (goal) { const k = 1 - Math.exp(-4.2 * dt), a = wrap(goal[0] - seen.lon), b = goal[1] - seen.lat; seen.lon += a * k; seen.lat += b * k; if (Math.abs(a) + Math.abs(b) < 0.002) goal = null }
    else if (!pts.size) { seen.lon += seen.vx * dt; seen.lat = clamp(seen.lat + seen.vy * dt, -1.45, 1.45); const k = Math.exp(-1.5 * dt); seen.vx *= k; seen.vy *= Math.exp(-3 * dt) }
    seen.zoom = lerp(seen.zoom, seen.near, 1 - Math.exp(-9 * dt)); draw(); requestAnimationFrame(loop)
  }; loop()
}
// the ball itself. The graphics card draws it, so it turns smoothly at any size; ballSlow() is the same picture worked out by the processor, for computers where that fails
let gl = null, at = null
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`, FS = `#version 300 es
precision highp float; uniform sampler2D t; uniform vec3 c, rt, up, sun; uniform vec3 s; out vec4 o;
void main(){ vec2 q = (gl_FragCoord.xy-s.xy)*s.z; float z2 = 1.-dot(q,q); if(z2<=0.){ o = vec4(0.); return; } float z = sqrt(z2); vec3 d = c*z+rt*q.x+up*q.y;
  vec3 k = textureLod(t, vec2(atan(d.x,d.z)/6.2831853+.5, .5-asin(clamp(d.y,-1.,1.))/3.1415927), 0.).rgb;
  float day = clamp((dot(d,sun)+.16)/.36,0.,1.), rim = .62+.38*min(1.,z*1.7), al = min(1., z2/(1.6*s.z)); k = k*(.46+.54*day)*rim+vec3(0.,8.,20.)/255.*(1.-day)*rim; o = vec4(min(k,vec3(1.))*al, al); }`
function start() {
  globe = document.createElement('canvas'); gl = globe.getContext('webgl2', { antialias: false, premultipliedAlpha: true, depth: false }); if (!gl) return false
  const pr = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const q = gl.createShader(k); gl.shaderSource(q, src); gl.compileShader(q); gl.attachShader(pr, q) } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, W, H, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(skin.buffer)); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  at = Object.fromEntries(['c', 'rt', 'up', 'sun', 's'].map((n) => [n, gl.getUniformLocation(pr, n)])); globe.addEventListener('webglcontextlost', () => { gl = null; globe = null }); return true
}
let slow = false
function ball(r, w, h) {
  if (slow) return ballSlow(r, w, h); if (!globe && !start()) { slow = true; gl = globe = null; return ballSlow(r, w, h) }
  const k = Math.min(2, devicePixelRatio || 1), gw = Math.ceil(Math.min(w, r * 2 + 4) * k), gh = Math.ceil(Math.min(h, r * 2 + 4) * k); if (globe.width !== gw || globe.height !== gh) { globe.width = gw; globe.height = gh } gl.viewport(0, 0, gw, gh)
  for (const [n, v] of [['c', c], ['rt', rt], ['up', up], ['sun', U.uSun.value]]) gl.uniform3f(at[n], v.x, v.y, v.z); gl.uniform3f(at.s, gw / 2, gh / 2, 1 / (r * k)); gl.drawArrays(gl.TRIANGLES, 0, 3); return [gw / k, gh / k]
}
let img = null, was = ''
function ballSlow(r, w, h) {
  const k = Math.min(1.5, devicePixelRatio || 1, 760 / Math.min(Math.max(w, h), r * 2)), gw = Math.ceil(Math.min(w, r * 2 + 4) * k), gh = Math.ceil(Math.min(h, r * 2 + 4) * k), sun = U.uSun.value, key = [seen.lon.toFixed(4), seen.lat.toFixed(4), r.toFixed(1), gw, gh, sun.x.toFixed(2), sun.z.toFixed(2)].join(); globe ??= document.createElement('canvas'); if (key === was) return [gw / k, gh / k]; was = key
  const x = globe.getContext('2d'); if (globe.width !== gw || globe.height !== gh || !img) { globe.width = gw; globe.height = gh; img = x.createImageData(gw, gh) } const D = new Uint32Array(img.data.buffer), q = 1 / (r * k), sx = sun.dot(rt), sy = sun.dot(up), sz = sun.dot(c), PI = Math.PI, edge = 1.6 * q
  for (let j = 0, o = 0; j < gh; j++) { const v = (gh / 2 - j - 0.5) * q; for (let i = 0; i < gw; i++, o++) {
    const u = (i + 0.5 - gw / 2) * q, z2 = 1 - u * u - v * v; if (z2 <= 0) { D[o] = 0; continue } const z = Math.sqrt(z2), px = c.x * z + rt.x * u + up.x * v, py = c.y * z + rt.y * u + up.y * v, pz = c.z * z + rt.z * u + up.z * v
    let a = (Math.atan2(px, pz) / PI + 1) * 0.5 * W - 0.5, b = (0.5 - Math.asin(py > 1 ? 1 : py < -1 ? -1 : py) / PI) * H - 0.5; if (a < 0) a += W; if (b < 0) b = 0; const ia = a | 0, ib = b | 0, fa = a - ia, fb = b - ib, i2 = ia + 1 >= W ? 0 : ia + 1, j2 = ib + 1 >= H ? ib : ib + 1, o00 = (ib * W + ia) * 3, o10 = (ib * W + i2) * 3, o01 = (j2 * W + ia) * 3, o11 = (j2 * W + i2) * 3, A = (1 - fa) * (1 - fb), B = fa * (1 - fb), C = (1 - fa) * fb, E = fa * fb
    const s = sx * u + sy * v + sz * z, day = s < -0.16 ? 0 : s > 0.2 ? 1 : (s + 0.16) / 0.36, rim = 0.62 + 0.38 * Math.min(1, z * 1.7), l = (0.46 + 0.54 * day) * rim, cool = (1 - day) * 20 * rim, al = z2 < edge ? z2 / edge : 1
    const cr = (skin[o00] * A + skin[o10] * B + skin[o01] * C + skin[o11] * E) * l, cg = (skin[o00 + 1] * A + skin[o10 + 1] * B + skin[o01 + 1] * C + skin[o11 + 1] * E) * l + cool * 0.4, cb = (skin[o00 + 2] * A + skin[o10 + 2] * B + skin[o01 + 2] * C + skin[o11 + 2] * E) * l + cool
    D[o] = (al * 255) << 24 | Math.min(255, cb) << 16 | Math.min(255, cg) << 8 | Math.min(255, cr)
  } } x.putImageData(img, 0, 0); return [gw / k, gh / k]
}
export function draw() {
  const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1), x = cv.getContext('2d'); if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k) } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); hot = []; face(seen.lon, seen.lat)
  const r = Math.min(w, h) / 2 * seen.zoom * 0.94, cx = w / 2, cy = h / 2, glow = x.createRadialGradient(cx, cy, r * 0.96, cx, cy, r * 1.09); glow.addColorStop(0, '#9fd4e6aa'); glow.addColorStop(1, '#9fd4e600'); x.fillStyle = glow; x.beginPath(); x.arc(cx, cy, r * 1.09, 0, 7); x.fill()
  const [gw, gh] = ball(r, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(globe, cx - gw / 2, cy - gh / 2, gw, gh)
  const spot = (d) => { const z = d.dot(c); return [cx + d.dot(rt) * r, cy - d.dot(up) * r, z] }, big = r > 190, size = big ? 14 : 12, taken = []
  const label = (t, a, b, z, ink = '#2a3048', back = '#fdf6e6', px = size, must = false) => { if (z < 0.22) return; x.font = `800 ${px}px 'Grandstander Variable', system-ui`; x.textAlign = 'center'; x.textBaseline = 'middle'; const m = x.measureText(t).width + 14, n = px * 1.44; if (!must && taken.some((q) => Math.abs(q[0] - a) < (q[2] + m) / 2 - 2 && Math.abs(q[1] - b) < (q[3] + n) / 2 - 1)) return; taken.push([a, b, m, n]); x.globalAlpha = clamp((z - 0.22) / 0.2) * 0.94; x.fillStyle = back; x.beginPath(); x.roundRect(a - m / 2, b - n / 2, m, n, 8); x.fill(); x.fillStyle = ink; x.fillText(t, a, b + 1.5); x.globalAlpha = 1 }
  const hoop = (d, rad, col, dash) => { const f = V(d.y, d.z, d.x).cross(d).normalize(), g = V().crossVectors(d, f), ca = Math.cos(rad / R), sa = Math.sin(rad / R), p = V(); x.setLineDash(dash); x.lineWidth = 2.2; x.strokeStyle = col; x.beginPath(); let on = false; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832; p.copy(d).multiplyScalar(ca).addScaledVector(f, Math.cos(a) * sa).addScaledVector(g, Math.sin(a) * sa); const [u, v, z] = spot(p); if (z < 0.02) { on = false; continue } on ? x.lineTo(u, v) : x.moveTo(u, v); on = true } x.stroke(); x.setLineDash([]) }
  const me = spot(P.dir); if (me[2] > 0) label('You', me[0], me[1] + 21, me[2] + 0.3, '#fff', '#2a3048', 12, true)
  for (const q of REGIONS) { const [a, b, z] = spot(region[q.id].dir); if (z < 0) continue; label(q.name, a, b - (big ? 22 : 15), z); if (z > 0.2) hot.push({ x: a, y: b - 14, d: region[q.id].dir, name: q.name }) }
  for (const z of DANGERS) { if (z.id === 'kraken') continue; const d = ll(...z.ll), [a, b, f] = spot(d); if (f < -0.3) continue; hoop(d, z.r, '#ff5a40', [5, 5]); label(z.name, a, b, f, '#fff', '#c03a28', 12); if (f > 0.2) hot.push({ x: a, y: b, d, name: z.name }) }
  for (const q of waters) { const [a, b, z] = spot(q.d); if (z < -0.3) continue; hoop(q.d, Math.max(q.r, 7), '#f6c453', []); label(q.name, a, b + (q.on ? 14 : 0), z, '#2a3048', '#f6c453', 12); if (z > 0.2) hot.push({ x: a, y: b, d: q.d, name: q.name }) }
  for (const m of marks()) { const [a, b, z] = spot(m.d); if (z < 0.05) continue; const q = (m.r || 4) * (big ? 1.35 : 1.1); x.globalAlpha = clamp(z * 5); x.beginPath(); x.arc(a, b, q, 0, 7); x.fillStyle = '#fdf6e6'; x.fill(); x.beginPath(); x.arc(a, b, q * 0.68, 0, 7); x.fillStyle = m.c; x.fill(); x.globalAlpha = 1; if (m.name && z > 0.12) hot.push({ x: a, y: b, d: m.d, name: m.name }) }
  if (me[2] > 0) { label('You', me[0], me[1] + 21, me[2] + 0.3, '#fff', '#2a3048', 12, true); const p2 = spot(P.dir.clone().multiplyScalar(R).addScaledVector(P.face, 1).normalize()), f = Math.atan2(p2[1] - me[1], p2[0] - me[0]); x.save(); x.translate(me[0], me[1]); x.rotate(f); x.beginPath(); x.moveTo(12, 0); x.lineTo(-8, 8); x.lineTo(-4, 0); x.lineTo(-8, -8); x.closePath(); x.lineWidth = 4; x.strokeStyle = '#fdf6e6'; x.lineJoin = 'round'; x.stroke(); x.fillStyle = '#cf4a38'; x.fill(); x.restore() }
}

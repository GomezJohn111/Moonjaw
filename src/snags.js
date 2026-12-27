// The weeds on one side of the line and the rocks on the other, while a fish is on the hook.
import * as THREE from 'three'
import { R, V, clamp, offset } from './geo.js'
import { P, flat, scene } from './core.js'
import { one } from './assets.js'
import { height, level } from './world.js'
import { stand } from './actors.js'

let weed = null, rock = null, up = 0
function build() {
  weed = new THREE.Group(); rock = new THREE.Group(); const put = (g, n, x, z, s, y = 0, turn = 0, t) => { const m = one(n, t); m.position.set(x, y, z); m.rotation.y = turn; m.scale.setScalar(s); g.add(m) }
  put(weed, 'reeds', 0, 0, 0.8); put(weed, 'reeds', 0.5, 0.55, 0.62, 0, 2); put(weed, 'reeds', -0.45, 0.5, 0.55, 0, 4); put(weed, 'reeds', 0.1, -0.7, 0.6, 0, 1); put(rock, 'rock0', 0, 0, 0.42, -0.15); put(rock, 'rock1', 0.7, 0.6, 0.3, -0.1, 2); put(rock, 'rock2', -0.5, 0.75, 0.26, -0.1, 4); scene.add(weed, rock)
}
export const REACHES = 1.9 // metres from the middle of the line to either side
export function snags(F, to, dt) { // F: the fight, or null
  if (!F && !weed) return; if (!weed) build(); const want = F && !F.haul && (F.p > 0.25 || F.way === 'wrap') ? 1 : 0; up = clamp(up + (want ? 1.6 : -2.4) * dt); weed.visible = rock.visible = up > 0; if (!up) return
  if (F) { const mid = P.dir.clone().lerp(to, 0.72).normalize(), side = V().crossVectors(flat(to.clone().sub(P.dir), P.dir), P.dir), at = (s) => mid.clone().addScaledVector(side, s * (REACHES + 0.75) / R).normalize(); weed.d = at(F.weed); rock.d = at(-F.weed); weed.hot = F.hot; weed.f = side }
  for (const g of [weed, rock]) { const h = level(g.d), k = 1 - (1 - up) ** 3, deep = height(g.d) < h - 0.1; stand(g, g.d, R + (deep ? h - 0.35 : Math.max(height(g.d) - 0.1, h - 0.2)) - (1 - k) * 1.6, weed.f); g.scale.setScalar(0.5 + 0.5 * k) } if (weed.hot) weed.visible = false
  void offset
}

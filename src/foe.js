// The name and the life left of whatever you have just hit.
import { cam, G, P } from './core.js'
import { hitstop } from './fx.js'
import { sfx } from './audio.js'

let el = null, on = null, until = -1
export function wounded(name, k, where) { on = { name, k: Math.max(0, k), where }; until = G.t + (k > 0 ? 4 : 1.4); if (k <= 0) { hitstop(0.12); sfx.ko() } }
export function foeSign() {
  if (!el) { el = document.createElement('div'); el.className = 'tag foe'; el.innerHTML = '<b></b><i><u></u></i>'; el.hidden = true; document.getElementById('tags').append(el) }
  const p = on && G.t < until && !P.room ? on.where()?.project(cam) : null; if (!p || p.z > 1) { el.hidden = true; return }
  el.hidden = false; el.firstChild.textContent = on.name; el.querySelector('u').style.width = `${on.k * 100}%`; el.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px,${Math.max(40, (0.5 - p.y * 0.5) * innerHeight)}px) translate(-50%,-100%)`
}

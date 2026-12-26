// What you get better at. Levels come from doing things; food and Dev Mode add to them for a while.
import { G, persist, save } from './core.js'
import { STATS, TOP, levelOf } from './data.js'
import { ui } from './ui.js'
import { sfx } from './audio.js'

export const boosts = {} // k: { x, until, s }
export const own = (k) => Math.min(TOP, levelOf(save.xp[k] || 0).lv)
export const boosted = (k) => (boosts[k]?.until > G.t ? boosts[k] : null)
export const stat = (k) => own(k) - 1 + (boosted(k)?.x || 0)
export function gain(k, n) { const was = own(k); if (was >= TOP) return; save.xp[k] = +((save.xp[k] || 0) + n).toFixed(2); const now = own(k); if (now > was) { sfx.win(false); ui.toast(`${STATS[k].name} is now level ${now}. ${STATS[k].desc}`, 4200); persist() } }
export function boost(k, x, s) { if (STATS[k]) boosts[k] = { x, s, until: G.t + s } }
export const fee = () => 1 + Math.max(0, stat('trade')) * 0.03 // how much more people pay you
export const priced = (n) => Math.max(1, Math.round(n * fee()))

// What every part of the game shares: the scene, the save, the player's body and what is happening right now.
import * as THREE from 'three'
import { R, V, frame, offset } from './geo.js'
import { Renderer } from './render.js'
import { tidy } from './look.js'
import { FISH } from './data.js'

const KEY = 'small-fry-1' + (import.meta.env.DEV ? new URLSearchParams(location.search).get('slot') || '' : '')
export const fresh = () => ({ coins: 0, bag: [], log: {}, birds: {}, gear: { rod: 0, line: 0, lure: 0, bag: 0, oars: 0, coat: 0, boots: 0, fins: 0, tank: 0 }, tools: {}, extras: {}, quests: {}, legend: false, daily: null, streak: { n: 0, last: 0, best: 0 }, sets: {}, chests: {}, map: 0, gold: null, golds: 0, wins: 0, items: {}, bait: '', xp: {}, gnomes: {}, pets: {}, picked: null, belt: ['rod', null, null, null, null], rank: 1, ranked: 1, starred: 0, letters: 0, hauls: 0, story: null, open: null, hot: 0, hotBest: 0, lesson: null, taught: 0 })
export const OPT = { upDown: 1, flip: false, steer: 1, all: 1, music: 1, world: 1, fx: 1, shake: 1, size: 1, hints: true, news: true, tap: false } // finer choices in Settings. Volumes and shake go from 0 to 1
export const GFX = { // what each quality level means. res: sharpness, shadow: shadow map size, grass and sky: how much is drawn
  low: { res: 0.6, shadow: 0, grass: 0.25, sky: 0.4 }, medium: { res: 0.8, shadow: 1024, grass: 0.6, sky: 0.7 }, high: { res: 1, shadow: 2048, grass: 1, sky: 1 }, ultra: { res: 1.4, shadow: 4096, grass: 1, sky: 1 },
}
export const SLOTS = 5
const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
export const AUTO = coarse ? { res: 0.8, shadow: 1024, grass: 0.6, sky: 0.6 } : GFX.high // where 'auto' begins: phones and tablets a step lower
export const veteran = () => !!(Object.keys(save.log).length || save.coins || save.legend || Object.keys(save.quests).length) // somebody who has played before
const old = (() => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } })() || {}
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
export const save = { ...fresh(), muted: false, lock: true, chat: true, name: '', secret: uid(), item: 'rod', sens: 1, first: false, ...old, gear: { ...fresh().gear, ...old.gear }, look: tidy(old.look), gfx: { level: 'auto', fps: false, ...old.gfx, ...(!old.gfx || old.gfx.level === 'auto' ? AUTO : {}) }, opt: { ...OPT, ...old.opt }, zoom: old.zoom || 7 }
save.bag = save.bag.map((b) => ({ k: 'fish', ...b })); if (!save.name) save.name = `Angler ${100 + Math.floor(Math.random() * 900)}`
if (save.item !== 'rod' && !save.tools[save.item]) save.item = 'rod'
if (old.gear && !Array.isArray(old.belt)) save.belt = ['rod', ...Object.keys(save.tools).filter((k) => save.tools[k])] // what sits in the five places at the bottom of the screen
{ const all = save.belt.map((k) => k || null), b = Array.from({ length: SLOTS }, (_, i) => all[i] || null); for (const k of all.slice(SLOTS)) if (k && b.includes(null)) b[b.indexOf(null)] = k; save.belt = b } // there used to be six: the last one moves to a free place, or waits in the bag
{ const known = new Set(FISH.map((f) => f.id)); save.bag = save.bag.filter((b) => b.k !== 'fish' || known.has(b.id) || ((save.coins += b.price || 0), false)); for (const id in save.log) if (!known.has(id)) delete save.log[id] } // a kind that has left the game is paid for
if (old.gear && old.ranked == null) save.ranked = null // saves from before there were levels start at the level they have earned, without a shower of coins
const KEPT = ['name', 'secret', 'look', 'muted', 'lock', 'chat', 'sens', 'first', 'gfx', 'opt', 'zoom', 'hushed', 'quiet', 'solo'] // who you are and how you like to play
export const wipe = () => { for (const k in save) if (!KEPT.includes(k)) delete save[k]; Object.assign(save, fresh(), { item: 'rod' }); Object.assign(save.look, { rod: 0, rig: 0 }); persist(); try { localStorage.removeItem('small-fry-world') } catch { /* private mode */ } } // a new game: progress, things and Solo scores go
export const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* private mode: play without saving */ } }

export const canvas = document.getElementById('c'), rr = new Renderer(canvas), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 0.12, 900); cam.layers.enable(1)
export const P = { dir: V(0, 0, 1), h: 0, vy: 0, vel: V(), face: V(), air: false, speed: 0, stepD: 0, hp: 100, boat: null, seat: 0, room: null, pose: 'idle', k: 0, swim: false, under: false, sta: 100, breath: 100, lean: 0, push: 0, top: 0, shore: null, fly: false, frozen: 0, hop: null }
export const indoors = () => !!P.room && !P.room.open // the lookout on the lighthouse is a room without walls
export const G = { mode: 'title', t: 0, now: 0, sun: 0, who: null, power: 0, cast: null, wait: 0, nib: 0, bite: 0, f: null }
export const me = { a: null } // your own body, once dressed
export const at = (d, h = 0) => d.clone().multiplyScalar(R + h) // a point h metres above the sea at d
export const step = (d, dir, m) => d.clone().multiplyScalar(R).addScaledVector(dir, m).normalize() // walk m metres along dir
export const flat = (v, up) => v.addScaledVector(up, -v.dot(up)).normalize()
export { frame, offset }

import fs from 'node:fs'
import { defineConfig } from 'vite'
// Some hosts serve .glb files only as downloads, so the finished build ships each model as JSON text instead.
const pack = { name: 'pack-models', apply: 'build', closeBundle() {
  const dir = new URL('./dist/models/', import.meta.url)
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.glb')) { fs.writeFileSync(new URL(f.replace('.glb', '.json'), dir), JSON.stringify({ glb: fs.readFileSync(new URL(f, dir)).toString('base64') })); fs.rmSync(new URL(f, dir)) }
} }
// while developing, /play goes to the shared-world server (npm run server) when it is running
// PLAY_PORT points it at another copy of the server, for trying things without touching the real one
// modulePreload.polyfill is off so that no code of Vite's own ships, only three.js and the font
const port = process.env.PLAY_PORT || 5190
export default defineConfig({ base: './', server: { proxy: { '/play': { target: `ws://localhost:${port}`, ws: true }, '/admin/api': `http://localhost:${port}` } }, plugins: [pack], build: { target: 'es2022', modulePreload: { polyfill: false }, assetsInlineLimit: 200000, chunkSizeWarningLimit: 1200 } })

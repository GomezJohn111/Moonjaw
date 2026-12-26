// Collects the notices of everything that ships in the build. Runs before every build.
import fs from 'node:fs'
const read = (f) => fs.readFileSync(new URL('../node_modules/' + f, import.meta.url), 'utf8').replace(/\r/g, '').trim()
const parts = [['three.js', read('three/LICENSE')], ['Grandstander (font)', read('@fontsource-variable/grandstander/LICENSE')]]
const text = parts.map(([n, t]) => `${n}\n${'='.repeat(n.length)}\n\n${t}\n`).join('\n\n')
for (const [n, t] of parts) if (!/copyright/i.test(t)) throw new Error('No copyright notice found for ' + n)
fs.writeFileSync(new URL('../src/licenses.txt', import.meta.url), text)
fs.writeFileSync(new URL('../public/licenses.txt', import.meta.url), text)

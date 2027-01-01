import { build } from 'vite'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { at, shots } from './tracks.js'

const [cache, target] = process.argv.slice(2)
if (!cache || !target) throw Error('Usage: node scripts/wallet-motion/bundle.mjs <cache> <output.html>')
const here = import.meta.dirname
const load = (name) => readFileSync(join(here, name), 'utf8')
const uri = (path) =>
  'data:image/' +
  (path.endsWith('png') ? 'png' : 'webp') +
  ';base64,' +
  readFileSync(join(cache, path)).toString('base64')
const movie = {}
for (const id of ['t', 'b']) {
  const frames = shots[id].at(-1)[1] + 1
  movie[id] = Array.from({ length: frames }, (_, n) => {
    const shot = shots[id].find(([f, l]) => f <= n && n <= l)
    const available = at(id, n) && (!process.env.PARTIAL || existsSync(join(cache, 'layers/' + id + n + '.webp')))
    const source = uri('source/' + id + String(n).padStart(4, '0') + '.webp')
    return [
      shot[2],
      source,
      available ? uri('layers/' + id + n + '.webp') : null,
      available ? uri('layers/' + id + n + '-edge.png') : null,
    ]
  })
  console.log(id, movie[id].length, 'frames,', movie[id].filter((row) => row[2]).length, 'with model')
}
const bundle = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: join(here, 'stage.js'), formats: ['iife'], name: 'Studio' },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const safe = (s) => s.replaceAll(/<\/script/gi, '<\\/script')
const js = bundle[0].output.find((x) => x.type === 'chunk').code
const file = load('viewer.html')
  .replace('__PLAYER__', () => safe(load('player.js')))
  .replace('__ENGINE__', () => safe(js))
  .replace('__DATA__', () => safe(JSON.stringify(movie)))
writeFileSync(target, file)
console.log('Wrote', target, Math.round(Buffer.byteLength(file) / 1e6) + ' MB')

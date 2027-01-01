// Run in LeatherCad with its existing Vite, Playwright and Three dependencies.
import { build } from 'vite'
import { chromium } from '@playwright/test'
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const target = resolve(process.argv[2] || 'motion-cache')
const names = process.argv.slice(3)
const spec = process.env.OVERRIDE ? JSON.parse(readFileSync(process.env.OVERRIDE, 'utf8')) : {}
const scale = Number(process.env.SCALE || (process.env.LAYERS === '1' ? 1.5 : 1))
const run = names.length
  ? names
  : ['t', 'b'].flatMap((k) => Array.from({ length: k === 't' ? 151 : 289 }, (_, n) => k + n))
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: import.meta.dirname + '/stage.js', formats: ['iife'], name: 'Studio' },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const code = result[0].output.find((x) => x.type === 'chunk').code
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
mkdirSync(target, { recursive: true })
try {
  const tab = await browser.newPage()
  tab.on('pageerror', (error) => console.error(error.message))
  tab.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 240))
  })
  await tab.goto('about:blank')
  await tab.addScriptTag({ content: code })
  const start = Date.now()
  for (const [i, key] of run.entries()) {
    const exportMesh = process.env.GLTF === '1'
    const motion = process.env.LAYERS === '1'
    if (motion && exportMesh) throw Error('Choose either LAYERS or GLTF')
    const filename = target + '/' + key + (exportMesh ? '.glb' : motion ? '.webp' : '.png')
    if (process.env.SKIP_EXISTING && existsSync(filename)) continue
    const data = await tab.evaluate(
      (args) => window.Studio.frame(...args),
      [key[0], Number(key.slice(1)), scale, spec[key] || {}, exportMesh, motion],
    )
    if (data && motion) {
      writeFileSync(filename, Buffer.from(data.photo.split(',')[1], 'base64'))
      writeFileSync(target + '/' + key + '-edge.png', Buffer.from(data.lines.split(',')[1], 'base64'))
    } else if (data) writeFileSync(filename, Buffer.from(data.split(',')[1], 'base64'))
    if (run.length < 20 || i % 30 === 0) console.log(key, Math.round((Date.now() - start) / 1000) + 's')
  }
} finally {
  await browser.close()
}

#!/usr/bin/env node
/** Build or check a wallet without launching the editor. Run from the LeatherCad checkout. */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { createServer } from 'vite'

const help = [
  'pnpm wallet:build (--design trifold|book | --recipe FILE) [--set key=value] [--measure FILE] --out DIR',
  'Use --check instead of --out to inspect without writing. Repeat --set or --measure as needed.',
  'Use --no-glb to skip binary 3D files. Existing outputs require --force to replace.',
  'Add --samples to include full-size paper test inserts on A4 and US Letter.',
  'Recipes and pixel measurements are described in docs/WALLET_STUDIO.md.',
].join('\n')

/** The binary branch of GLTFExporter only needs this part of browser FileReader. */
class BinaryReader {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }
}

function smallText(filePath, limit) {
  const entry = statSync(filePath)
  if (!entry.isFile() || entry.size > limit) throw new Error('Expected a JSON file under ' + limit + ' bytes.')
  return readFileSync(filePath, 'utf8')
}

async function build() {
  const { values } = parseArgs({
    options: {
      design: { type: 'string' }, recipe: { type: 'string' }, out: { type: 'string' },
      set: { type: 'string', multiple: true }, measure: { type: 'string', multiple: true },
      check: { type: 'boolean' }, force: { type: 'boolean' }, 'no-glb': { type: 'boolean' },
      samples: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) return console.log(help)
  if (Boolean(values.design) === Boolean(values.recipe) || Boolean(values.out) === Boolean(values.check)) throw new Error(help)
  if (values.design && !['trifold', 'book'].includes(values.design)) throw new Error('Use --design trifold or --design book.')
  const server = await createServer({
    root: path.resolve(import.meta.dirname, '..'),
    cacheDir: 'node_modules/.vite-wallet-cli',
    optimizeDeps: { noDiscovery: true, include: [] },
    configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null },
    resolve: { dedupe: ['three'] }, ssr: { noExternal: [/^@atelier\//] },
  })
  try {
    const moduleOf = (name) => server.ssrLoadModule('/src/features/editor/wallet-reference/' + name + '.ts')
    const { walletRecipe, parseWalletRecipe, updateRecipe, MAX_RECIPE_BYTES } = await moduleOf('recipe')
    let recipe = values.recipe ? parseWalletRecipe(smallText(values.recipe, MAX_RECIPE_BYTES)) : walletRecipe(values.design)
    for (const entry of values.set ?? []) {
      const separator = entry.indexOf('=')
      const key = entry.slice(0, separator)
      if (separator < 1 || !Object.hasOwn(recipe.spec, key) || key === 'design') throw new Error('Invalid setting ' + entry)
      const value = entry.slice(separator + 1)
      if (!value.trim()) throw new Error('Missing value for ' + key)
      recipe = updateRecipe(recipe, { [key]: typeof recipe.spec[key] === 'number' ? Number(value) : value })
    }
    for (const file of values.measure ?? []) {
      const { applyPixelMeasurement } = await moduleOf('pixel-measurement')
      recipe = applyPixelMeasurement(recipe, smallText(file, 8192))
    }
    const [{ walletDocument, walletFileStem }, { walletReport }] = await Promise.all([moduleOf('compile'), moduleOf('report')])
    const doc = walletDocument(recipe.spec)
    const report = walletReport(doc, recipe.spec)
    const json = (item) => JSON.stringify(item, null, 2) + '\n'
    if (values.check) {
      console.log(json(report))
      if (report.errors.length) process.exitCode = 1
      return
    }
    if (report.errors.length) throw new Error(report.errors.join(' '))
    const { buildWalletSvg } = await moduleOf('draft-svg')
    const { buildFitSamplesHtml, buildWalletPrintHtml } = await moduleOf('draft-print')
    const stem = path.join(values.out, walletFileStem(recipe.spec))
    const files = {
      '.wallet.json': json(recipe),
      '.doc.json': json(doc),
      '.report.json': json(report),
      '.svg': buildWalletSvg(doc, recipe.spec),
      '.a4.html': buildWalletPrintHtml(doc, recipe.spec, 'a4'),
      '.letter.html': buildWalletPrintHtml(doc, recipe.spec, 'letter'),
    }
    if (values.samples) {
      files['.samples-a4.html'] = buildFitSamplesHtml('a4')
      files['.samples-letter.html'] = buildFitSamplesHtml('letter')
    }
    if (!values['no-glb']) {
      globalThis.FileReader ??= BinaryReader
      const { exportWalletGlb } = await moduleOf('preview-glb')
      files['.open.glb'] = Buffer.from(await exportWalletGlb(doc, recipe.spec, { open: 1 }))
      files['.closed.glb'] = Buffer.from(await exportWalletGlb(doc, recipe.spec, { open: 0 }))
    }
    const names = Object.keys(files).map((ext) => stem + ext)
    if (!values.force && names.some(existsSync)) throw new Error('One or more outputs already exist. Use a fresh directory or --force.')
    mkdirSync(values.out, { recursive: true })
    for (const [ext, bytes] of Object.entries(files)) writeFileSync(stem + ext, bytes, { flag: values.force ? 'w' : 'wx' })
    console.log(json({ files: names, ...report.counts, warnings: report.warnings }))
  } finally {
    await server.close()
  }
}

build().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})

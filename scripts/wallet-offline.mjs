#!/usr/bin/env node
/** Make a self-contained file that works without a server or a connection. No media is included by default. */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import react from '@vitejs/plugin-react'
import { build } from 'vite'

const { values } = parseArgs({
  options: { out: { type: 'string' }, frames: { type: 'string' }, force: { type: 'boolean' } },
})
const root = path.resolve(import.meta.dirname, '..')
const out = path.resolve(values.out ?? 'artifacts/wallet-studio.html')
const frames = { trifold: {}, book: {} }
if (values.frames) {
  const dir = values.frames
  for (const file of readdirSync(dir)) {
    const parts = /^(trifold|book)-(open|closed|pouch|slip|notes|external|page|fold|hidden)\.png$/.exec(file)
    if (!parts) continue
    const full = path.join(dir, file)
    if (statSync(full).size > 5 * 1024 * 1024) throw new Error('Use PNG stills under 5 MB each.')
    const bytes = readFileSync(full)
    if (!bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) throw new Error('Invalid PNG ' + file)
    frames[parts[1]][parts[2]] = 'data:image/png;base64,' + bytes.toString('base64')
  }
  const count = Object.values(frames).reduce((n, record) => n + Object.keys(record).length, 0)
  if (!count) throw new Error('No matching reference stills in the supplied directory.')
  console.log('Embedding ' + count + ' local stills. Keep this file private.')
}
const bundle = await build({
  root, configFile: false, logLevel: 'warn', publicDir: false, plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { dedupe: ['three'] },
  build: {
    target: 'es2022', write: false, cssCodeSplit: false,
    lib: { entry: path.join(root, 'src/features/editor/wallet-reference/offline.tsx'), formats: ['iife'], name: 'WalletStudio' },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const { output } = Array.isArray(bundle) ? bundle[0] : bundle
const code = output.filter((file) => file.type === 'chunk')
const styles = output.filter((file) => file.type === 'asset' && file.fileName.endsWith('.css'))
if (code.length !== 1 || !styles.length || code.length + styles.length !== output.length) {
  throw new Error('Unexpected external assets. Inspect the output before distributing the offline file.')
}
const css = styles.map(({ source }) => String(source)).join('\n')
const html = [
  '<!doctype html><html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<meta name="referrer" content="no-referrer">',
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; worker-src blob:; frame-src blob:; base-uri \'none\'">',
  '<title>Wallet studio · Leather CAD</title>',
  '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%227%22 fill=%22%23175f55%22/%3E%3Cpath d=%22M7 10L21 7V11M7 10V24H25V11H7M25 15H19V20H25%22 stroke=%22white%22 stroke-width=%221.8%22 fill=%22none%22/%3E%3C/svg%3E">',
  '<style>html,body,#wallet-root{height:100%;margin:0;background:#eeefe9}body{overflow:hidden}',
  css, '</style></head><body><div id="wallet-root"></div>',
  '<script id="wallet-frames" type="application/json">' + JSON.stringify(frames) + '</script>',
  '<script>' + code[0].code.replace(/<\/script/gi, '<\\/script') + '</script></body></html>',
].join('\n')
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, html, { flag: values.force ? 'w' : 'wx' })
console.log('Wrote ' + out + ' (' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MB)')

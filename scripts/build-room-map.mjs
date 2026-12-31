// Rebuild the software-rendering lighting asset with the project's pinned Three.js.
// PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chromium node scripts/build-room-map.mjs
// This maintainer tool is independent of the app build. See docs/ROOM_LIGHTING.md.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'

const target = new URL('../src/features/editor/three/room-r188.bin', import.meta.url)
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
try {
  const page = await browser.newPage()
  const modules = new Map([
    ['/three.module.js', 'build/three.module.js'],
    ['/three.core.js', 'build/three.core.js'],
    ['/room.js', 'examples/jsm/environments/RoomEnvironment.js'],
  ])
  // No server and no remote assets. Keep browser module resolution local.
  await page.route('**/*', async route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>',
    })
    if (!modules.has(path)) return route.abort()
    return route.fulfill({
      contentType: 'text/javascript',
      body: await readFile(new URL('../node_modules/three/' + modules.get(path), import.meta.url)),
    })
  })
  await page.goto('http://localhost/')
  const encoded = await page.evaluate(async () => {
    const THREE = await import('three')
    const { RoomEnvironment } = await import('/room.js')
    if (THREE.REVISION !== '188') throw new Error('Review the PMREM format before upgrading this asset')
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const target = pmrem.fromScene(room, 0.04)
    const gl = renderer.getContext()
    const values = []
    const sizes = target.texture.mipmaps.map(mip => mip.width)
    if (sizes.join() !== '256,128,64,32,16,8') throw new Error('Unexpected mip levels')
    for (const [lod, size] of sizes.entries()) {
      const rgba = new Float32Array(size * size * 4)
      for (let face = 0; face < 6; face++) {
        // Three.js reflects X for a loaded cube vs a render target. Swap
        // the two X faces and reverse each row to preserve the orientation.
        renderer.setRenderTarget(target, face < 2 ? 1 - face : face, lod)
        gl.readPixels(0, 0, size, size, gl.RGBA, gl.FLOAT, rgba)
        if (gl.getError() !== gl.NO_ERROR) throw new Error('Cannot read lighting texture')
        for (let y = 0; y < size; y++) {
          for (let x = size - 1; x >= 0; x--) {
            const i = 4 * (y * size + x)
            const sample = rgba[i]
            if (!(sample > 0) || sample !== rgba[i + 1] || sample !== rgba[i + 2] || rgba[i + 3] !== 1) {
              throw new Error('Expected a neutral, opaque room')
            }
            const word = THREE.DataUtils.toHalfFloat(sample)
            if (THREE.DataUtils.fromHalfFloat(word) !== sample) throw new Error('Not a half float')
            values.push(word)
          }
        }
      }
    }
    renderer.setRenderTarget(null)
    target.dispose()
    pmrem.dispose()
    room.dispose()
    renderer.dispose()
    return values
  })
  // Predict each half-float word from the left and upper neighbours, then
  // separate high and low bytes of the signed (zigzag) difference for gzip.
  const bytes = new Uint8Array(2 * encoded.length)
  let i = 0
  for (let size = 256; size >= 8; size /= 2) {
    for (let face = 0; face < 6; face++) {
      for (let p = 0; p < size * size; p++, i++) {
        const left = p % size ? encoded[i - 1] : 0
        const up = p >= size ? encoded[i - size] : 0
        const corner = p >= size && p % size ? encoded[i - size - 1] : 0
        const delta = ((encoded[i] - left - up + corner) << 16) >> 16
        const word = (delta << 1) ^ (delta >> 31)
        bytes[i] = word
        bytes[i + encoded.length] = word >> 8
      }
    }
  }
  const packed = gzipSync(bytes, { level: 9 })
  await writeFile(target, packed)
  console.log(`Wrote ${i} half-float samples in ${packed.length} bytes`)
} finally {
  await browser.close()
}

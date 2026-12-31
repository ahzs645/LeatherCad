import { Color, DataTexture, LinearMipmapLinearFilter, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three'
import { createThreadMaterial } from '../three/stitch-thread'
import type { WalletSpec } from './spec'

export const highlightColors = ['#147d75', '#bc7131']

const SIZE = 256

/** Periodic seed points give the grain a fine, slightly irregular pebble. No photographs or network assets. */
function makeGrain() {
  let seed = 719
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const n = 32
  const seeds = Array.from({ length: n * n }, () => ({ x: random(), y: random(), dye: random() }))
  const level = new Float32Array(SIZE * SIZE)
  const dye = new Uint8Array(SIZE * SIZE * 4)
  const normal = new Uint8Array(SIZE * SIZE * 4)
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const x = i * n / SIZE
    const y = j * n / SIZE
    let first = Infinity
    let next = Infinity
    let color = 0
    for (let row = Math.floor(y) - 1; row <= y + 1; row++) {
      for (let col = Math.floor(x) - 1; col <= x + 1; col++) {
        const point = seeds[(row + n) % n * n + (col + n) % n]
        const d = (col + point.x - x) ** 2 + (row + point.y - y) ** 2
        if (d < first) [next, first, color] = [first, d, point.dye]
        else if (d < next) next = d
      }
    }
    const k = j * SIZE + i
    const relief = Math.min(1, 6 * (next - first))
    level[k] = 0.23 * relief + random() * 0.36 + 0.16 * color
    const gray = Math.round(208 + color * 24 + relief * 12 + random() * 11)
    dye.set([gray, gray, gray, 255], 4 * k)
  }
  const sample = (x: number, y: number) => level[(y + SIZE) % SIZE * SIZE + (x + SIZE) % SIZE]
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = sample(x - 1, y) - sample(x + 1, y)
    const dy = sample(x, y + 1) - sample(x, y - 1)
    const scale = 127.5 / Math.hypot(dx, dy, 1)
    normal.set([128 + scale * dx, 128 + scale * dy, 128 + scale, 255], 4 * (y * SIZE + x))
  }
  return { dye, normal }
}

let grain: ReturnType<typeof makeGrain> | undefined

function swatch(data: Uint8Array) {
  const map = new DataTexture(data, SIZE, SIZE)
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

export function walletMaterials(spec: WalletSpec, textured: boolean) {
  const color = new Color(spec.leatherColor)
  const leather = new MeshStandardMaterial({ name: 'Leather', color, roughness: 0.56, envMapIntensity: 0.56 })
  if (textured) {
    grain ??= makeGrain()
    leather.map = swatch(grain.dye)
    leather.map.colorSpace = SRGBColorSpace
    leather.normalMap = swatch(grain.normal)
    // Supply glTF's green-channel convention directly. The exporter otherwise
    // tries to flip a DataTexture with drawImage, which only accepts canvas sources.
    leather.normalScale.set(0.86, -0.86)
  }
  const edge = new MeshStandardMaterial({ name: 'Burnished edge', color: color.clone().multiplyScalar(0.52), roughness: 0.39 })
  const nickel = new MeshStandardMaterial({ name: 'Nickel', color: '#b6b8bb', metalness: 0.93, roughness: 0.19, envMapIntensity: 1.2 })
  const thread = createThreadMaterial(spec.threadColor)
  thread.name = 'Saddle stitch'
  const selected = highlightColors.map((tint) => {
    const face = leather.clone()
    face.color.set(tint)
    face.emissive.set(tint).multiplyScalar(0.17)
    const side = edge.clone()
    side.color.set(tint).multiplyScalar(0.42)
    return [face, side]
  })
  const ghost = [0.065, 0.25].map((opacity) => new MeshBasicMaterial({
    color: '#5a5650', transparent: true, opacity, depthWrite: false, toneMapped: false,
  }))
  return {
    leather, edge, nickel, thread, selected, ghost,
    dispose() {
      leather.map?.dispose()
      leather.normalMap?.dispose()
      for (const m of [leather, edge, nickel, thread, ...selected.flat(), ...ghost]) m.dispose()
    },
  }
}

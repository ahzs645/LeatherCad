import { CompressedCubeTexture, HalfFloatType, LinearSRGBColorSpace, REVISION } from 'three'

const SAMPLES = 524_160 // six faces, 256 down through 8 pixels
type Mip = { data: Uint16Array; width: number; height: number }

export function shouldLoadRoomMap(software: boolean, navigator?: { onLine?: boolean; connection?: { saveData?: boolean; effectiveType?: string } }) {
  const connection = navigator?.connection
  return software && REVISION === '188' && navigator?.onLine !== false && !connection?.saveData &&
    !/2g/.test(connection?.effectiveType ?? '') && typeof DecompressionStream === 'function' &&
    typeof AbortSignal.timeout === 'function'
}

/** Invert the lossless predictor in scripts/build-room-map.mjs. Each word
 * is the bit pattern of a neutral half-float sample, with opaque alpha. */
export function roomFaces(bytes: Uint8Array) {
  if (bytes.length !== SAMPLES * 2) throw new Error('Incomplete room lighting data')
  const faces = Array.from({ length: 6 }, () => ({ width: 256, height: 256, mipmaps: [] as Mip[] }))
  let i = 0
  for (let size = 256; size >= 8; size /= 2) {
    for (const face of faces) {
      const data = new Uint16Array(size * size * 4)
      for (let p = 0; p < size * size; p++, i++) {
        const k = p * 4
        const left = p % size ? data[k - 4] : 0
        const up = p >= size ? data[k - 4 * size] : 0
        const corner = p >= size && p % size ? data[k - 4 * (size + 1)] : 0
        const code = bytes[i] | (bytes[i + SAMPLES] << 8)
        const delta = (code >>> 1) ^ -(code & 1)
        const value = (left + up - corner + delta) & 0xffff
        if (!value || value >= 0x7c00) throw new Error('Invalid room lighting sample')
        data[k] = data[k + 1] = data[k + 2] = value
        data[k + 3] = 0x3c00
      }
      face.mipmaps.push({ width: size, height: size, data })
    }
  }
  return faces
}

export async function loadRoomMap() {
  const response = await fetch(new URL('./room-r188.bin', import.meta.url), { signal: AbortSignal.timeout(1800) })
  if (!response.ok || !response.body) throw new Error('Room lighting unavailable')
  const unpacked = response.body.pipeThrough(new DecompressionStream('gzip'))
  const faces = roomFaces(new Uint8Array(await new Response(unpacked).arrayBuffer()))
  // Three's explicit per-face mip chain uses CompressedCubeTexture, which
  // also accepts raw RGBA data (its default format) at each level.
  const texture = new CompressedCubeTexture(faces, undefined, HalfFloatType)
  texture.isPMREMTexture = true
  texture.colorSpace = LinearSRGBColorSpace
  texture.needsUpdate = true
  return texture
}

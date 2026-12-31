import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { roomFaces, shouldLoadRoomMap } from './room-map'

it('only downloads the prefiltered room for software rendering on a suitable connection', () => {
  expect(shouldLoadRoomMap(false)).toBe(false)
  expect(shouldLoadRoomMap(true, { onLine: true })).toBe(true)
  expect(shouldLoadRoomMap(true, { onLine: false })).toBe(false)
  expect(shouldLoadRoomMap(true, { connection: { saveData: true } })).toBe(false)
  expect(shouldLoadRoomMap(true, { connection: { effectiveType: 'slow-2g' } })).toBe(false)
})

it('restores every half-float value of the reference room, including face orientation', () => {
  const packed = readFileSync(join(import.meta.dirname, 'room-r188.bin'))
  const faces = roomFaces(gunzipSync(packed))
  const hash = createHash('sha256')
  expect(faces).toHaveLength(6)
  for (const face of faces) {
    expect(face.mipmaps.map(mip => mip.width)).toEqual([256, 128, 64, 32, 16, 8])
    for (const mip of face.mipmaps) hash.update(mip.data)
  }
  // Independently read back from the live Three.js r188 GPU texture in
  // cube-face order, then converted to the orientation used by loaded maps.
  expect(hash.digest('hex')).toBe('20d162ebf7c717719b79b60e2317b757a415a58b897f5131bbe9f1dc1243676d')
})

it('rejects incomplete and invalid data so Atelier can recompute the room', () => {
  expect(() => roomFaces(new Uint8Array(5))).toThrow(/Incomplete/)
  expect(() => roomFaces(new Uint8Array(1_048_320))).toThrow(/Invalid/)
})

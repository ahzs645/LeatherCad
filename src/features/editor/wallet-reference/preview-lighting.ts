import { interactiveBudget } from '@atelier/core'
import { CompressedCubeTexture, HalfFloatType, LinearSRGBColorSpace, PMREMGenerator, REVISION, type WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { roomFaces } from '../three/room-map'

export function graphicsBudget(gl: WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name: unknown = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
  return interactiveBudget({ renderer: typeof name === 'string' ? name : null, cores: navigator.hardwareConcurrency })
}

/** Use the editor's prefiltered lighting on software GPUs. Decode the local
 * asset directly so an offline HTML file needs no network permission. */
async function preparedRoom() {
  if (REVISION !== '188' || typeof DecompressionStream !== 'function') return
  const { default: url } = await import('../three/room-r188.bin?url&inline')
  if (!url.startsWith('data:')) return
  const packed = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), (c) => c.charCodeAt(0))
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  const faces = roomFaces(new Uint8Array(await new Response(stream).arrayBuffer()))
  const texture = new CompressedCubeTexture(faces, undefined, HalfFloatType)
  texture.isPMREMTexture = true
  texture.colorSpace = LinearSRGBColorSpace
  texture.needsUpdate = true
  return { texture, dispose: () => texture.dispose() }
}

export async function studioLight(renderer: WebGLRenderer, software: boolean, active: () => boolean) {
  if (software) {
    const prepared = await preparedRoom().catch(() => null)
    if (prepared) return prepared
    if (!active()) return
  }
  const room = new RoomEnvironment()
  const generator = new PMREMGenerator(renderer)
  try {
    return generator.fromScene(room, 0.04)
  } finally {
    room.dispose()
    generator.dispose()
  }
}

import type { RgbaImage } from '@atelier/geometry'
import type { Point } from '../../cad/cad-types'
import { PhotoTraceSession } from './photo-trace-session'
import type { FlatArea, FlatView, LoadedPhoto, PhotoSize, PhotoTraceRequest, PhotoTraceResult } from './photo-trace-types'

/** What the dialog can ask of the thread that holds the photo. */
export type PhotoTraceCall =
  | { ask: 'decode'; file: Blob; mostPixels: number }
  | { ask: 'pixels'; photo: RgbaImage; loaded: LoadedPhoto }
  | { ask: 'snap'; corners: Point[] }
  | { ask: 'view'; size: PhotoSize }
  | { ask: 'picture'; size: PhotoSize; area: FlatArea; mostPixels: number }
  | { ask: 'trace'; request: PhotoTraceRequest }

export type PhotoTraceAnswers = {
  /** Null when this thread has no way to decode pictures. */
  decode: LoadedPhoto | null
  pixels: LoadedPhoto
  snap: { corners: Point[]; found: boolean[] }
  view: FlatView
  picture: { picture: RgbaImage; mmPerPixel: number }
  trace: PhotoTraceResult
}

/** Read a decoded picture into memory, smaller when it is more than can be kept. */
export function readPixels(
  source: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
  mostPixels: number,
  makeCanvas: (width: number, height: number) => OffscreenCanvas | HTMLCanvasElement,
): { photo: RgbaImage; loaded: LoadedPhoto } {
  const shrink = Math.max(1, Math.sqrt((width * height) / mostPixels))
  const w = Math.max(1, Math.round(width / shrink))
  const h = Math.max(1, Math.round(height / shrink))
  const context = makeCanvas(w, h).getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D | null
  if (!context) throw new Error('This browser cannot read pictures')
  // See-through parts of a drawing are paper.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, w, h)
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, 0, 0, w, h)
  const { data } = context.getImageData(0, 0, w, h)
  return { photo: { width: w, height: h, data }, loaded: { width, height, shrink: width / w } }
}

/** Answers calls about one photo at a time; the same code serves the worker and the page itself. */
export function createPhotoTraceServer() {
  let session: PhotoTraceSession | null = null
  const open = () => {
    if (!session) throw new Error('No photo is open')
    return session
  }
  return async (call: PhotoTraceCall): Promise<PhotoTraceAnswers[PhotoTraceCall['ask']]> => {
    switch (call.ask) {
      case 'decode': {
        session = null
        if (typeof createImageBitmap === 'undefined' || typeof OffscreenCanvas === 'undefined') return null
        const bitmap = await createImageBitmap(call.file, { imageOrientation: 'from-image' })
        try {
          const { photo, loaded } = readPixels(bitmap, bitmap.width, bitmap.height, call.mostPixels, (w, h) => new OffscreenCanvas(w, h))
          session = new PhotoTraceSession(photo, loaded)
          return loaded
        } finally {
          bitmap.close()
        }
      }
      case 'pixels':
        session = new PhotoTraceSession(call.photo, call.loaded)
        return call.loaded
      case 'snap':
        return open().snap(call.corners)
      case 'view':
        return open().view(call.size)
      case 'picture':
        return open().picture(call.size, call.area, call.mostPixels)
      case 'trace':
        return open().trace(call.request)
    }
  }
}

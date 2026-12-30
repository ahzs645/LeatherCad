import { createPhotoTraceServer, readPixels, type PhotoTraceAnswers, type PhotoTraceCall } from './photo-trace-protocol'
import type { LoadedPhoto } from './photo-trace-types'

/** A 12-megapixel photo is kept whole. Past this it is made smaller, which is said in the dialog. */
export const MOST_PHOTO_PIXELS = 16_000_000

export type PhotoTraceClient = {
  ask<Call extends PhotoTraceCall>(call: Call, transfer?: Transferable[]): Promise<PhotoTraceAnswers[Call['ask']]>
  dispose(): void
}

/** The photo lives in a worker of its own while the dialog is open. Without workers it is the same work done here. */
export function createPhotoTraceClient(): PhotoTraceClient {
  if (typeof Worker === 'undefined') {
    const serve = createPhotoTraceServer()
    return { ask: (call) => serve(call) as never, dispose: () => {} }
  }
  let worker: Worker | null = null
  const waiting = new Map<number, { resolve: (answer: never) => void; reject: (error: Error) => void }>()
  let next = 1
  const stop = (message: string) => {
    worker?.terminate()
    worker = null
    for (const { reject } of waiting.values()) reject(new Error(message))
    waiting.clear()
  }
  const start = () => {
    const started = new Worker(new URL('./photo-trace.worker.ts', import.meta.url), { type: 'module' })
    started.onmessage = ({ data }: MessageEvent<{ id: number; answer?: never; error?: string }>) => {
      const entry = waiting.get(data.id)
      waiting.delete(data.id)
      if (data.error === undefined) entry?.resolve(data.answer as never)
      else entry?.reject(new Error(data.error))
    }
    started.onerror = (event) => stop(event.message || 'The tracing worker stopped')
    return started
  }
  return {
    ask: (call, transfer = []) => new Promise((resolve, reject) => {
      worker ??= start()
      const id = next
      next += 1
      waiting.set(id, { resolve: resolve, reject })
      worker.postMessage({ id, call }, transfer)
    }),
    dispose: () => stop('closed'),
  }
}

/** Open a picture in the worker, decoding it here where the worker cannot. */
export async function openPhoto(client: PhotoTraceClient, file: Blob): Promise<LoadedPhoto> {
  const loaded = await client.ask({ ask: 'decode', file, mostPixels: MOST_PHOTO_PIXELS }).catch(() => null)
  if (loaded) return loaded
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const pixels = readPixels(image, image.naturalWidth, image.naturalHeight, MOST_PHOTO_PIXELS, (width, height) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      return canvas
    })
    return await client.ask({ ask: 'pixels', ...pixels }, [pixels.photo.data.buffer])
  } finally {
    URL.revokeObjectURL(url)
  }
}

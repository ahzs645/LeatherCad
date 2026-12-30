import type { VideoCodec } from 'mediabunny'
import type { FilmSettings } from './opening-film'

/** Shops and phones take H.264. The others are for browsers that cannot make that. */
const CODECS: VideoCodec[] = ['avc', 'hevc', 'vp9', 'av1']

export type Filmed = { blob: Blob; codec: VideoCodec }

/**
 * Turns pictures drawn on a canvas into an MP4. Each is given its own moment in the
 * film, so a slow computer takes longer over it and the film runs just as smoothly.
 */
export async function encodeFilm({ canvas, width, height, fps, count, draw, signal, onProgress, quality }: {
  canvas: HTMLCanvasElement
  width: number
  height: number
  fps: number
  count: number
  draw: (index: number) => void
  signal: AbortSignal
  onProgress: (share: number) => void
  quality: FilmSettings['quality']
}): Promise<Filmed> {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, QUALITY_MEDIUM, QUALITY_VERY_HIGH, getFirstEncodableVideoCodec } = await import('mediabunny')
  const bitrate = { small: QUALITY_MEDIUM, good: QUALITY_HIGH, best: QUALITY_VERY_HIGH }[quality]
  const codec = typeof VideoEncoder === 'undefined' ? null : await getFirstEncodableVideoCodec(CODECS, { width, height, bitrate })
  if (!codec) throw new Error('This browser cannot make videos. Use a current Chrome, Edge or Safari')
  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  const source = new CanvasSource(canvas, { codec, bitrate })
  output.addVideoTrack(source, { frameRate: fps })
  try {
    await output.start()
    for (let index = 0; index < count; index += 1) {
      signal.throwIfAborted()
      // Drawn and taken in one go: the canvas does not keep its picture.
      draw(index)
      await source.add(index / fps, 1 / fps)
      onProgress((index + 1) / count)
      // Lets the page answer, above all to the button that stops it.
      if (index % 2 === 0) await new Promise((resolve) => setTimeout(resolve))
    }
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => {})
    throw error
  }
  return { blob: new Blob([target.buffer!], { type: 'video/mp4' }), codec }
}

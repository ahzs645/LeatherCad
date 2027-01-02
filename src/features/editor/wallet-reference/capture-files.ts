import type { Point } from '../cad/cad-types'
import type { PhotoTraceFrame } from '../ops/photo-trace/photo-trace-types'
import type { WalletDimension } from './spec'

export type WalletStill = {
  url: string
  width: number
  height: number
  name: string
  timeSec?: number
  sample?: (point: Point, size: 1 | 5) => string
}

export type ColorSampler = (field: 'leatherColor' | 'liningColor' | 'threadColor', hex: string) => void
export type TraceFrame = (frame: WalletStill, size: PhotoTraceFrame['size']) => void

export type InitialReference = {
  initialSrc?: string
  initialName?: string
  initialTimeSec?: number
  /** Two scale marks followed by up to two target marks. Coordinates run from 0 to 1. */
  initialMarks?: Point[]
  initialKnownMm?: number
  initialField?: WalletDimension
}

export const ACCEPT_REFERENCE = 'image/jpeg,image/png,image/webp,image/avif,image/bmp,video/mp4,video/webm,video/quicktime,.m4v'

export function referenceKind(file: Pick<File, 'type' | 'name'>): 'image' | 'video' | null {
  if (file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(file.name)) return 'video'
  if (/^image\/(jpeg|png|webp|avif|bmp)$/i.test(file.type) || /\.(jpe?g|png|webp|avif|bmp)$/i.test(file.name)) return 'image'
  return null
}

export function sourceName(name: string) {
  // Keep the extension when shortening long video captions.
  const short = name.split(/[\\/]/).pop()?.normalize('NFC').replace(/\p{Cc}/gu, '').trim() || 'Reference'
  return short.length <= 128 ? short : short.slice(0, 99).replace(/[\uD800-\uDBFF]$/, '') + '…' + short.slice(-28).replace(/^[\uDC00-\uDFFF]/, '')
}

/** Freeze animated media as well as video. The limit bounds the memory of local stills and preserves the aspect ratio. */
export function stillDimensions(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) return null
  const ratio = Math.min(1, 4096 / Math.max(width, height), Math.sqrt(4_000_000 / (width * height)))
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) }
}

/** Average only the opaque, composited pixels inside the image, even at its edges. */
export function swatchAt(
  context: Pick<CanvasRenderingContext2D, 'getImageData'>,
  frame: { width: number; height: number },
  at: Point,
  size: 1 | 5,
): string {
  const radius = Math.floor(size / 2)
  const x = Math.max(0, Math.min(frame.width - 1, Math.floor(at.x)))
  const y = Math.max(0, Math.min(frame.height - 1, Math.floor(at.y)))
  const left = Math.max(0, x - radius)
  const top = Math.max(0, y - radius)
  const width = Math.min(frame.width, x + radius + 1) - left
  const height = Math.min(frame.height, y + radius + 1) - top
  const { data } = context.getImageData(left, top, width, height)
  const rgb = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) {
    rgb[0] += data[i]
    rgb[1] += data[i + 1]
    rgb[2] += data[i + 2]
  }
  return '#' + rgb.map((sum) => Math.round(sum / (width * height)).toString(16).padStart(2, '0')).join('')
}

export function freezeStill(element: HTMLVideoElement | HTMLImageElement, name: string, timeSec?: number): WalletStill {
  const size = element instanceof HTMLVideoElement
    ? stillDimensions(element.videoWidth, element.videoHeight)
    : stillDimensions(element.naturalWidth, element.naturalHeight)
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context || !size) throw new Error('The frame could not be read.')
  canvas.width = size.width
  canvas.height = size.height
  context.imageSmoothingQuality = 'high'
  context.fillStyle = '#fff'
  context.fillRect(0, 0, size.width, size.height)
  context.drawImage(element, 0, 0, size.width, size.height)
  const url = canvas.toDataURL('image/jpeg', 0.97)
  if (url === 'data:,') throw new Error('The frame could not be read.')
  return { ...size, url, timeSec, name: sourceName(name), sample: (at, n) => swatchAt(context, size, at, n) }
}

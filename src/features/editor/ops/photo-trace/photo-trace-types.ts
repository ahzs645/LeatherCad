import type { ImageSignal, RgbaImage, TracedPath } from '@atelier/geometry'
import type { Point } from '../../cad/cad-types'

/** How the real size of what is in the photo is known. Points are in photo pixels. */
export type PhotoSize =
  | { kind: 'scale'; mmPerPixel: number }
  | { kind: 'distance'; from: Point; to: Point; mm: number }
  /** Four corners of something flat and rectangular; this also undoes the tilt of the camera. */
  | { kind: 'corners'; corners: Point[]; widthMm: number; heightMm: number }

/** Temporary image handed to the tracing dialog with its original pixel-space scale. */
export type PhotoTraceFrame = { file: File; size: Exclude<PhotoSize, { kind: 'scale' }> }

/** A rectangle on the straightened picture, in millimetres. */
export type FlatArea = { x: number; y: number; width: number; height: number }

export type PhotoTraceSettings = {
  /** The edge of a thing, or the middle of drawn lines. */
  mode: 'outline' | 'lines'
  /** Is the thing darker than what it lies on? */
  dark: 'auto' | boolean
  signal: 'auto' | ImageSignal
  evenLight: boolean
  /** Where between background (0) and object (1) the edge is taken. */
  level: number
  /** Marks smaller than this across are ignored. */
  speckMm: number
  holes: boolean
  /** Gaps up to this long in a drawn line are bridged. */
  gapMm: number
  toleranceMm: number
  /** Leave out the sheet or card the size was taken from. */
  skipReference: boolean
}

export const DEFAULT_PHOTO_TRACE_SETTINGS: PhotoTraceSettings = {
  mode: 'outline',
  dark: 'auto',
  signal: 'auto',
  evenLight: true,
  level: 0.5,
  speckMm: 4,
  holes: true,
  gapMm: 0,
  toleranceMm: 0.3,
  skipReference: true,
}

export type LoadedPhoto = {
  /** The size positions in the photo are given in: its own pixels, the right way up. */
  width: number
  height: number
  /** How many of those one pixel that is worked with stands for; above 1 for a photo too large to keep whole. */
  shrink: number
}

/** The whole usable photo, straightened and to scale. */
export type FlatView = {
  area: FlatArea
  picture: RgbaImage
}

export type PhotoTraceRequest = {
  size: PhotoSize
  area: FlatArea
  settings: PhotoTraceSettings
}

export type PhotoTraceResult = {
  /** In millimetres on the straightened picture. */
  paths: TracedPath[]
  specks: number
  leftOut: number
  /** Whether the sheet or card was found and left out. */
  skippedReference: boolean
  mmPerPixel: number
  /** What was found when it was left to be picked. */
  dark: boolean
  signal: ImageSignal
  /** How cleanly the object and its background part, 0 to 1. */
  clarity: number
  strokeWidthMm: number
}

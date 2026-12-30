import type { RgbaImage } from '@atelier/geometry'
import type { TracingOverlay } from '../../cad/cad-types'
import { dataUrlToUint8Array } from '../tracing-asset-ops'
import { readScanDpi } from './photo-size'
import { overlayScale } from './photo-trace-shapes'

/** A picture to trace and what is known of its size. */
export type PhotoSource = {
  /** Tells one from the next. */
  key: string
  name: string
  file: Blob
  url: string
  /** Set when it is a tracing already in the drawing. */
  overlay: TracingOverlay | null
  /** Real size of one of its pixels, when the file or the tracing says. */
  mmPerPixel: number | null
  /** What said so. */
  knownFrom: 'overlay' | 'scan' | 'pdf' | null
  /** Set for a PDF of several pages. */
  pages: { file: Blob; page: number; count: number } | null
}

const MOST_PDF_PIXELS = 12_000_000
let count = 0

function source(fields: Omit<PhotoSource, 'key' | 'url'>): PhotoSource {
  count += 1
  return { ...fields, key: `photo-${count}`, url: URL.createObjectURL(fields.file) }
}

const isPdf = (file: Blob, name: string) => file.type === 'application/pdf' || name.toLowerCase().endsWith('.pdf')

async function renderPdf(bytes: Uint8Array, page: number) {
  const { renderPdfPageToTracingImage } = await import('../tracing-pdf-render')
  const rendered = await renderPdfPageToTracingImage(bytes, page, MOST_PDF_PIXELS)
  return { ...rendered, file: new Blob([dataUrlToUint8Array(rendered.renderDataUrl)], { type: 'image/png' }) }
}

export async function photoFromFile(file: File, page = 1): Promise<PhotoSource> {
  if (isPdf(file, file.name)) {
    const rendered = await renderPdf(new Uint8Array(await file.arrayBuffer()), page)
    return source({
      name: file.name, file: rendered.file, overlay: null, mmPerPixel: rendered.mmPerPixel, knownFrom: 'pdf',
      pages: rendered.pageCount > 1 ? { file, page: rendered.pageNumber, count: rendered.pageCount } : null,
    })
  }
  if (file.type && !file.type.startsWith('image/')) throw new Error('not a picture')
  const dpi = readScanDpi(new Uint8Array(await file.slice(0, 65536).arrayBuffer()))
  return source({ name: file.name, file, overlay: null, mmPerPixel: dpi && 25.4 / dpi, knownFrom: dpi ? 'scan' : null, pages: null })
}

export async function photoFromOverlay(overlay: TracingOverlay): Promise<PhotoSource> {
  if (overlay.kind === 'pdf' && overlay.pdfSourceUrl) {
    // The tracing is a coarse picture of the page; the page itself can be drawn finer.
    const rendered = await renderPdf(dataUrlToUint8Array(overlay.pdfSourceUrl), overlay.pdfPageNumber ?? 1)
    const scale = overlayScale(overlay)
    return source({
      name: overlay.name, file: rendered.file, overlay, pages: null,
      mmPerPixel: scale === null ? rendered.mmPerPixel : (scale * overlay.width) / rendered.width,
      knownFrom: scale === null ? 'pdf' : 'overlay',
    })
  }
  const file = overlay.sourceUrl.startsWith('data:')
    ? new Blob([dataUrlToUint8Array(overlay.sourceUrl)], { type: overlay.sourceUrl.slice(5, overlay.sourceUrl.search(/[;,]/)) })
    : await (await fetch(overlay.sourceUrl)).blob()
  const scale = overlayScale(overlay)
  return source({ name: overlay.name, file, overlay, mmPerPixel: scale, knownFrom: scale === null ? null : 'overlay', pages: null })
}

export function pictureCanvas(picture: RgbaImage): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = picture.width
  canvas.height = picture.height
  const pixels = new ImageData(picture.width, picture.height)
  pixels.data.set(picture.data)
  canvas.getContext('2d')?.putImageData(pixels, 0, 0)
  return canvas
}

export function pictureUrl(picture: RgbaImage): Promise<string> {
  return new Promise((resolve, reject) => {
    pictureCanvas(picture).toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Could not show the picture'))), 'image/jpeg', 0.9)
  })
}

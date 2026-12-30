import { getDocument } from './pdfjs'
import './pdf-worker'
import { canvasToTracingPngDataUrl, dataUrlToUint8Array } from './tracing-asset-ops'

export type PdfRenderResult = {
  renderDataUrl: string
  pageCount: number
  pageNumber: number
  width: number
  height: number
  /** Real size of one pixel, by the page size written in the PDF. */
  mmPerPixel: number
}

export function clampPdfPage(requested: number, pageCount: number) {
  return Math.max(1, Math.min(pageCount, Math.round(requested)))
}

export async function renderPdfPageToTracingImage(
  source: string | Uint8Array,
  requestedPage: number,
  /** Render as finely as a 300 dpi scan, within this many pixels, instead of at 144 dpi. */
  mostPixels?: number,
): Promise<PdfRenderResult> {
  const loadingTask =
    typeof source === 'string' && source.startsWith('data:')
      ? getDocument({ data: dataUrlToUint8Array(source) })
      : typeof source === 'string'
        ? getDocument(source)
        : getDocument({ data: source })
  const document = await loadingTask.promise

  try {
    const pageCount = Math.max(1, document.numPages)
    const pageNumber = clampPdfPage(requestedPage, pageCount)
    const page = await document.getPage(pageNumber)
    const natural = page.getViewport({ scale: 1 })
    const scale = mostPixels === undefined ? 2 : Math.min(300 / 72, Math.sqrt(mostPixels / (natural.width * natural.height)))
    const viewport = page.getViewport({ scale })
    const canvas = window.document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('Unable to render PDF page')
    }

    canvas.width = Math.max(1, Math.round(viewport.width))
    canvas.height = Math.max(1, Math.round(viewport.height))
    await page.render({ canvasContext: context, viewport, canvas }).promise

    return {
      renderDataUrl: canvasToTracingPngDataUrl(canvas),
      pageCount,
      pageNumber,
      width: viewport.width,
      height: viewport.height,
      mmPerPixel: 25.4 / 72 / scale,
    }
  } finally {
    await document.destroy()
  }
}

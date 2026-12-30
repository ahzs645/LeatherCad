/**
 * Documents through document-kit (vendor/document-kit): one layout gives the pictures of the
 * pages on screen, the pages that are printed and the PDF. The kit is large, so its writer
 * and its layout are fetched when a document is first laid out.
 */

import type { Document } from 'document-kit'
import type { LaidOut } from 'document-kit/layout'
import type { Typeface } from './typeface'

const fetchKit = () => Promise.all([import('document-kit/docx'), import('document-kit/layout')]).then(([{ writeDocx }, { layoutDocx }]) => ({ writeDocx, layoutDocx }))
let fetching: ReturnType<typeof fetchKit> | null = null
/** Fetches the kit once; again after a failure. */
export function loadKit() {
  fetching ??= fetchKit()
  fetching.catch(() => { fetching = null })
  return fetching
}

export async function layOutDocument(document: Document, type: Typeface): Promise<LaidOut> {
  const { writeDocx, layoutDocx } = await loadKit()
  return layoutDocx(await writeDocx(document, { creator: 'LeatherCad' }), { namedFonts: type.fonts })
}

/** A Word file, with the fonts in it that are small enough. Word uses one of its own for Japanese. */
export async function wordFile(document: Document, type: Typeface) {
  const { writeDocx } = await loadKit()
  return writeDocx(document, { creator: 'LeatherCad', embedFonts: type.latin })
}

/** An SVG as a PNG, for programs that open a Word file and cannot draw the SVG in it. */
export async function pngOf(svg: string, widthPx: number, heightPx: number): Promise<Uint8Array> {
  const picture = new Image()
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await picture.decode()
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(widthPx)
  canvas.height = Math.round(heightPx)
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The picture could not be drawn.')
  return new Uint8Array(await blob.arrayBuffer())
}

const ENTITIES: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }

/** Opens a window for the pages, which has to happen straight from the press of a button. Null when the browser will not open one. */
export function openPrintWindow() {
  const popup = window.open('', '_blank')
  if (popup) popup.opener = null
  return popup
}

/** Puts the pages in the window, each on a sheet of its own size, and asks where to print them. */
export function printPages(popup: Window, { pages, pageSizes }: { pages: string[]; pageSizes: LaidOut['pageSizes'] }, title: string, language: string) {
  const safe = (value: string) => value.replace(/[<>&"]/g, (char) => ENTITIES[char])
  const { widthPt, heightPt } = pageSizes[0]
  popup.document.open()
  popup.document.write(`<!doctype html><html lang="${safe(language)}"><head><meta charset="utf-8"><title>${safe(title)}</title><style>
@page{size:${widthPt}pt ${heightPt}pt;margin:0}
*{margin:0}html{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:${widthPt}pt;height:${heightPt - 1}pt;overflow:hidden;break-after:page}.page:last-child{break-after:auto}
.page>svg{display:block;width:${widthPt}pt;height:${heightPt}pt}
</style></head><body>${pages.map((page) => `<div class="page">${page.replace(/^\s*<\?xml[^>]*\?>/, '')}</div>`).join('')}</body></html>`)
  popup.document.close()
  popup.focus()
  popup.print()
}

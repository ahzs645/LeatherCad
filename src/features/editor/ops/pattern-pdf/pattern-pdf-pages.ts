import type { Point } from '../../cad/cad-types'
import type { PdfVectorPage } from './pdf-vector-source'

/** The page number that stands for all of them. */
export const ALL_PAGES = 0
const BETWEEN_PAGES_MM = 10

/** The pages laid side by side as one sheet, for a pattern whose pieces are spread over several. */
export function allPagesOf(pages: PdfVectorPage[]): PdfVectorPage {
  let left = 0
  const moved = pages.map((page) => {
    const dx = left
    left += page.widthMm + BETWEEN_PAGES_MM
    const at = ({ x, y }: Point) => ({ x: x + dx, y })
    return {
      paths: page.paths.map((path) => ({
        ...path,
        id: `page-${page.pageNumber}-${path.id}`,
        subpaths: path.subpaths.map((subpath) => ({
          ...subpath,
          polyline: subpath.polyline.map(at),
          segments: subpath.segments.map((segment) => (segment.kind === 'line'
            ? { ...segment, from: at(segment.from), to: at(segment.to) }
            : { ...segment, from: at(segment.from), c1: at(segment.c1), c2: at(segment.c2), to: at(segment.to) })),
        })),
      })),
      text: page.text.map((item) => ({ ...item, position: at(item.position) })),
    }
  })
  return {
    pageNumber: ALL_PAGES,
    pageCount: pages[0]?.pageCount ?? 0,
    widthMm: Math.max(0, left - BETWEEN_PAGES_MM),
    heightMm: Math.max(0, ...pages.map(({ heightMm }) => heightMm)),
    paths: moved.flatMap(({ paths }) => paths),
    text: moved.flatMap(({ text }) => text),
  }
}

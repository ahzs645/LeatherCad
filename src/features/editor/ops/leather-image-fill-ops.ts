import { getBounds, uid } from '../cad/cad-geometry'
import type { LeatherImageFill, LineType, Shape } from '../cad/cad-types'
import { detectOutlines } from './outline-detection'

export function fileToLeatherImageDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('FileReader produced non-string result'))
        return
      }
      resolve(result)
    }
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'))
    reader.readAsDataURL(file)
  })
}

export function readLeatherImageNaturalSize(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth || 1, height: image.naturalHeight || 1 })
    image.onerror = () => reject(new Error('Could not decode leather image'))
    image.src = dataUrl
  })
}

export function computeLeatherImageMmSize(
  bitmapWidth: number,
  bitmapHeight: number,
  dpi: number | undefined,
): { widthMm: number; heightMm: number } {
  if (dpi && dpi > 0) {
    const mmPerPixel = 25.4 / dpi
    return {
      widthMm: bitmapWidth * mmPerPixel,
      heightMm: bitmapHeight * mmPerPixel,
    }
  }
  return { widthMm: bitmapWidth, heightMm: bitmapHeight }
}

export function createLeatherImageFillFromImage(params: {
  name: string
  imageDataUrl: string
  bitmapWidth: number
  bitmapHeight: number
  dpi?: number
  placementBounds?: { minX: number; minY: number; width: number; height: number } | null
}): LeatherImageFill {
  const size = computeLeatherImageMmSize(params.bitmapWidth, params.bitmapHeight, params.dpi)
  const crop = { x: 0, y: 0, width: params.bitmapWidth, height: params.bitmapHeight }
  const placement = params.placementBounds ? coverBox({ crop, rotationDeg: 0 }, params.placementBounds) : { x: 0, y: 0, ...size }
  return {
    id: uid(),
    name: params.name,
    imageDataUrl: params.imageDataUrl,
    bitmapWidth: params.bitmapWidth,
    bitmapHeight: params.bitmapHeight,
    ...placement,
    rotationDeg: 0,
    crop,
    assignedShapeIds: [],
    visible: true,
    opacity: 0.65,
    dpi: params.dpi,
  }
}

type Box = { minX: number; minY: number; width: number; height: number }

/** Size and place that cover `box` without stretching the picture. */
export function coverBox(fill: Pick<LeatherImageFill, 'crop' | 'rotationDeg'>, box: Box) {
  const angle = (fill.rotationDeg * Math.PI) / 180
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  // What the picture must span along its own sides once it is turned.
  const across = box.width * cos + box.height * sin
  const down = box.width * sin + box.height * cos
  const mmPerPixel = Math.max(across / fill.crop.width, down / fill.crop.height)
  const widthMm = fill.crop.width * mmPerPixel
  const heightMm = fill.crop.height * mmPerPixel
  return {
    x: box.minX + (box.width - widthMm) / 2,
    y: box.minY + (box.height - heightMm) / 2,
    widthMm,
    heightMm,
  }
}

export function scaleLeather(fill: LeatherImageFill, factor: number): Partial<LeatherImageFill> {
  const widthMm = Math.max(1, fill.widthMm * factor)
  const heightMm = Math.max(1, fill.heightMm * factor)
  return { widthMm, heightMm, x: fill.x + (fill.widthMm - widthMm) / 2, y: fill.y + (fill.heightMm - heightMm) / 2 }
}

export function createColorLeather(name: string, color: string): LeatherImageFill {
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="${color}"/></svg>`
  return {
    ...createLeatherImageFillFromImage({ name, imageDataUrl: `data:image/svg+xml,${encodeURIComponent(picture)}`, bitmapWidth: 10, bitmapHeight: 10 }),
    color,
  }
}

/**
 * Covers an outline with a leather, or bares it when it already has that one. An
 * outline carries one leather. The first one a leather covers also places it,
 * unless it is `placed` already.
 */
export function toggleLeatherArea(fills: LeatherImageFill[], fillId: string, areaShapeIds: string[], box: Box | null, placed = false): LeatherImageFill[] {
  const area = new Set(areaShapeIds)
  const has = (fill: LeatherImageFill) => fill.assignedShapeIds.some((id) => area.has(id))
  return fills.map((fill) => {
    if (fill.id !== fillId) return has(fill) ? { ...fill, assignedShapeIds: fill.assignedShapeIds.filter((id) => !area.has(id)) } : fill
    if (has(fill)) return { ...fill, assignedShapeIds: fill.assignedShapeIds.filter((id) => !area.has(id)) }
    return {
      ...fill,
      visible: true,
      assignedShapeIds: [...fill.assignedShapeIds, ...areaShapeIds],
      ...(fill.assignedShapeIds.length === 0 && !placed && box && !fill.color ? coverBox(fill, box) : {}),
    }
  })
}

/** Later leathers are drawn over earlier ones. */
export function reorderLeather(fills: LeatherImageFill[], fillId: string, to: 'front' | 'back'): LeatherImageFill[] {
  const fill = fills.find((entry) => entry.id === fillId)
  if (!fill) return fills
  const rest = fills.filter((entry) => entry !== fill)
  return to === 'front' ? [...rest, fill] : [fill, ...rest]
}

export function resolveSelectedClosedOutlineShapeIds(
  shapes: Shape[],
  lineTypes: LineType[],
  selectedShapeIdSet: Set<string>,
) {
  const selectedClosedShapeIds = new Set<string>()
  const outlines = detectOutlines(shapes, lineTypes)
  for (const outline of outlines) {
    if (!outline.isClosed || outline.area <= 0) {
      continue
    }
    if (!outline.shapeIds.some((shapeId) => selectedShapeIdSet.has(shapeId))) {
      continue
    }
    outline.shapeIds.forEach((shapeId) => selectedClosedShapeIds.add(shapeId))
  }
  return selectedClosedShapeIds
}

export function buildLeatherImagePlacementBounds(shapes: Shape[], assignedShapeIds: Set<string>) {
  const assignedShapes = shapes.filter((shape) => assignedShapeIds.has(shape.id))
  if (assignedShapes.length === 0) {
    return null
  }
  return getBounds(assignedShapes)
}

export function clampLeatherImageFill(fill: LeatherImageFill): LeatherImageFill {
  const cropWidth = Math.max(1, Math.min(fill.bitmapWidth, fill.crop.width))
  const cropHeight = Math.max(1, Math.min(fill.bitmapHeight, fill.crop.height))
  return {
    ...fill,
    widthMm: Math.max(1, fill.widthMm),
    heightMm: Math.max(1, fill.heightMm),
    opacity: Math.max(0.05, Math.min(1, fill.opacity)),
    crop: {
      x: Math.max(0, Math.min(fill.bitmapWidth - cropWidth, fill.crop.x)),
      y: Math.max(0, Math.min(fill.bitmapHeight - cropHeight, fill.crop.y)),
      width: cropWidth,
      height: cropHeight,
    },
    assignedShapeIds: Array.from(new Set(fill.assignedShapeIds)),
  }
}

import type { DocFile, FoldLine, HardwareMarker, Layer, Shape, StitchHole, ThreePreviewSettings } from '../cad/cad-types'
import {
  CUT_LINE_TYPE_ID,
  DEFAULT_ACTIVE_LINE_TYPE_ID,
  GUIDE_LINE_TYPE_ID,
  STITCH_LINE_TYPE_ID,
  createDefaultLineTypes,
} from '../cad/line-types'

export type PresetDefinition = {
  id: string
  label: string
  doc: DocFile
}

export function makeLayer(id: string, name: string, stackLevel = 0): Layer {
  return {
    id,
    name,
    visible: true,
    locked: false,
    stackLevel,
  }
}

export function line(id: string, layerId: string, x1: number, y1: number, x2: number, y2: number, lineTypeId = CUT_LINE_TYPE_ID): Shape {
  return {
    id,
    type: 'line',
    layerId,
    lineTypeId,
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
  }
}

export function roundedRectangle(
  id: string,
  layerId: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
  lineTypeId = CUT_LINE_TYPE_ID,
): Shape[] {
  const left = Math.min(x1, x2)
  const right = Math.max(x1, x2)
  const top = Math.min(y1, y2)
  const bottom = Math.max(y1, y2)
  const resolvedRadius = Math.max(0, Math.min(radius, (right - left) / 2, (bottom - top) / 2))
  if (resolvedRadius <= 0) {
    return rectangle(id, layerId, left, top, right, bottom, lineTypeId)
  }

  const cornerSteps = 6
  const cornerPoints = [
    ...Array.from({ length: cornerSteps + 1 }, (_, index) => {
      const angle = -Math.PI / 2 + (index / cornerSteps) * (Math.PI / 2)
      return { x: right - resolvedRadius + Math.cos(angle) * resolvedRadius, y: top + resolvedRadius + Math.sin(angle) * resolvedRadius }
    }),
    ...Array.from({ length: cornerSteps + 1 }, (_, index) => {
      const angle = (index / cornerSteps) * (Math.PI / 2)
      return { x: right - resolvedRadius + Math.cos(angle) * resolvedRadius, y: bottom - resolvedRadius + Math.sin(angle) * resolvedRadius }
    }),
    ...Array.from({ length: cornerSteps + 1 }, (_, index) => {
      const angle = Math.PI / 2 + (index / cornerSteps) * (Math.PI / 2)
      return { x: left + resolvedRadius + Math.cos(angle) * resolvedRadius, y: bottom - resolvedRadius + Math.sin(angle) * resolvedRadius }
    }),
    ...Array.from({ length: cornerSteps + 1 }, (_, index) => {
      const angle = Math.PI + (index / cornerSteps) * (Math.PI / 2)
      return { x: left + resolvedRadius + Math.cos(angle) * resolvedRadius, y: top + resolvedRadius + Math.sin(angle) * resolvedRadius }
    }),
  ]

  return cornerPoints.map((point, index) => {
    const next = cornerPoints[(index + 1) % cornerPoints.length]
    return line(`${id}-${index + 1}`, layerId, point.x, point.y, next.x, next.y, lineTypeId)
  })
}

export function arc(
  id: string,
  layerId: string,
  sx: number,
  sy: number,
  mx: number,
  my: number,
  ex: number,
  ey: number,
  lineTypeId = CUT_LINE_TYPE_ID,
): Shape {
  return {
    id,
    type: 'arc',
    layerId,
    lineTypeId,
    start: { x: sx, y: sy },
    mid: { x: mx, y: my },
    end: { x: ex, y: ey },
  }
}

export function bezier(
  id: string,
  layerId: string,
  sx: number,
  sy: number,
  cx: number,
  cy: number,
  ex: number,
  ey: number,
  lineTypeId = CUT_LINE_TYPE_ID,
): Shape {
  return {
    id,
    type: 'bezier',
    layerId,
    lineTypeId,
    start: { x: sx, y: sy },
    control: { x: cx, y: cy },
    end: { x: ex, y: ey },
  }
}

export function text(
  id: string,
  layerId: string,
  x: number,
  y: number,
  value: string,
  fontSizeMm = 4,
): Shape {
  return {
    id,
    type: 'text',
    layerId,
    lineTypeId: GUIDE_LINE_TYPE_ID,
    start: { x, y },
    end: { x: x + Math.max(fontSizeMm, value.length * fontSizeMm * 0.62), y },
    text: value,
    fontFamily: 'Georgia, serif',
    fontSizeMm,
    transform: 'none',
    radiusMm: 40,
    sweepDeg: 140,
  }
}

export function rectangle(
  idPrefix: string,
  layerId: string,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  lineTypeId = CUT_LINE_TYPE_ID,
): Shape[] {
  return [
    line(`${idPrefix}-top`, layerId, minX, minY, maxX, minY, lineTypeId),
    line(`${idPrefix}-right`, layerId, maxX, minY, maxX, maxY, lineTypeId),
    line(`${idPrefix}-bottom`, layerId, maxX, maxY, minX, maxY, lineTypeId),
    line(`${idPrefix}-left`, layerId, minX, maxY, minX, minY, lineTypeId),
  ]
}

export function stitchBox(idPrefix: string, layerId: string, minX: number, minY: number, maxX: number, maxY: number, inset: number): Shape[] {
  return rectangle(idPrefix, layerId, minX + inset, minY + inset, maxX - inset, maxY - inset, STITCH_LINE_TYPE_ID)
}

export function withPresetStrokeWidth(shape: Shape): Shape {
  if (shape.type === 'text') {
    return shape
  }

  const strokeWidthOverride =
    shape.lineTypeId === STITCH_LINE_TYPE_ID
      ? 1.8
      : shape.lineTypeId === GUIDE_LINE_TYPE_ID
        ? 1.35
        : 2.2

  return { ...shape, strokeWidthOverride }
}

export function buildDoc(
  name: string,
  layers: Layer[],
  shapes: Shape[],
  foldLines: FoldLine[],
  activeLayerId = layers[0]?.id ?? 'layer-1',
  hardwareMarkers: HardwareMarker[] = [],
  threePreviewSettings?: ThreePreviewSettings,
  stitchHoles: StitchHole[] = [],
): DocFile {
  return {
    version: 1,
    units: 'mm',
    layers,
    activeLayerId,
    lineTypes: createDefaultLineTypes(),
    activeLineTypeId: DEFAULT_ACTIVE_LINE_TYPE_ID,
    objects: shapes.map((shape) => ({
      ...shape,
      id: `${name}-${shape.id}`,
    })),
    foldLines: foldLines.map((foldLine) => ({
      ...foldLine,
      id: `${name}-${foldLine.id}`,
      name: foldLine.name,
    })),
    stitchHoles: stitchHoles.map((hole) => ({
      ...hole,
      id: `${name}-${hole.id}`,
      shapeId: `${name}-${hole.shapeId}`,
      chainId: hole.chainId ? `${name}-${hole.chainId}` : undefined,
    })),
    hardwareMarkers: hardwareMarkers.map((marker) => ({
      ...marker,
      id: `${name}-${marker.id}`,
    })),
    threePreviewSettings,
  }
}

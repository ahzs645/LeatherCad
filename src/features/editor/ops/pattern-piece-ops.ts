import { pointInPolygon } from '@atelier/geometry'
import { clamp, sampleShapePoints, uid } from '../cad/cad-geometry'
import type {
  LegacySeamAllowance,
  LineType,
  PatternPiece,
  PieceGrainline,
  PieceLabel,
  PiecePlacementLabel,
  PieceNotch,
  PieceSeamAllowance,
  Point,
  Shape,
} from '../cad/cad-types'
import { DEFAULT_SEAM_ALLOWANCE_MM } from '../editor-constants'
import { type OutlineChain, chainsByShape, detectOutlines } from './outline-detection'
import { buildPatternPieceSeamPolygon, polygonBounds, polygonCenter } from './pattern-piece-seam-geometry'
import { fillText, inEnglish, type Translate } from './fill-text'
export {
  buildPatternPieceSeamGuide,
  buildPatternPieceSeamPath,
  buildPatternPieceSeamPolygon,
  polygonCenter,
} from './pattern-piece-seam-geometry'

/** A pattern label starts this far under the name of its piece. */
const PATTERN_LABEL_OFFSET_MM = 10

export type PieceDerivedLabel = {
  id: string
  text: string
  point: Point
  rotationDeg: number
  fontSizeMm: number
  kind: PieceLabel['kind']
  /** Moved by hand: it stays where it was put. */
  isMoved: boolean
}

export type PieceDerivedGrainline = {
  pieceId: string
  start: Point
  end: Point
}

export type PieceDerivedNotchLine = {
  id: string
  pieceId: string
  start: Point
  end: Point
  showOnSeam: boolean
}

export type PieceDerivedPlacementGuide = {
  id: string
  pieceId: string
  kind: PiecePlacementLabel['kind']
  point: Point
  rotationDeg: number
  widthMm: number
  heightMm: number
  text?: string
}

export const AVAILABLE_PIECE_LABEL_TOKENS = [
  '{{name}}',
  '{{code}}',
  '{{quantity}}',
  '{{annotation}}',
  '{{material}}',
  '{{side}}',
  '{{notes}}',
  '{{fold}}',
  '{{mirror}}',
] as const

export function createDefaultPatternPiece(boundaryShapeId: string, layerId: string, name: string): PatternPiece {
  return {
    id: uid(),
    name,
    boundaryShapeId,
    internalShapeIds: [],
    layerId,
    quantity: 1,
    code: undefined,
    onFold: false,
    material: undefined,
    materialSide: 'either',
    notes: undefined,
    mirrorPair: false,
    orientation: 'any',
    allowFlip: true,
    includeInLayout: true,
    locked: false,
  }
}

export function createDefaultPieceGrainline(pieceId: string): PieceGrainline {
  return {
    pieceId,
    visible: true,
    mode: 'auto',
    rotationDeg: 90,
    anchor: 'center',
  }
}

export function createDefaultPieceLabels(piece: PatternPiece): PieceLabel[] {
  return [
    {
      id: uid(),
      pieceId: piece.id,
      visible: true,
      kind: 'piece',
      textTemplate: '{{name}} x{{quantity}}',
      rotationDeg: 0,
      anchor: 'center',
      offsetX: 0,
      offsetY: 0,
      fontSizeMm: 8,
    },
    {
      id: uid(),
      pieceId: piece.id,
      visible: false,
      kind: 'pattern',
      textTemplate: '{{name}}',
      rotationDeg: 0,
      anchor: 'center',
      offsetX: 0,
      offsetY: PATTERN_LABEL_OFFSET_MM,
      fontSizeMm: 6,
    },
  ]
}

export function createDefaultPiecePlacementLabel(pieceId: string): PiecePlacementLabel {
  return {
    id: uid(),
    pieceId,
    name: 'Placement Label',
    visible: true,
    kind: 'cross',
    anchor: 'center',
    edgeIndex: 0,
    t: 0.5,
    offsetX: 0,
    offsetY: 0,
    widthMm: 6,
    heightMm: 6,
    rotationDeg: 0,
    text: undefined,
    showOnSeam: false,
  }
}

export function createDefaultPieceSeamAllowance(pieceId: string, offsetMm = DEFAULT_SEAM_ALLOWANCE_MM): PieceSeamAllowance {
  return {
    id: uid(),
    pieceId,
    enabled: true,
    defaultOffsetMm: Math.max(0.1, Math.abs(offsetMm)),
    edgeOverrides: [],
  }
}

export function resolvePatternPieceChains(shapes: Shape[], lineTypes: LineType[]) {
  const chains = detectOutlines(shapes, lineTypes)
  return {
    chains,
    byShapeId: chainsByShape(chains),
  }
}

export function getPatternPieceChain(
  piece: PatternPiece,
  chainsByShapeId: Map<string, OutlineChain>,
): OutlineChain | null {
  const chain = chainsByShapeId.get(piece.boundaryShapeId) ?? null
  return chain?.isClosed ? chain : null
}

/** Closed cut lines inside an outline, which no other piece is made of. */
export function cutOutsInside(outline: OutlineChain, chains: Iterable<OutlineChain>, pieces: readonly PatternPiece[]): OutlineChain[] {
  const edges = new Set(pieces.map((piece) => piece.boundaryShapeId))
  return [...new Set(chains)].filter((chain) => chain !== outline && chain.isClosed && chain.area < outline.area &&
    !chain.shapeIds.some((id) => edges.has(id)) && chain.polygon.every((point) => pointInPolygon(point, outline.polygon)))
}

/** What the inspector lists of a layer to go with a piece: a closed line as one, whatever it is drawn of. */
export type InternalPath = { id: string; shapeIds: string[]; label: string }

export function internalPathsOf(piece: PatternPiece, shapes: readonly Shape[], chainsByShapeId: ReadonlyMap<string, OutlineChain>, pieces: readonly PatternPiece[], t: Translate = inEnglish): InternalPath[] {
  const taken = new Set(pieces.flatMap(({ boundaryShapeId }) => [boundaryShapeId, ...(chainsByShapeId.get(boundaryShapeId)?.shapeIds ?? [])]))
  const outline = chainsByShapeId.get(piece.boundaryShapeId)
  const listed = new Set<OutlineChain>()
  const count = new Map<string, number>()
  return shapes.flatMap((shape): InternalPath[] => {
    if (shape.layerId !== piece.layerId || taken.has(shape.id)) return []
    const chain = chainsByShapeId.get(shape.id)
    if (chain?.isClosed) {
      if (listed.has(chain)) return []
      listed.add(chain)
      const isInside = outline?.isClosed && chain.polygon.every((point) => pointInPolygon(point, outline.polygon))
      if (!isInside && !chain.shapeIds.some((id) => piece.internalShapeIds.includes(id))) return []
      const [x, y] = [chain.polygon.map((point) => point.x), chain.polygon.map((point) => point.y)]
      const sized = [x, y].map((values) => Number((Math.max(...values) - Math.min(...values)).toFixed(1))).join(' × ')
      return [{ id: shape.id, shapeIds: chain.shapeIds, label: fillText(t('Cut-out {size} mm'), { size: sized }) }]
    }
    count.set(shape.type, (count.get(shape.type) ?? 0) + 1)
    return [{ id: shape.id, shapeIds: [shape.id], label: `${t(shape.type)} ${count.get(shape.type)}` }]
  }).sort((a, b) => Number(chainsByShapeId.get(b.id)?.isClosed === true) - Number(chainsByShapeId.get(a.id)?.isClosed === true))
}

export function pointAlongPolyline(polyline: Point[], edgeIndex: number, t: number) {
  if (polyline.length < 2) {
    return null
  }
  const start = polyline[Math.max(0, Math.min(polyline.length - 2, edgeIndex))]
  const end = polyline[Math.max(1, Math.min(polyline.length - 1, edgeIndex + 1))]
  const safeT = clamp(t, 0, 1)
  return {
    point: {
      x: start.x + (end.x - start.x) * safeT,
      y: start.y + (end.y - start.y) * safeT,
    },
    tangent: {
      x: end.x - start.x,
      y: end.y - start.y,
    },
  }
}

export function buildPieceDerivedGrainline(
  piece: PatternPiece,
  grainline: PieceGrainline | undefined,
  chain: OutlineChain,
): PieceDerivedGrainline | null {
  if (!grainline?.visible) {
    return null
  }
  const bounds = polygonBounds(chain.polygon)
  const center = polygonCenter(chain.polygon)
  if (!bounds || !center) {
    return null
  }
  const lengthMm =
    typeof grainline.lengthMm === 'number' && Number.isFinite(grainline.lengthMm) && grainline.lengthMm > 0
      ? grainline.lengthMm
      : Math.max(bounds.height, bounds.width * 0.6)
  const rotationDeg = grainline.mode === 'auto'
    ? bounds.height >= bounds.width ? 90 : 0
    : grainline.rotationDeg
  const radians = (rotationDeg * Math.PI) / 180
  const dx = Math.cos(radians) * (lengthMm / 2)
  const dy = Math.sin(radians) * (lengthMm / 2)
  return {
    pieceId: piece.id,
    start: { x: center.x - dx, y: center.y - dy },
    end: { x: center.x + dx, y: center.y + dy },
  }
}

function applyTemplate(template: string, piece: PatternPiece) {
  const tokenMap: Record<(typeof AVAILABLE_PIECE_LABEL_TOKENS)[number], string> = {
    '{{name}}': piece.name,
    '{{code}}': piece.code ?? '',
    '{{quantity}}': String(piece.quantity),
    '{{annotation}}': piece.annotation ?? '',
    '{{material}}': piece.material ?? '',
    '{{side}}': piece.materialSide ?? 'either',
    '{{notes}}': piece.notes ?? '',
    '{{fold}}': piece.onFold ? 'On fold' : '',
    '{{mirror}}': piece.mirrorPair ? 'Mirror pair' : '',
  }

  let text = template
  for (const token of AVAILABLE_PIECE_LABEL_TOKENS) {
    text = text.replaceAll(token, tokenMap[token])
  }

  return text
    .replaceAll(/\s*\n\s*/g, ' ')
    .replaceAll(/\s{2,}/g, ' ')
    .trim()
}

export function buildPieceDerivedLabels(
  piece: PatternPiece,
  labels: PieceLabel[],
  chain: OutlineChain,
): PieceDerivedLabel[] {
  const center = polygonCenter(chain.polygon)
  if (!center) {
    return []
  }
  return labels
    .filter((label) => label.pieceId === piece.id && label.visible)
    .map((label) => ({
      id: label.id,
      text: applyTemplate(label.textTemplate, piece).trim(),
      point: {
        x: center.x + label.offsetX,
        y: center.y + label.offsetY,
      },
      rotationDeg: label.rotationDeg,
      fontSizeMm: label.fontSizeMm,
      kind: label.kind,
      isMoved: label.offsetX !== 0 || label.offsetY !== (label.kind === 'pattern' ? PATTERN_LABEL_OFFSET_MM : 0),
    }))
    .filter((label) => label.text.length > 0)
}

export function buildPieceDerivedNotches(
  piece: PatternPiece,
  pieceNotches: PieceNotch[],
  chain: OutlineChain,
  seamAllowance?: PieceSeamAllowance,
): PieceDerivedNotchLine[] {
  const seamPolygon = seamAllowance ? buildPatternPieceSeamPolygon(chain, seamAllowance) : null

  return pieceNotches
    .filter((notch) => notch.pieceId === piece.id)
    .flatMap((notch) => {
      const referencePolyline = notch.showOnSeam && seamPolygon ? seamPolygon : chain.polygon
      const sampled = pointAlongPolyline(referencePolyline, notch.edgeIndex, notch.t)
      if (!sampled) {
        return []
      }
      const tangentLength = Math.hypot(sampled.tangent.x, sampled.tangent.y)
      if (tangentLength < 1e-6) {
        return []
      }
      const tangentX = sampled.tangent.x / tangentLength
      const tangentY = sampled.tangent.y / tangentLength
      const normalAngle = notch.angleMode === 'fixed'
        ? ((notch.angleDeg ?? 90) * Math.PI) / 180
        : Math.atan2(tangentY, tangentX) + Math.PI / 2
      const normalX = Math.cos(normalAngle)
      const normalY = Math.sin(normalAngle)
      const halfWidth = Math.max(0, notch.widthMm) / 2
      const length = Math.max(0.5, notch.lengthMm)

      if (notch.style === 'double') {
        return [-halfWidth, halfWidth].map((offset, index) => ({
          id: `${notch.id}-${index}`,
          pieceId: piece.id,
          start: {
            x: sampled.point.x + tangentX * offset,
            y: sampled.point.y + tangentY * offset,
          },
          end: {
            x: sampled.point.x + tangentX * offset + normalX * length,
            y: sampled.point.y + tangentY * offset + normalY * length,
          },
          showOnSeam: notch.showOnSeam,
        }))
      }

      if (notch.style === 'v') {
        return [
          {
            id: `${notch.id}-a`,
            pieceId: piece.id,
            start: sampled.point,
            end: {
              x: sampled.point.x + normalX * length + tangentX * halfWidth,
              y: sampled.point.y + normalY * length + tangentY * halfWidth,
            },
            showOnSeam: notch.showOnSeam,
          },
          {
            id: `${notch.id}-b`,
            pieceId: piece.id,
            start: sampled.point,
            end: {
              x: sampled.point.x + normalX * length - tangentX * halfWidth,
              y: sampled.point.y + normalY * length - tangentY * halfWidth,
            },
            showOnSeam: notch.showOnSeam,
          },
        ]
      }

      return [
        {
          id: notch.id,
          pieceId: piece.id,
          start: sampled.point,
          end: {
            x: sampled.point.x + normalX * length,
            y: sampled.point.y + normalY * length,
          },
          showOnSeam: notch.showOnSeam,
        },
      ]
    })
}

export function buildPieceDerivedPlacementGuides(
  piece: PatternPiece,
  placementLabels: PiecePlacementLabel[],
  chain: OutlineChain,
  seamAllowance?: PieceSeamAllowance,
): PieceDerivedPlacementGuide[] {
  const center = polygonCenter(chain.polygon)
  const seamPolygon = seamAllowance ? buildPatternPieceSeamPolygon(chain, seamAllowance) : null

  return placementLabels
    .filter((label) => label.pieceId === piece.id && label.visible)
    .flatMap((label) => {
      if (label.anchor === 'center') {
        if (!center) {
          return []
        }
        return [{
          id: label.id,
          pieceId: piece.id,
          kind: label.kind,
          point: { x: center.x + label.offsetX, y: center.y + label.offsetY },
          rotationDeg: label.rotationDeg,
          widthMm: label.widthMm,
          heightMm: label.heightMm,
          text: label.text,
        }]
      }

      const referencePolyline = label.showOnSeam && seamPolygon ? seamPolygon : chain.polygon
      const sampled = pointAlongPolyline(referencePolyline, label.edgeIndex, label.t)
      if (!sampled) {
        return []
      }
      const tangentLength = Math.hypot(sampled.tangent.x, sampled.tangent.y)
      if (tangentLength < 1e-6) {
        return []
      }
      const tangentX = sampled.tangent.x / tangentLength
      const tangentY = sampled.tangent.y / tangentLength
      const normalX = -tangentY
      const normalY = tangentX

      return [{
        id: label.id,
        pieceId: piece.id,
        kind: label.kind,
        point: {
          x: sampled.point.x + tangentX * label.offsetX + normalX * label.offsetY,
          y: sampled.point.y + tangentY * label.offsetX + normalY * label.offsetY,
        },
        rotationDeg: Math.atan2(tangentY, tangentX) * (180 / Math.PI) + label.rotationDeg,
        widthMm: label.widthMm,
        heightMm: label.heightMm,
        text: label.text,
      }]
    })
}

export function migrateLegacySeamAllowances(
  legacyEntries: LegacySeamAllowance[],
  patternPieces: PatternPiece[],
): PieceSeamAllowance[] {
  const byBoundaryShapeId = new Map(patternPieces.map((piece) => [piece.boundaryShapeId, piece]))
  const migrated: PieceSeamAllowance[] = []
  for (const entry of legacyEntries) {
    const piece = byBoundaryShapeId.get(entry.shapeId)
    if (!piece) {
      continue
    }
    migrated.push(createDefaultPieceSeamAllowance(piece.id, entry.offsetMm))
  }
  return migrated
}

export function clonePatternPieceSelection(
  patternPieces: PatternPiece[],
  pieceGrainlines: PieceGrainline[],
  pieceLabels: PieceLabel[],
  piecePlacementLabels: PiecePlacementLabel[],
  seamAllowances: PieceSeamAllowance[],
  pieceNotches: PieceNotch[],
  shapeIdMap: Map<string, string>,
): {
  patternPieces: PatternPiece[]
  pieceGrainlines: PieceGrainline[]
  pieceLabels: PieceLabel[]
  piecePlacementLabels: PiecePlacementLabel[]
  seamAllowances: PieceSeamAllowance[]
  pieceNotches: PieceNotch[]
  /** The copy of each piece, by the id of the original. */
  pieceIds: Map<string, string>
} {
  const sourcePieces = patternPieces.filter((piece) => shapeIdMap.has(piece.boundaryShapeId))
  const createdPieces = sourcePieces
    .map((piece) => {
      const nextId = uid()
      return {
        ...piece,
        id: nextId,
        boundaryShapeId: shapeIdMap.get(piece.boundaryShapeId) ?? piece.boundaryShapeId,
        internalShapeIds: piece.internalShapeIds.map((shapeId) => shapeIdMap.get(shapeId) ?? shapeId),
      }
    })

  const pieceIdMap = new Map(sourcePieces.map((piece, index) => [piece.id, createdPieces[index].id]))

  return {
    pieceIds: pieceIdMap,
    patternPieces: createdPieces,
    pieceGrainlines: pieceGrainlines
      .filter((grainline) => pieceIdMap.has(grainline.pieceId))
      .map((grainline) => ({
        ...grainline,
        pieceId: pieceIdMap.get(grainline.pieceId) ?? grainline.pieceId,
      })),
    pieceLabels: pieceLabels
      .filter((label) => pieceIdMap.has(label.pieceId))
      .map((label) => ({
        ...label,
        id: uid(),
        pieceId: pieceIdMap.get(label.pieceId) ?? label.pieceId,
      })),
    piecePlacementLabels: piecePlacementLabels
      .filter((label) => pieceIdMap.has(label.pieceId))
      .map((label) => ({
        ...label,
        id: uid(),
        pieceId: pieceIdMap.get(label.pieceId) ?? label.pieceId,
      })),
    seamAllowances: seamAllowances
      .filter((entry) => pieceIdMap.has(entry.pieceId))
      .map((entry) => ({
        ...entry,
        id: uid(),
        pieceId: pieceIdMap.get(entry.pieceId) ?? entry.pieceId,
        edgeOverrides: entry.edgeOverrides.map((override) => ({ ...override })),
      })),
    pieceNotches: pieceNotches
      .filter((notch) => pieceIdMap.has(notch.pieceId))
      .map((notch) => ({
        ...notch,
        id: uid(),
        pieceId: pieceIdMap.get(notch.pieceId) ?? notch.pieceId,
      })),
  }
}

/**
 * Screen-space pick radius for edge selection, in CSS pixels. Converted to
 * document units by the caller's viewport scale so the target stays the same
 * physical size at every zoom level. The coarse value is sized for a fingertip.
 */
export const EDGE_PICK_RADIUS_PX = 12
export const EDGE_PICK_RADIUS_COARSE_PX = 24

export type EdgePickOptions = {
  /** Document units per CSS pixel. Pass the live viewport scale. */
  viewportScale?: number
  /** Pick radius in CSS pixels before the scale conversion. */
  pickRadiusPx?: number
}

export function findNearestPatternPieceEdge(
  point: Point,
  pieces: PatternPiece[],
  chainsByShapeId: Map<string, OutlineChain>,
  options: EdgePickOptions = {},
): { piece: PatternPiece; edgeIndex: number; t: number } | null {
  const scale = Number.isFinite(options.viewportScale) && (options.viewportScale ?? 0) > 0
    ? (options.viewportScale as number)
    : 1
  // A fixed document-unit radius means the target shrinks to nothing when zoomed
  // out and swallows the drawing when zoomed in. Divide by scale so it is a
  // constant on screen, which is where the finger actually is.
  const maxDistance = (options.pickRadiusPx ?? EDGE_PICK_RADIUS_PX) / scale
  let best:
    | {
        piece: PatternPiece
        edgeIndex: number
        t: number
        distance: number
      }
    | null = null

  for (const piece of pieces) {
    const chain = getPatternPieceChain(piece, chainsByShapeId)
    if (!chain || chain.polygon.length < 2) {
      continue
    }

    for (let index = 0; index < chain.polygon.length - 1; index += 1) {
      const start = chain.polygon[index]
      const end = chain.polygon[index + 1]
      const dx = end.x - start.x
      const dy = end.y - start.y
      const lengthSq = dx * dx + dy * dy
      if (lengthSq < 1e-6) {
        continue
      }
      const t = clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSq, 0, 1)
      const projected = {
        x: start.x + dx * t,
        y: start.y + dy * t,
      }
      const candidateDistance = Math.hypot(projected.x - point.x, projected.y - point.y)
      if (!best || candidateDistance < best.distance) {
        best = {
          piece,
          edgeIndex: index,
          t,
          distance: candidateDistance,
        }
      }
    }
  }

  if (!best || best.distance > maxDistance) {
    return null
  }

  return {
    piece: best.piece,
    edgeIndex: best.edgeIndex,
    t: best.t,
  }
}

export function buildRepresentativeBoundaryPoints(shape: Shape): Point[] {
  return sampleShapePoints(shape, shape.type === 'line' ? 1 : 48)
}

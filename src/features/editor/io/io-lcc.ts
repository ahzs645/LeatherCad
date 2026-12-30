/**
 * LCC file format importer for LeathercraftCAD v2.x files (.lcc)
 *
 * LCC is a JSON format (often with UTF-8 BOM) produced by the macOS app
 * "LeathercraftCAD". The format stores layers by numeric id, shapes with
 * named colors/dashes, stitch holes with linked chains, ellipses, text,
 * and dimension annotations.
 *
 * This importer converts LCC data into our internal DocFile representation.
 */

import { uid } from '../cad/cad-geometry'
import { parseCommunityProvenance } from '../ops/community-provenance'
import type {
  Backdrop,
  ArcShape,
  DocFile,
  FoldLine,
  Layer,
  LineShape,
  LineType,
  Point,
  PrintArea,
  Shape,
  SketchGroup,
  StitchHole,
  TextShape,
} from '../cad/cad-types'
import { createDefaultLineTypes } from '../cad/line-types'
import type { LccFile, LccLayer, LccPrintArea, LccShape, RawDimensionSegment, RawDimensionText } from './lcc/lcc-types'
import {
  hexToLccColor,
  layerRole,
  parseLccFloat,
  pt,
  resolveLccColor,
  resolveLccDash,
  styleToLccDash,
} from './lcc/lcc-color-style'
import { parseLccPathCenter, rebuildImportedDimensions } from './lcc/lcc-dimensions'
import { ellipseArcToShapes, ellipseToArcShapes } from './lcc/lcc-ellipse'
import { rebuildStitchSequences } from './lcc/lcc-stitch'
import { quadraticToCubicPoints } from './lcad/lcad-geometry'
import { assertImportGeometryBudget, assertImportLayerBudget, assertImportTextBudget, assertImportTreeBudget } from './import-budget'
import { nativeCurveEndpoints } from '../cad/native-curve-ops'
import { validateGroupHierarchy } from '../ops/shape-access'
import {
  DEFAULT_FOLD_CLEARANCE_MM,
  DEFAULT_FOLD_DIRECTION,
  DEFAULT_FOLD_NEUTRAL_AXIS_RATIO,
  DEFAULT_FOLD_RADIUS_MM,
  DEFAULT_FOLD_STIFFNESS,
  DEFAULT_FOLD_THICKNESS_MM,
} from '../ops/fold-line-ops'

function parseLccPathPoints(path: string): Array<{ command: 'M' | 'L' | 'C'; points: Point[] }> {
  const tokens = path.match(/[a-zA-Z]|[-+]?(?:\d*\.?\d+(?:[eE][-+]?\d+)?)/g) ?? []
  if (!tokens.some(token => !/^[a-z]$/i.test(token))) return []
  const commands: Array<{ command: 'M' | 'L' | 'C'; points: Point[] }> = []
  let index = 0, command = '', moved = false
  let cursor: Point = { x: 0, y: 0 }, origin: Point = cursor
  while (index < tokens.length) {
    if (/^[a-z]$/i.test(tokens[index])) command = tokens[index++]
    const kind = command.toUpperCase(), relative = command !== kind
    if (kind === 'Z') {
      if (!moved) throw new Error('Invalid legacy path: close before move')
      commands.push({ command: 'L', points: [origin] }); assertImportGeometryBudget(commands.length); cursor = origin; command = ''; continue
    }
    if (!['M', 'L', 'C'].includes(kind)) throw new Error(`Unsupported legacy path command: ${command || '(missing)'}`)
    if (!moved && kind !== 'M') throw new Error('Invalid legacy path: expected initial move')
    const count = kind === 'C' ? 3 : 1, points: Point[] = []
    for (let point = 0; point < count; point++) {
      const x = tokens[index++], y = tokens[index++]
      if (x === undefined || y === undefined || /^[a-z]$/i.test(x) || /^[a-z]$/i.test(y) || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) throw new Error('Invalid legacy path coordinates')
      points.push({ x: Number(x) + (relative ? cursor.x : 0), y: Number(y) + (relative ? cursor.y : 0) })
    }
    commands.push({ command: kind as 'M' | 'L' | 'C', points })
    cursor = points[points.length - 1]
    if (kind === 'M') { origin = cursor; moved = true; command = relative ? 'l' : 'L' }
    assertImportGeometryBudget(commands.length)
  }
  return commands
}

function pathToEditableShapes(
  path: string | undefined,
  layerId: string,
  lineTypeId: string,
): Shape[] {
  if (!path) {
    return []
  }
  const commands = parseLccPathPoints(path)
  const shapes: Shape[] = []
  let cursor: Point | null = null
  for (const command of commands) {
    if (command.command === 'M') {
      cursor = command.points[0]
      continue
    }
    if (!cursor) {
      cursor = command.points[command.points.length - 1]
      continue
    }
    if (command.command === 'L') {
      const end = command.points[0]
      if (Math.hypot(end.x - cursor.x, end.y - cursor.y) > 1e-6) {
        shapes.push({ id: uid(), type: 'line', layerId, lineTypeId, start: cursor, end })
      }
      cursor = end
      continue
    }
    const [control1, control2, end] = command.points
    shapes.push({ id: uid(), type: 'cubic', layerId, lineTypeId, start: cursor, control1, control2, end })
    cursor = end
  }
  return shapes
}

function inferRenderShape(lccShape: LccShape): StitchHole['renderShape'] {
  const marker = (lccShape.pr?.bt || lccShape.st || '').toUpperCase()
  if (marker === 'R') return 'round'
  if (marker === 'D') return 'diamond'
  if (marker === 'F') return 'french'
  if (marker === 'L') return 'flat'
  return lccShape.st === '' ? 'round' : 'slit'
}

function stitchTypeFromRenderShape(renderShape: StitchHole['renderShape']): StitchHole['holeType'] {
  return renderShape === 'round' ? 'round' : 'slit'
}

function stitchCodeFromRenderShape(renderShape: StitchHole['renderShape'], holeType: StitchHole['holeType']) {
  if (renderShape === 'round' || holeType === 'round') return 'R'
  if (renderShape === 'diamond') return 'D'
  if (renderShape === 'french') return 'F'
  if (renderShape === 'flat') return 'L'
  return 'S'
}

// ---------------------------------------------------------------------------
// LCC raw types
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Main import
// ---------------------------------------------------------------------------

export type LccImportResult = {
  doc: DocFile
  warnings: string[]
  summary: {
    shapeCount: number
    stitchHoleCount: number
    foldCount: number
    layerCount: number
    skippedDimensionShapes: number
    ellipseCount: number
    textCount: number
  }
}

export function importLccDocument(raw: string): LccImportResult {
  assertImportTextBudget(raw)
  // Strip UTF-8 BOM if present
  const cleaned = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  const data = JSON.parse(cleaned) as LccFile
  assertImportTreeBudget(data)
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid LCC document: expected a JSON object')
  }
  // Newer LCC files put compatibility artwork outside a signed compressed
  // payload. Parsing that outer artwork as a normal drawing loses geometry.
  // The synchronous adapter cannot verify/inflate it; route through the async reader.
  if ('sealed' in data || data.meta?.file_type === 'LeathercraftCAD_Sealed') {
    throw new Error('Sealed LCC files require the asynchronous verified reader. Open this file through the drawing importer, which supports sealed v1. The current document was not changed.')
  }
  const warnings: string[] = []
  const native42 = /^4\.2(?:\.|$)/.test(data.meta?.version ?? '')

  // Validate meta
  if (data.meta?.file_type !== 'LeathercraftCAD') {
    warnings.push(`Unexpected file_type: ${data.meta?.file_type ?? 'missing'}`)
  }

  // Build layers
  const lccLayers = Array.isArray(data.layers) ? data.layers : []
  assertImportLayerBudget(lccLayers.length)
  const layerIdMap = new Map<string, string>() // LCC numeric layer id → our uuid
  const layers: Layer[] = []

  for (const lccLayer of lccLayers) {
    const layerUid = uid()
    layerIdMap.set(String(lccLayer.id), layerUid)
    layers.push({
      id: layerUid,
      name: lccLayer.nam ?? `Layer ${lccLayer.id}`,
      visible: lccLayer.chk !== '0',
      locked: false,
      stackLevel: lccLayer.id,
    })
  }

  // Ensure at least one layer
  if (layers.length === 0) {
    const fallbackId = uid()
    layerIdMap.set('0', fallbackId)
    layers.push({ id: fallbackId, name: 'Layer 1', visible: true, locked: false, stackLevel: 0 })
  }

  const activeLayerId = layers[0].id

  // Build line types – create one per unique (layer, color, dash) combination found
  const lineTypes = createDefaultLineTypes()
  const lineTypeMap = new Map<string, string>() // "layer:color:dash" → lineType.id
  const lccShapes = Array.isArray(data.shapes) ? data.shapes : []
  if ((data.meta?.licenses !== undefined && (!Array.isArray(data.meta.licenses) || data.meta.licenses.length > 0)) || lccShapes.some(shape => shape.orig != null)) throw new Error('LCC licensed-part provenance cannot yet be preserved by this reader; keep this file in the original application')
  const roleFor = (shape: LccShape) => native42 ? shape.type === 'S_HOLE' ? 'stitch' : shape.type === 'DIMENSION' || shape.dim === '-1' ? 'mark' : 'cut' : layerRole(parseInt(String(shape.layer), 10))
  const styleKey = (shape: LccShape) => `${shape.layer}:${shape.color}:${shape.dash}${native42 ? `:${shape.thk}:${roleFor(shape)}` : ''}`

  // Pre-scan to build line type mapping
  for (const shape of lccShapes) {
    const key = styleKey(shape)
    if (lineTypeMap.has(key)) continue

    const role = roleFor(shape)
    const style = resolveLccDash(shape.dash)
    const color = resolveLccColor(shape.color)

    // Try to find an existing line type that matches
    const existing = lineTypes.find(
      (lt) => lt.role === role && lt.style === style && lt.color === color && (!native42 || lt.strokeWidthMm === parseLccFloat(shape.thk)),
    )
    if (existing) {
      lineTypeMap.set(key, existing.id)
      continue
    }

    // Create a new line type
    const newLt: LineType = {
      id: uid(),
      name: `${shape.color} ${shape.dash} (Layer ${shape.layer})`,
      role,
      style,
      color,
      visible: true,
      ...(native42 ? { strokeWidthMm: parseLccFloat(shape.thk) } : {}),
    }
    lineTypes.push(newLt)
    lineTypeMap.set(key, newLt.id)
  }

  const activeLineTypeId = lineTypes[0]?.id ?? 'type-cut'

  // Build editable shapes and stitch holes; source dimension primitives are
  // collected separately and reconstructed as logical dimension overlays.
  const shapes: Shape[] = []
  const sketchGroups: SketchGroup[] = []
  const groupMap = new Map<string, SketchGroup>()
  const groupLayerMap = new Map<string, string>()
  for (const shape of lccShapes) if (!groupLayerMap.has(String(shape.gid))) groupLayerMap.set(String(shape.gid), String(shape.layer))
  for (const source of Array.isArray(data.groups) ? data.groups : []) {
    if (!source || !Number.isInteger(source.id) || source.id < 0 || !Number.isInteger(source.parent) || source.parent < -1 || groupMap.has(String(source.id))) throw new Error('Invalid or duplicate legacy LCC group')
    const layerId = layerIdMap.get(groupLayerMap.get(String(source.id)) ?? '') ?? activeLayerId
    const group: SketchGroup = { id: uid(), name: `Group ${source.id}`, layerId, visible: true, locked: false }
    groupMap.set(String(source.id), group); sketchGroups.push(group)
  }
  for (const source of data.groups ?? []) {
    if (source.parent >= 0) {
      const parent = groupMap.get(String(source.parent))
      if (!parent) throw new Error('Missing parent legacy LCC group')
      groupMap.get(String(source.id))!.parentId = parent.id
    }
  }
  validateGroupHierarchy(sketchGroups)
  const foldLines: FoldLine[] = []
  const stitchHoles: StitchHole[] = []
  const rawDimensionSegments: RawDimensionSegment[] = []
  const rawDimensionTexts: RawDimensionText[] = []
  const nativeDimensions: NonNullable<DocFile['dimensionLines']> = []
  let skippedDimensionShapes = 0
  let ellipseCount = 0
  let textCount = 0

  // Map from LCC shape id → stitch hole info for chain building
  const stitchHoleIdMap = new Map<string, string>() // LCC shape id → our stitch hole id
  const stitchNextMap = new Map<string, string>() // LCC shape id → LCC next shape id

  for (const lccShape of lccShapes) {
    const beforeCount = shapes.length
    assertImportGeometryBudget(shapes.length + stitchHoles.length + rawDimensionSegments.length + rawDimensionTexts.length + nativeDimensions.length)
    const lccLayerId = String(lccShape.layer ?? '0')
    const layerId = layerIdMap.get(lccLayerId) ?? activeLayerId
    const ltKey = styleKey(lccShape)
    const lineTypeId = lineTypeMap.get(ltKey) ?? activeLineTypeId

    switch (lccShape.type) {
      case 'DIMENSION': {
        if (lccShape.dk !== 'linear') throw new Error(`Unsupported LCC v4.2 dimension kind: ${lccShape.dk ?? '(missing)'}`)
        if (!lccShape.dp1 || !lccShape.dp2) throw new Error('Invalid LCC v4.2 dimension points')
        const start = pt(lccShape.dp1), end = pt(lccShape.dp2)
        if (Math.hypot(end.x - start.x, end.y - start.y) <= 1e-9) throw new Error('Invalid LCC v4.2 zero-length dimension')
        let angle = Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI
        while (angle > 90) angle -= 180
        while (angle <= -90) angle += 180
        nativeDimensions.push({ id: uid(), layerId, lineTypeId, start, end, offsetMm: parseLccFloat(lccShape.doff), text: lccShape.dlbl || lccShape.tx || undefined, fontSizeMm: parseLccFloat(lccShape.fs) || undefined, precision: Math.max(0, Math.min(6, Math.round(parseLccFloat(lccShape.dprec)))), arrowOnly: lccShape.dao === '-1', singleLine: lccShape.dsl === '-1', textInside: lccShape.dti === '-1', textReverse: lccShape.dtr === '-1', labelRotationDeg: angle })
        warnings.push('LCC v4.2 dimensions are imported as detached annotations; source associations and unit overrides are retained as label text, not live links')
        break
      }
      case 'LINE': {
        const isDimension = lccShape.dim === '-1'
        if (isDimension) {
          skippedDimensionShapes++
          rawDimensionSegments.push({
            sourceId: lccShape.id,
            sourceGroupId: lccShape.gid,
            start: pt(lccShape.sp),
            end: pt(lccShape.ep),
            hasArrowStart: lccShape.arst === '-1',
            hasArrowEnd: lccShape.ared === '-1',
            layerId,
            lineTypeId,
          })
          break
        }

        const hasArrowStart = lccShape.arst === '-1'
        const hasArrowEnd = lccShape.ared === '-1'
        const start = pt(lccShape.sp)
        const end = pt(lccShape.ep)

        // Check for bezier control points – when bz1/bz2 are non-zero,
        // the LCC LINE is an exact cubic bezier with two native controls.
        const bz1 = lccShape.bz1
        const bz2 = lccShape.bz2
        const hasBezier =
          (bz1[0] !== 0 || bz1[1] !== 0) || (bz2[0] !== 0 || bz2[1] !== 0)

        if (!native42 && !hasBezier && layerRole(parseInt(lccLayerId, 10)) === 'fold') {
          foldLines.push({
            id: uid(),
            name: lccShape.nm?.trim() || `Crease ${foldLines.length + 1}`,
            start,
            end,
            angleDeg: 90,
            maxAngleDeg: 180,
            direction: DEFAULT_FOLD_DIRECTION,
            radiusMm: DEFAULT_FOLD_RADIUS_MM,
            thicknessMm: parseLccFloat(lccShape.thk) || DEFAULT_FOLD_THICKNESS_MM,
            neutralAxisRatio: DEFAULT_FOLD_NEUTRAL_AXIS_RATIO,
            stiffness: DEFAULT_FOLD_STIFFNESS,
            clearanceMm: DEFAULT_FOLD_CLEARANCE_MM,
          })
        }

        if (hasBezier) {
          shapes.push({ id: uid(), type: 'cubic', layerId, lineTypeId, start, control1: pt(bz1), control2: pt(bz2), end, arrowStart: hasArrowStart || undefined, arrowEnd: hasArrowEnd || undefined })
        } else {
          const line: LineShape = {
            id: uid(),
            type: 'line',
            layerId,
            lineTypeId,
            arrowStart: hasArrowStart || undefined,
            arrowEnd: hasArrowEnd || undefined,
            start,
            end,
          }
          shapes.push(line)
        }
        break
      }

      case 'ARC': {
        const center = pt(lccShape.ct)
        const w = parseLccFloat(lccShape.w)
        const h = parseLccFloat(lccShape.h)
        const startAngle = parseLccFloat(lccShape.sta)
        const sweepAngle = parseLccFloat(lccShape.swa)
        const arcs = w > 0 && h > 0 && sweepAngle !== 0
          ? ellipseArcToShapes(center, w * 2, h * 2, startAngle, sweepAngle, layerId, lineTypeId)
          : []
        if (arcs.length > 0) {
          shapes.push(...arcs)
        } else {
          const parsedPathShapes = pathToEditableShapes(lccShape.path, layerId, lineTypeId)
          if (parsedPathShapes.length > 0) {
            shapes.push(...parsedPathShapes)
          } else {
            const arc: ArcShape = {
              id: uid(),
              type: 'arc',
              layerId,
              lineTypeId,
              start: pt(lccShape.sp),
              mid: center,
              end: pt(lccShape.ep),
            }
            shapes.push(arc)
          }
        }
        break
      }

      case 'BEZIER': {
        const start = pt(lccShape.sp)
        const end = pt(lccShape.ep)
        const bz1 = lccShape.bz1
        const bz2 = lccShape.bz2
        const hasControls =
          (bz1[0] !== 0 || bz1[1] !== 0) || (bz2[0] !== 0 || bz2[1] !== 0)
        const parsedPathShapes = !hasControls ? pathToEditableShapes(lccShape.path, layerId, lineTypeId) : []
        if (parsedPathShapes.length > 0) {
          shapes.push(...parsedPathShapes)
        } else {
          if (hasControls) {
            shapes.push({ id: uid(), type: 'cubic', layerId, lineTypeId, start, control1: pt(bz1), control2: pt(bz2), end })
          } else {
            shapes.push({ id: uid(), type: 'bezier', layerId, lineTypeId, start, control: pt(lccShape.ct), end })
          }
        }
        break
      }

      case 'ELLIPSE': {
        ellipseCount++
        const w = parseLccFloat(lccShape.w)
        const h = parseLccFloat(lccShape.h)
        const center = pt(lccShape.ct)
        const startAngle = parseLccFloat(lccShape.sta)
        const sweepAngle = parseLccFloat(lccShape.swa)

        if (w <= 0 || h <= 0) {
          warnings.push(`Ellipse ${lccShape.id} has zero size, skipped`)
          break
        }

        if (sweepAngle !== 0) {
          // Partial arc/ellipse – create a single three-point arc
            const arcs = ellipseArcToShapes(center, w, h, startAngle, sweepAngle, layerId, lineTypeId, parseLccFloat(lccShape.rt))
          shapes.push(...arcs)
        } else {
          // Full ellipse – 4 quadrant arcs
          const arcs = ellipseToArcShapes(center, w, h, layerId, lineTypeId, parseLccFloat(lccShape.rt))
          shapes.push(...arcs)
        }
        break
      }

      case 'S_HOLE': {
        // Create a small circle shape to represent the hole visually
        const center = pt(lccShape.sp)
        const holeDiam = parseLccFloat(lccShape.w)
        const radius = holeDiam / 2

        // Create a line shape that the stitch hole references
        const markerLine: LineShape = {
          id: uid(),
          type: 'line',
          layerId,
          lineTypeId,
          stitchHoleMarker: true,
          start: { x: center.x - radius, y: center.y },
          end: { x: center.x + radius, y: center.y },
        }
        shapes.push(markerLine)

        const holeId = uid()
        const angleDeg = parseLccFloat(lccShape.rt)
        const renderShape = inferRenderShape(lccShape)
        const holeHeight = parseLccFloat(lccShape.h)

        stitchHoles.push({
          id: holeId,
          shapeId: markerLine.id,
          point: center,
          angleDeg,
          holeType: stitchTypeFromRenderShape(renderShape),
          sequence: 0, // will be recomputed from chain
          diameterMm: holeDiam > 0 ? holeDiam : undefined,
          widthMm: holeDiam >= 0 ? holeDiam : undefined,
          heightMm: holeHeight > 0 ? holeHeight : undefined,
          inverted: lccShape.inv === '-1' || lccShape.inv === '1',
          renderShape,
          sourceStitchIn: Array.isArray(lccShape.StcIn) ? pt(lccShape.StcIn) : undefined,
          sourceStitchOut: Array.isArray(lccShape.StcOut) ? pt(lccShape.StcOut) : undefined,
        })

        stitchHoleIdMap.set(lccShape.id, holeId)
        if (lccShape.NextStId && lccShape.NextStId !== '-1') {
          stitchNextMap.set(lccShape.id, lccShape.NextStId)
        }
        break
      }

      case 'DOT': {
        const center = pt(lccShape.ct ?? lccShape.sp)
        const w = parseLccFloat(lccShape.w)
        const h = parseLccFloat(lccShape.h)
        shapes.push(...ellipseToArcShapes(center, Math.max(0.1, w), Math.max(0.1, h), layerId, lineTypeId))
        break
      }

      case 'OTHER': {
        const parsedPathShapes = pathToEditableShapes(lccShape.path, layerId, lineTypeId)
        if (parsedPathShapes.length > 0) {
          shapes.push(...parsedPathShapes)
        } else {
          warnings.push(`OTHER shape "${lccShape.id}" has no parseable path, skipped`)
        }
        break
      }

      case 'TEXT': {
        textCount++
        const text = lccShape.tx
        if (!text || text.trim().length === 0) {
          skippedDimensionShapes++
          break
        }

        // Dimension label text (e.g. "28mm") is reconstructed as part of the
        // logical dimension overlay instead of being imported as editable text.
        if (lccShape.dim === '-1') {
          const visualCenter = parseLccPathCenter(lccShape.path)
          const anchor = visualCenter ?? pt(lccShape.sp)
          skippedDimensionShapes++
          rawDimensionTexts.push({
            sourceId: lccShape.id,
            sourceGroupId: lccShape.gid,
            text,
            anchor,
            center: anchor,
            layerId,
            fontSizeMm: parseLccFloat(lccShape.fs) || undefined,
            rotationDeg: parseLccFloat(lccShape.rt) || undefined,
            placement: visualCenter ? 'center' : 'baseline',
          })
          break
        }

        // LCC stores text rotation in the `rt` field (degrees, clockwise in
        // the source's Y-down coordinate system). Its `ep` field is not a
        // second baseline endpoint — it's a text-metrics offset that, if
        // used naively, produces a mirrored / upside-down baseline. Build
        // the baseline from `sp` + `rt` instead, with an approximate length
        // derived from font size and character count, so each label reads
        // the way it was authored.
        const lccFontSizeMm = parseLccFloat(lccShape.fs) || 10
        const isDimLabel = lccShape.dim === '-1'
        // Dim labels: source files author these at a size that ends up a
        // touch heavy next to thin extension lines. Shrink slightly and
        // nudge the anchor off the arrow line so the label reads as "above"
        // the dimension rather than sitting on it.
        const fontSizeMm = isDimLabel ? lccFontSizeMm * 0.75 : lccFontSizeMm
        const rotationDeg = parseLccFloat(lccShape.rt) || 0
        const baselineLenMm = Math.max(fontSizeMm * text.length * 0.6, fontSizeMm)
        // LCC Y-down + clockwise rotation maps to our coord system as-is:
        // rt=0 → baseline points +x (right), rt=90 → +y (down),
        // rt=180 → -x (left), rt=270 → -y (up).
        const angleRad = (rotationDeg * Math.PI) / 180
        const cos = Math.cos(angleRad)
        const sin = Math.sin(angleRad)
        // Perpendicular to the baseline, pointing "above" the text in
        // reading orientation (screen-up for horizontal text).
        const liftMm = isDimLabel ? fontSizeMm * 0.6 : 0
        const spPoint = pt(lccShape.sp)
        const anchor = {
          x: spPoint.x + sin * liftMm,
          y: spPoint.y - cos * liftMm,
        }
        const textShape: TextShape = {
          id: uid(),
          type: 'text',
          layerId,
          lineTypeId,
          start: anchor,
          end: {
            x: anchor.x + cos * baselineLenMm,
            y: anchor.y + sin * baselineLenMm,
          },
          text,
          fontFamily: lccShape.ff || 'sans-serif',
          fontSizeMm,
          transform: 'none',
          radiusMm: 0,
          sweepDeg: 0,
        }
        shapes.push(textShape)
        break
      }

      default: {
        warnings.push(`Unknown shape type "${lccShape.type}" (id: ${lccShape.id}), skipped`)
        break
      }
    }
    const group = groupMap.get(String(lccShape.gid))
    if (group) for (const shape of shapes.slice(beforeCount)) {
      if (shape.layerId === group.layerId) shape.groupId = group.id
      else warnings.push('Legacy group members on different layers are imported without that group')
    }
    if (native42) for (const shape of shapes.slice(beforeCount)) {
      if (lccShape.opc !== undefined) shape.opacity = Number(lccShape.opc)
      const width = parseLccFloat(lccShape.thk)
      if (width < 0.1) shape.strokeWidthOverride = width
    }
  }

  // Rebuild stitch hole sequences from the linked list chains
  assertImportGeometryBudget(shapes.length + stitchHoles.length + rawDimensionSegments.length + rawDimensionTexts.length + nativeDimensions.length)
  rebuildStitchSequences(stitchHoles, stitchHoleIdMap, stitchNextMap)
  const dimensionLines = [...nativeDimensions, ...rebuildImportedDimensions(rawDimensionSegments, rawDimensionTexts)]

  // Convert LCC print areas
  const printAreas: PrintArea[] = []
  const lccPrintAreas = Array.isArray(data.printareas) ? data.printareas : []
  for (const lccPa of lccPrintAreas) {
    if (!lccPa || typeof lccPa !== 'object') continue
    const pa = lccPa
    const offset = Array.isArray(pa.offset) ? pa.offset : [0, 0]
    // LCC scalepos: 0 = 100%, higher values are different scales
    const scalePercent = pa.scalepos === 0 ? 100 : pa.scalepos === 1 ? 50 : 100
    printAreas.push({
      id: uid(),
      offsetX: offset[0] ?? 0,
      offsetY: offset[1] ?? 0,
      widthMm: 210, // A4 default – LCC doesn't store paper size in print area
      heightMm: 297,
      scalePercent,
    })
  }

  // Convert LCC backdrops. The source-app `.lcc` format stores either:
  //   - a local file path in `src` (can't be resolved from the browser), or
  //   - an inline base64 data URL (recognizable by the `data:` prefix).
  // Embedded bitmaps round-trip; path-only references become placeholders the
  // user can redirect by re-importing the file.
  const lccBackdrops = Array.isArray(data.backdrops) ? data.backdrops : []
  const nextBackdrops: Backdrop[] = []
  let backdropPathOnlyCount = 0
  for (const entry of lccBackdrops) {
    const embedded = entry.image
    if (embedded && (!/^image\/(?:png|jpeg|webp)$/i.test(embedded.mime ?? '') || typeof embedded.base64 !== 'string')) throw new Error('Unsupported legacy embedded tracing image')
    const src = embedded ? `data:${embedded.mime};base64,${embedded.base64!.replace(/\s/g, '')}` : typeof entry.src === 'string' ? entry.src : typeof entry.fullpath === 'string' ? entry.fullpath : ''
    const widthValue = typeof entry.w === 'string' ? Number(entry.w) : entry.w
    const heightValue = typeof entry.h === 'string' ? Number(entry.h) : entry.h
    const width = typeof widthValue === 'number' && widthValue > 0 ? widthValue : 100
    const height = typeof heightValue === 'number' && heightValue > 0 ? heightValue : 100
    const x = entry.topleft ? Number(entry.topleft[0]) : typeof entry.x === 'number' ? entry.x : 0
    const y = entry.topleft ? Number(entry.topleft[1]) : typeof entry.y === 'number' ? entry.y : 0
    const opcRaw = entry.alpha !== undefined || entry.opc !== undefined ? Number(entry.alpha ?? entry.opc) : 1
    const opacity = Number.isFinite(opcRaw) ? Math.min(1, Math.max(0, opcRaw)) : 1
    const locked = typeof entry.lock === 'string' ? entry.lock === 'true' || entry.lock === '1' : false
    if (src.startsWith('data:')) {
      nextBackdrops.push({
        id: uid(),
        name: typeof entry.fullpath === 'string' ? entry.fullpath.split(/[\\/]/).at(-1) || 'Backdrop' : 'Backdrop',
        bitmapDataUrl: src,
        bitmapWidth: Number.isFinite(Number(embedded?.pxw)) && Number(embedded?.pxw) > 0 ? Number(embedded?.pxw) : Math.round(width),
        bitmapHeight: Number.isFinite(Number(embedded?.pxh)) && Number(embedded?.pxh) > 0 ? Number(embedded?.pxh) : Math.round(height),
        leftTop: { x, y },
        width,
        height,
        angleDeg: Number(entry.angle) || 0,
        rotationCenter: entry.rotc ? pt(entry.rotc) : undefined,
        dpi: Number(entry.dpi) > 0 ? Number(entry.dpi) : 300,
        visible: entry.visible !== false,
        locked,
        opacity,
      })
    } else if (src.length > 0) {
      backdropPathOnlyCount += 1
    }
  }
  assertImportTreeBudget(nextBackdrops)
  if (backdropPathOnlyCount > 0) {
    warnings.push(
      `${backdropPathOnlyCount} backdrop image(s) referenced by local path and cannot be loaded — re-import them to embed`,
    )
  }
  if (data.meta?.unit_for_view === 'inch') warnings.push('Source inch display units became mm display; LCC geometry remains in millimetres')
  if (native42 && layers.length > 1) warnings.push('LCC v4.2 layer positions are not treated as cut/fold/stitch roles; review line roles before manufacturing')
  if (typeof data.meta?.memo === 'string' && data.meta.memo.length > 8000) warnings.push('The source memo exceeds the 8,000-character editor limit and was truncated; retain the original LCC')

  const doc: DocFile = {
    version: 1,
    units: 'mm',
    layers,
    activeLayerId,
    lineTypes,
    activeLineTypeId,
    objects: shapes,
    sketchGroups: sketchGroups.length ? sketchGroups : undefined,
    projectMemo: typeof data.meta?.memo === 'string' ? data.meta.memo.slice(0, 8000) : undefined,
    foldLines,
    stitchHoles,
    backdrops: nextBackdrops.length > 0 ? nextBackdrops : undefined,
    dimensionLines: dimensionLines.length > 0 ? dimensionLines : undefined,
    printAreas: printAreas.length > 0 ? printAreas : undefined,
    showDimensions: dimensionLines.length > 0,
  }

  return {
    doc,
    warnings: [...new Set(warnings)],
    summary: {
      shapeCount: shapes.length,
      stitchHoleCount: stitchHoles.length,
      foldCount: foldLines.length,
      layerCount: layers.length,
      skippedDimensionShapes,
      ellipseCount,
      textCount,
    },
  }
}

// ---------------------------------------------------------------------------
// LCC Export
// ---------------------------------------------------------------------------

export function getLccExportWarnings(doc: DocFile): string[] {
  const warnings: string[] = []
  if (doc.lineTypes.some(type => type.strokeWidthMm !== undefined) || doc.objects.some(shape => shape.strokeWidthOverride !== undefined)) warnings.push('Legacy LCC does not preserve palette/shape stroke widths')
  if (doc.objects.some(shape => shape.locked || (shape.opacity !== undefined && shape.opacity !== 1)) || doc.sketchGroups?.length) warnings.push('Legacy LCC does not retain shape locks/opacity or sketch groups')
  if (doc.constraints?.length || doc.patternPieces?.length || doc.assemblyConnections?.length || doc.seamConnections?.length || doc.seamAllowances?.length || doc.hardwareMarkers?.length || doc.faceJoins?.length || doc.manufacturing) warnings.push('Project constraints, assembly, hardware and manufacturing settings are not preserved by LCC; use Document JSON for a complete backup')
  return warnings
}

let exportIdCounter = 1000

function nextExportId(): string {
  return String(exportIdCounter++)
}

function emptyLccShape(): Omit<LccShape, 'id' | 'type' | 'sp' | 'ep' | 'ct' | 'color' | 'dash' | 'layer'> {
  return {
    w: '0.0',
    h: '0.0',
    opc: '0.5',
    path: '',
    rt: '0.0',
    st: '',
    inv: '0',
    bz1: [0, 0],
    bz2: [0, 0],
    thk: '1.5',
    la: '0.0',
    lb: '0.0',
    iv: '-1',
    ih: '0',
    sta: '0.0',
    swa: '0.0',
    tx: '',
    fs: '10.0',
    ff: 'sans-serif',
    txst: '1.0',
    txrd: '0.0',
    guid: `{${uid()}}`,
    nm: '',
    gid: '0',
    dim: '0',
    arst: '0',
    ared: '0',
    plidx: '0',
  }
}

export function exportLccDocument(doc: DocFile): string {
  if (parseCommunityProvenance(doc.communityProvenance).length > 0) {
    throw new Error('LCC export cannot preserve community source attribution. Save an .lcad or Document JSON file instead.')
  }
  exportIdCounter = 1000

  const lineTypesById = Object.fromEntries(doc.lineTypes.map((lt) => [lt.id, lt]))
  const shapesById = new Map(doc.objects.map((shape) => [shape.id, shape]))

  // Build layer mapping: our layerId → LCC layer index
  const layerIndexMap = new Map<string, number>()
  const lccLayers: LccLayer[] = doc.layers.map((layer, index) => {
    layerIndexMap.set(layer.id, index)
    return {
      id: index,
      chk: layer.visible ? '-1' : '0',
      nam: layer.name,
      indp: '0',
    }
  })

  const lccShapes: LccShape[] = []

  for (const shape of doc.objects) {
    if (shape.type === 'line' && shape.stitchHoleMarker) {
      continue
    }

    const lineType = lineTypesById[shape.lineTypeId]
    const color = lineType ? hexToLccColor(lineType.color) : 'White'
    const dash = lineType ? styleToLccDash(lineType.style) : 'Solid'
    const lccLayerIdx = layerIndexMap.get(shape.layerId) ?? 0
    const layer = String(lccLayerIdx)
    const arrowStart = ('arrowStart' in shape && shape.arrowStart) ? '-1' : '0'
    const arrowEnd = ('arrowEnd' in shape && shape.arrowEnd) ? '-1' : '0'

    if (shape.type === 'line') {
      lccShapes.push({
        ...emptyLccShape(),
        id: nextExportId(),
        type: 'LINE',
        sp: [shape.start.x, shape.start.y],
        ep: [shape.end.x, shape.end.y],
        ct: [(shape.start.x + shape.end.x) / 2, (shape.start.y + shape.end.y) / 2],
        color,
        dash,
        arst: arrowStart,
        ared: arrowEnd,
        layer,
      })
    } else if (shape.type === 'arc') {
      const cx = shape.mid.x
      const cy = shape.mid.y
      const radius = Math.max(
        Math.hypot(shape.start.x - cx, shape.start.y - cy),
        Math.hypot(shape.end.x - cx, shape.end.y - cy),
      )
      lccShapes.push({
        ...emptyLccShape(),
        id: nextExportId(),
        type: 'ARC',
        sp: [shape.start.x, shape.start.y],
        ep: [shape.end.x, shape.end.y],
        ct: [cx, cy],
        w: String(radius),
        h: String(radius),
        color,
        dash,
        arst: arrowStart,
        ared: arrowEnd,
        layer,
      })
    } else if (shape.type === 'bezier') {
      const [, control1, control2] = quadraticToCubicPoints(shape.start, shape.control, shape.end)
      lccShapes.push({
        ...emptyLccShape(),
        id: nextExportId(),
        type: 'BEZIER',
        sp: [shape.start.x, shape.start.y],
        ep: [shape.end.x, shape.end.y],
        ct: [shape.control.x, shape.control.y],
        bz1: [control1.x, control1.y],
        bz2: [control2.x, control2.y],
        color,
        dash,
        arst: arrowStart,
        ared: arrowEnd,
        layer,
      })
    } else if (shape.type === 'cubic') {
      lccShapes.push({ ...emptyLccShape(), id: nextExportId(), type: 'BEZIER', sp: [shape.start.x, shape.start.y], ep: [shape.end.x, shape.end.y], ct: [shape.control1.x, shape.control1.y], bz1: [shape.control1.x, shape.control1.y], bz2: [shape.control2.x, shape.control2.y], color, dash, arst: arrowStart, ared: arrowEnd, layer })
    } else if (shape.type === 'ellipse') {
      const { start, end } = nativeCurveEndpoints(shape)
      lccShapes.push({ ...emptyLccShape(), id: nextExportId(), type: 'ELLIPSE', sp: [start.x, start.y], ep: [end.x, end.y], ct: [shape.center.x, shape.center.y], w: String(shape.radiusX * 2), h: String(shape.radiusY * 2), rt: String(shape.rotationDeg), sta: String(shape.startAngleDeg), swa: Math.abs(shape.sweepDeg) >= 360 - 1e-8 ? '0' : String(shape.sweepDeg), color, dash, layer })
    } else if (shape.type === 'text') {
      lccShapes.push({
        ...emptyLccShape(),
        id: nextExportId(),
        type: 'TEXT',
        sp: [shape.start.x, shape.start.y],
        ep: [shape.end.x, shape.end.y],
        ct: [(shape.start.x + shape.end.x) / 2, (shape.start.y + shape.end.y) / 2],
        tx: shape.text,
        ff: shape.fontFamily,
        fs: String(shape.fontSizeMm),
        color,
        dash,
        layer,
      })
    }
  }

  // Export stitch holes
  if (doc.stitchHoles) {
    const groups = new Map<string, StitchHole[]>()
    for (const hole of doc.stitchHoles) {
      const groupKey = hole.chainId ? `chain:${hole.chainId}` : `shape:${hole.shapeId}`
      const group = groups.get(groupKey) ?? []
      group.push(hole)
      groups.set(groupKey, group)
    }
    for (const group of groups.values()) {
      const sortedHoles = group.slice().sort((a, b) => a.sequence - b.sequence || a.id.localeCompare(b.id))
      const idsByHoleId = new Map(sortedHoles.map((hole) => [hole.id, nextExportId()]))
      for (let i = 0; i < sortedHoles.length; i++) {
        const hole = sortedHoles[i]
        const hostShape = shapesById.get(hole.shapeId)
        const lineType = lineTypesById[hostShape?.lineTypeId ?? doc.activeLineTypeId]
        const color = lineType ? hexToLccColor(lineType.color) : 'White'
        const stitchId = idsByHoleId.get(hole.id) ?? nextExportId()
        const prevId = i > 0 ? idsByHoleId.get(sortedHoles[i - 1].id) ?? '-1' : '-1'
        const nextId = i < sortedHoles.length - 1 ? idsByHoleId.get(sortedHoles[i + 1].id) ?? '-1' : '-1'
        const lccLayerIdx = hostShape ? layerIndexMap.get(hostShape.layerId) ?? 3 : 3
        const widthMm = Math.max(0, hole.widthMm ?? hole.diameterMm ?? 1.2)
        const heightMm = Math.max(0, hole.heightMm ?? hole.diameterMm ?? widthMm)
        const angleRad = (hole.angleDeg * Math.PI) / 180
        const halfThreadSpan = Math.max(0.2, (widthMm > 0 ? widthMm : Math.max(0.6, heightMm)) * 0.75)
        const fallbackStitchIn: [number, number] = [
          hole.point.x - Math.cos(angleRad) * halfThreadSpan,
          hole.point.y - Math.sin(angleRad) * halfThreadSpan,
        ]
        const fallbackStitchOut: [number, number] = [
          hole.point.x + Math.cos(angleRad) * halfThreadSpan,
          hole.point.y + Math.sin(angleRad) * halfThreadSpan,
        ]

        lccShapes.push({
          ...emptyLccShape(),
          id: stitchId,
          type: 'S_HOLE',
          sp: [hole.point.x, hole.point.y],
          ep: [0, 0],
          ct: [hole.point.x, hole.point.y],
          w: String(widthMm),
          h: String(heightMm),
          color,
          dash: 'Solid',
          rt: String(hole.angleDeg),
          st: stitchCodeFromRenderShape(hole.renderShape, hole.holeType),
          inv: hole.inverted ? '-1' : '0',
          thk: '1.0',
          PrevStId: prevId,
          NextStId: nextId,
          StcIn: hole.sourceStitchIn ? [hole.sourceStitchIn.x, hole.sourceStitchIn.y] : fallbackStitchIn,
          StcOut: hole.sourceStitchOut ? [hole.sourceStitchOut.x, hole.sourceStitchOut.y] : fallbackStitchOut,
          layer: String(lccLayerIdx),
        })
      }
    }
  }

  // Build print areas
  const lccPrintAreas: LccPrintArea[] = (doc.printAreas ?? []).map((pa) => ({
    offset: [pa.offsetX, pa.offsetY] as [number, number],
    target: true,
    scalepos: pa.scalePercent === 100 ? 0 : 1,
  }))

  const exportedBackdrops = (doc.backdrops ?? []).map((backdrop) => ({
    src: backdrop.bitmapDataUrl,
    x: backdrop.leftTop.x,
    y: backdrop.leftTop.y,
    w: backdrop.width,
    h: backdrop.height,
    opc: String(backdrop.opacity),
    lock: backdrop.locked ? 'true' : 'false',
  }))

  const lccFile: LccFile = {
    meta: { file_type: 'LeathercraftCAD', version: '2.8.3' },
    layers: lccLayers,
    shapes: lccShapes,
    backdrops: exportedBackdrops,
    printareas: lccPrintAreas.length > 0 ? lccPrintAreas : [{ offset: [0, 0], target: true, scalepos: 0 }],
  }

  return '\uFEFF' + JSON.stringify(lccFile, null, 2)
}

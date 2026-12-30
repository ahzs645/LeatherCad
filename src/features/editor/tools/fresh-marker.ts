import type { HardwareMarker, Point } from '../cad/cad-types'
import { HARDWARE_PRESETS } from '../editor-constants'
import { footprintOf, isPart, type HardwarePartSettings } from '../ops/hardware-parts'
import { getHardwareSettings } from '../ops/hardware-settings'
import { findNearestPatternPieceEdge, getPatternPieceChain, resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { pointInPolygon } from '../ops/outline-detection'
import { clamp, edgePickOptions, uid } from './tool-helpers'
import type { ToolRuntime } from './tool-types'

const MOST_INSET_MM = 10

/** A marker as the tool bar is set, not yet in the document. */
export function freshMarker(runtime: ToolRuntime, point: Point, layerId: string, patch: Partial<HardwarePartSettings> = {}): HardwareMarker {
  const kind = runtime.hardwarePreset
  const preset = kind === 'custom' ? null : HARDWARE_PRESETS[kind]
  const part = isPart(kind) ? { ...getHardwareSettings()[kind], ...patch } : {}
  const marker: HardwareMarker = {
    id: uid(),
    layerId,
    point,
    kind,
    label: preset?.label ?? 'Hardware',
    holeDiameterMm: preset?.holeDiameterMm ?? clamp(runtime.customHardwareDiameterMm || 4, 0.1, 120),
    spacingMm: preset?.spacingMm ?? clamp(runtime.customHardwareSpacingMm || 0, 0, 300),
    notes: '',
    visible: true,
    ...part,
  }
  return kind === 'trim' ? alongEdge(marker, runtime) : marker
}

/** A trim put down near an edge lies along it, flush with it on the inside. */
function alongEdge(marker: HardwareMarker, runtime: ToolRuntime): HardwareMarker {
  const { byShapeId } = resolvePatternPieceChains(runtime.stitchTargetShapes, Object.values(runtime.lineTypesById))
  const nearest = findNearestPatternPieceEdge(marker.point, runtime.patternPieces, byShapeId, edgePickOptions(runtime))
  const outline = nearest && getPatternPieceChain(nearest.piece, byShapeId)?.polygon
  if (!nearest || !outline) return marker
  const [a, b] = [outline[nearest.edgeIndex], outline[(nearest.edgeIndex + 1) % outline.length]]
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  if (length < 1e-6) return marker
  const along = { x: (b.x - a.x) / length, y: (b.y - a.y) / length }
  const on = { x: a.x + along.x * length * nearest.t, y: a.y + along.y * length * nearest.t }
  const aside = (mm: number) => ({ x: on.x - along.y * mm, y: on.y + along.x * mm })
  const inwards = pointInPolygon(aside(0.5), outline) ? 1 : -1
  const turned = (Math.atan2(along.y, along.x) * 180) / Math.PI
  // The same bar either way round, so the smaller number is shown.
  const rotationDeg = Math.round((turned > 90 ? turned - 180 : turned <= -90 ? turned + 180 : turned) * 100) / 100
  const lying = (inMm: number): HardwareMarker => ({ ...marker, point: aside(inwards * ((marker.widthMm ?? 0) / 2 + inMm)), rotationDeg })
  // Along an arched edge a straight bar has to come in a little for its ends to lie on leather.
  for (let inMm = 0; inMm <= MOST_INSET_MM; inMm += 0.5) {
    const laid = lying(inMm)
    if (footprintOf(laid).every((corner) => pointInPolygon({ x: corner.x + (laid.point.x - corner.x) * 0.01, y: corner.y + (laid.point.y - corner.y) * 0.01 }, outline))) return laid
  }
  return lying(0)
}

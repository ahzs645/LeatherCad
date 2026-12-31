/** What is written on the canvas about pieces, seams and hardware, each text where it lies on no other. */

import type { FoldLine, HardwareMarker, Point, Shape } from '../cad/cad-types'
import type { AnnotationLabel } from '../editor-types'
import type { DimensionDrawing } from './dimension-drawing'
import { footprintOf, hardwareLabel, isPart } from './hardware-parts'
import { boxAround, placeLabels, textBox, type Box, type LabelPlace, type LabelWish } from './label-places'

const TEXT_PX = 11
/** A piece's name has the size it is printed in, down to what can still be read. */
const NAME_PX = 10
/** How far the cross of a marker reaches. */
const MARKER_MM = 4.4

export type CanvasLabel = LabelPlace & { id: string; kind: 'name' | 'hardware' | 'seam'; text: string; rotationDeg: number; isSelected: boolean }

export type CanvasLabelSource = {
  names: readonly AnnotationLabel[]
  /** Measured from the same rounded points as the SVG path. */
  seams: ReadonlyArray<{ id: string; text: string; box: Box }>
  markers: readonly HardwareMarker[]
  selectedMarkerId: string | null
  foldLines: readonly Pick<FoldLine, 'start' | 'end'>[]
  grainlines: ReadonlyArray<{ start: Point; end: Point }>
  shapes: readonly Shape[]
  dimensions: readonly DimensionDrawing[]
  /** Middles of the round letters of the face joins. */
  badges: readonly Point[]
  /** Screen pixels to a millimetre. */
  scale: number
  t?: (text: string) => string
}

export function sameItems<T>(a: readonly T[], b: readonly T[], equal: (a: T, b: T) => boolean = Object.is) {
  return a === b || (a.length === b.length && a.every((entry, index) => equal(entry, b[index])))
}

const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y

/** Panning rebuilds the visible lists. Reuse layout while their ordered,
 * immutable payloads and the text obstacles they describe stay the same. */
export function sameLabelInputs(a: CanvasLabelSource, b: CanvasLabelSource) {
  return a.scale === b.scale && a.t === b.t && a.selectedMarkerId === b.selectedMarkerId &&
    sameItems(a.names, b.names) && sameItems(a.shapes, b.shapes) && sameItems(a.markers, b.markers) &&
    sameItems(a.foldLines, b.foldLines) && sameItems(a.grainlines, b.grainlines) &&
    sameItems(a.seams, b.seams, (x, y) => x.id === y.id && x.text === y.text && x.box === y.box) &&
    sameItems(a.badges, b.badges, samePoint) &&
    sameItems(a.dimensions, b.dimensions, ({ label: x }, { label: y }) => x === y ||
      (!!x && !!y && x.text === y.text && x.fontSizeMm === y.fontSizeMm && x.rotationDeg === y.rotationDeg && samePoint(x.point, y.point)))
}

const markerBox = (marker: HardwareMarker): Box => boxAround(isPart(marker.kind) ? [marker.point, ...footprintOf(marker)] : [marker.point], isPart(marker.kind) ? 0 : MARKER_MM)

/** Texts someone drew keep their place. */
const drawnTextBoxes = (shapes: readonly Shape[]) => shapes.flatMap((shape): Box[] => (shape.type !== 'text' ? [] : [
  boxAround([shape.start, shape.end], shape.fontSizeMm * 0.8),
]))

/** Pieces' own names moved off hardware, folds and drawn texts, at the size they are printed. */
export function placePieceNames(names: readonly AnnotationLabel[], around: Pick<CanvasLabelSource, 'markers' | 'foldLines' | 'grainlines' | 'shapes'>): AnnotationLabel[] {
  const places = placeLabels(names.map((name) => wishOf(name, 4)), {
    boxes: [...around.markers.map(markerBox), ...drawnTextBoxes(around.shapes)],
    lines: [...around.foldLines, ...around.grainlines].map(({ start, end }) => [start, end] as const),
  })
  return names.map((name) => {
    const place = places.get(name.id)
    return place ? { ...name, point: place.at, ...(name.fontSizeMm ? { fontSizeMm: place.size } : {}) } : name
  })
}

function wishOf(name: AnnotationLabel, leastMm: number): LabelWish {
  const size = Math.max(4, name.fontSizeMm ?? 4, leastMm)
  return {
    id: name.id, text: name.text, at: name.point, size, minSize: Math.min(size, Math.max(4, leastMm)), rotationDeg: name.rotationDeg,
    ...(name.isMoved ? { isFixed: true } : name.within ? { within: name.within } : { beside: 0 }),
  }
}

export function canvasLabels(source: CanvasLabelSource): CanvasLabel[] {
  const { names, seams, markers, selectedMarkerId, scale, t } = source
  const px = 1 / Math.max(scale, 0.01)
  const size = TEXT_PX * px
  const wishes: Array<LabelWish & Pick<CanvasLabel, 'kind'>> = [
    ...[...markers].sort((a, b) => Number(b.id === selectedMarkerId) - Number(a.id === selectedMarkerId)).map((marker) => ({
      // The size is written in full for the one that is picked; the others say it on hover.
      id: `hardware-label-${marker.id}`, kind: 'hardware' as const, text: marker.id === selectedMarkerId ? hardwareLabel(marker, t) : marker.label,
      at: marker.point, size, beside: Math.max(MARKER_MM, isPart(marker.kind) ? markerBox(marker).maxX - marker.point.x : 0) + 3 * px,
    })),
    ...seams.map(({ id, text, box }) => ({ id: `seam-label-${id}`, kind: 'seam' as const, text, at: { x: box.minX, y: box.maxY }, size, around: box })),
  ]
  const seamOf = (within: readonly Point[]) => {
    const { minX, minY, maxX, maxY } = boxAround(within)
    return seams.find(({ box }) => box.minX <= minX && box.minY <= minY && box.maxX >= maxX && box.maxY >= maxY)?.box ?? boxAround(within)
  }
  const nameWishes = names.map((name) => ({
    ...wishOf(name, NAME_PX * px), kind: 'name' as const, ...(name.within && !name.isMoved ? { around: seamOf(name.within) } : {}),
  }))
  const picked = wishes.filter(({ id }) => id === `hardware-label-${selectedMarkerId}`)
  const all = [...picked, ...nameWishes, ...wishes.filter((wish) => !picked.includes(wish))]
  const places = placeLabels(all, {
    boxes: [
      ...markers.map(markerBox), ...drawnTextBoxes(source.shapes),
      ...source.badges.map((middle) => boxAround([middle], 9 * px)),
      ...source.dimensions.flatMap(({ label }) => (label ? [textBox(label.text, label.point, Math.max(label.fontSizeMm, 9 * px), label.rotationDeg)] : [])),
    ],
    lines: [
      ...[...source.foldLines, ...source.grainlines].map(({ start, end }) => [start, end] as const),
      ...seams.flatMap(({ box: { minX, minY, maxX, maxY } }) => {
        const corners = [{ x: minX, y: minY }, { x: maxX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }]
        return corners.map((corner, index) => [corner, corners[(index + 1) % 4]] as const)
      }),
    ],
  })
  return all.flatMap(({ id, kind, text, rotationDeg = 0 }) => {
    const place = places.get(id)
    return place ? [{ id, kind, text, isSelected: picked.some((wish) => wish.id === id), ...place, rotationDeg: place.isOutside ? 0 : rotationDeg }] : []
  })
}

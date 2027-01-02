import { pointAlong, polylineLengthMm } from '../assembly/face-join-spots'
import { sampleShapePoints } from '../cad/cad-geometry'
import type {
  FaceJoin, FoldLine, HardwareMarker, Layer, PatternPiece, PieceFace, PieceLabel, Point, Shape, StitchHole, LeatherImageFill } from '../cad/cad-types'
import { CUT_LINE_TYPE_ID, STITCH_LINE_TYPE_ID } from '../cad/line-types'
import { arc, line, makeLayer } from '../data/sample-builders'
import type { WalletLayout } from './pattern-layout'
import { createColorLeather } from '../ops/leather-image-fill-ops'
import type { WalletSpec } from './spec'

/** A corner, optionally reached through a point on an arc. */
export type Corner = [x: number, y: number, throughX?: number, throughY?: number]
export type Run = Corner[]

type SewingOptions = {
  side?: PieceFace
  faceDown?: boolean
  /** On a bellows the free wing returns to the seam on the other side. */
  mirrorWing?: boolean
  /** A floor seam on the tab that turns over at the foot of the pouch. */
  returnY?: number
}

/** Another sheet through holes that are punched already. */
type SharedRow = {
  /** Which runs of the row it reaches. All of them unless named. */
  only?: number[]
  /** Where its own marks lie, when not under the first ones. One for each run of the row. */
  runs?: Run[]
  side?: PieceFace
  faceDown?: boolean
}

const diag = 1 - Math.SQRT1_2

/** Three sides, with the free edge at the bottom. Reflect the y range to reverse it. */
export function roundedEnd(x0: number, x1: number, tip: number, base: number, radius: number): Run {
  if (radius < 0.1) return [[x0, base], [x0, tip], [x1, tip], [x1, base]]
  const r = Math.min(radius, Math.abs(base - tip), (x1 - x0) / 2)
  const d = Math.sign(base - tip) * r
  return [
    [x0, base], [x0, tip + d], [x0 + r, tip, x0 + r * diag, tip + d * diag],
    [x1 - r, tip], [x1, tip + d, x1 - r * diag, tip + d * diag], [x1, base],
  ]
}

export function outline(w: number, h: number, top = 0, bottom = 0): Run {
  const hi = roundedEnd(0, w, 0, h, top)
  const lo = roundedEnd(0, w, h, 0, bottom)
  return [...hi.slice(1, -1), ...lo.slice(1, -1).reverse().map(([x, y], i, points): Corner => {
    // A reversed arc is reached through the same point in the opposite direction.
    const [, , a, b] = points[i - 1] ?? []
    return [x, y, a, b]
  })]
}

const layerId = (pieceId: string) => `leather-${pieceId}`

/**
 * Draft a matched pair from a single seam in assembly coordinates. Keep a
 * separate stitch path on each cut so moving one piece in the editor moves
 * only its own marks. Each path has its own stitch chain, including its turns.
 */
export function patternDraft(layout: WalletLayout, spec: WalletSpec) {
  const layers: Layer[] = []
  const objects: Shape[] = []
  const patternPieces: PatternPiece[] = []
  const pieceLabels: PieceLabel[] = []
  const stitchHoles: StitchHole[] = []
  const foldLines: FoldLine[] = []
  const hardwareMarkers: HardwareMarker[] = []
  const faceJoins: FaceJoin[] = []
  const { thicknessMm: t, stitchPitchMm: pitch } = spec

  function locate(pieceId: string, u: number, v: number, reflected = false): Point {
    const p = layout[pieceId]
    const x = u - p.u
    return { x: p.x + (Boolean(p.mirrorX) !== reflected ? p.width - x : x), y: p.y + v - p.v }
  }

  function draw(pieceId: string, id: string, run: Run, cut: boolean, reflected = false) {
    const layer = layerId(pieceId)
    const role = cut ? CUT_LINE_TYPE_ID : STITCH_LINE_TYPE_ID
    const part = layout[pieceId]
    const at = (x: number, y: number) => cut ? { x: part.x + x, y: part.y + y } : locate(pieceId, x, y, reflected)
    const lines = run.slice(1).map(([x, y, a, b], i) => {
      const start = at(run[i][0], run[i][1])
      const end = at(x, y)
      const name = `${id}-${i}`
      if (a === undefined || b === undefined) return line(name, layer, start.x, start.y, end.x, end.y, role)
      const mid = at(a, b)
      return arc(name, layer, start.x, start.y, mid.x, mid.y, end.x, end.y, role)
    })
    objects.push(...lines)
    return lines
  }

  function cut(pieceId: string, run: Run) {
    const part = layout[pieceId]
    const code = String.fromCharCode(65 + patternPieces.length)
    const layer = layerId(pieceId)
    const hide = part.lining ? spec.liningColor : spec.leatherColor
    const border = draw(pieceId, `${pieceId}-cut`, [...run, run[0]], true)
    layers.push(makeLayer(layer, `${code} · ${part.name}`, patternPieces.length))
    patternPieces.push({
      id: pieceId, name: part.name, code, layerId: layer, boundaryShapeId: border[0].id, internalShapeIds: [],
      quantity: 1, onFold: false, orientation: 'any', allowFlip: false, includeInLayout: true, locked: false,
      material: `${t} mm leather`, materialSide: 'grain', notes: part.notes, color: hide,
      edgeFinish: { enabled: true, style: 'paint', color: hide, sealer: 'acrylic' },
    })
    pieceLabels.push({
      id: `${pieceId}-label`, pieceId, visible: true, kind: 'piece', anchor: 'center', offsetX: 0, offsetY: 0,
      rotationDeg: part.width < 20 ? 90 : 0, fontSizeMm: part.width < 40 ? 2.2 : 3.2,
      textTemplate: part.width < 40 ? '{{code}}' : '{{code}} · {{name}}',
    })
  }

  function stitch(pieceId: string, chainId: string, run: Run, reflected = false, intervalsToMatch?: number) {
    const lines = draw(pieceId, chainId, run, false, reflected)
    const own = patternPieces.find((entry) => entry.id === pieceId)!
    own.internalShapeIds.push(...lines.map(({ id }) => id))
    const segments = lines.map((shape) => {
      const points = sampleShapePoints(shape, 48)
      return { shapeId: shape.id, points, length: polylineLengthMm(points) }
    })
    const length = segments.reduce((sum, part) => sum + part.length, 0)
    const intervals = intervalsToMatch ?? Math.max(1, Math.round(length / pitch + 1e-8))
    const holes: StitchHole[] = []
    let i = 0
    let from = 0
    for (let sequence = 0; sequence <= intervals; sequence++) {
      const distance = length * sequence / intervals
      while (i + 1 < segments.length && distance - from > segments[i].length + 1e-6) from += segments[i++].length
      const { points, shapeId, length: size } = segments[i]
      const at = distance - from
      const a = pointAlong(points, Math.max(0, at - 0.2))
      const b = pointAlong(points, Math.min(size, at + 0.2))
      // The last bits of curved distances and atan2 vary by JS runtime.
      // Normalise at the export boundary after sampling the full-precision run.
      const angleDeg = Number((Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(9))
      const sample = pointAlong(points, at)
      const point = { x: Number(sample.x.toFixed(9)), y: Number(sample.y.toFixed(9)) }
      holes.push({
        id: `${chainId}-h${sequence}`, shapeId, chainId, sequence, point,
        angleDeg, holeType: 'slit', renderShape: 'french',
        widthMm: 0.45, heightMm: Math.min(1.6, pitch * 0.5), tiltDeg: 38,
        inverted: Boolean(layout[pieceId].mirrorX) !== reflected,
      })
    }
    stitchHoles.push(...holes)
    return { lines: lines.map(({ id: shapeId }) => ({ shapeId })), holes }
  }

  function sew(
    id: string, name: string, pieceId: string, ontoPieceId: string, runs: Run[],
    { side = 'front', mirrorWing = false, faceDown = false, returnY }: SewingOptions = {},
  ) {
    const pairs = runs.map((run, i) => {
      const first = stitch(pieceId, `${id}-a${i}`, run)
      const mateRun: Run = returnY === undefined ? run : run.map(([x]) => [x, returnY])
      const second = stitch(ontoPieceId, `${id}-b${i}`, mateRun, mirrorWing, first.holes.length - 1)
      first.holes.forEach((hole, j) => {
        const mate = second.holes[j]
        hole.pairedHoleId = mate.id
        mate.pairedHoleId = hole.id
      })
      return { mine: first.lines, theirs: second.lines, intervals: first.holes.length - 1 }
    })
    const ontoLines = pairs.flatMap(({ theirs }) => theirs)
    faceJoins.push({
      id, name, kind: 'sewn', pieceId, ontoPieceId, side, faceDown, turned: returnY !== undefined,
      lines: pairs.flatMap(({ mine }) => mine), ontoLines,
    })
    // A third sheet shares the same holes through the carrier. Reuse that
    // row rather than drawing another set of punches on top of it. It may take
    // part of the row only, or come back to it from the other side of an edge.
    return (nextId: string, nextName: string, nextPiece: string, next: SharedRow = {}) => {
      const shared = next.only ?? runs.map((_, i) => i)
      const lines = shared.flatMap((i) =>
        stitch(nextPiece, `${nextId}-a${i}`, next.runs?.[i] ?? runs[i], false, pairs[i].intervals).lines)
      faceJoins.push({
        id: nextId, name: nextName, kind: 'sewn', pieceId: nextPiece, ontoPieceId, side: next.side ?? side,
        ...(next.faceDown ? { faceDown: true } : {}),
        lines, ontoLines: shared.flatMap((i) => pairs[i].theirs.map((line) => ({ ...line }))),
      })
    }
  }

  function fold(pieceId: string, id: string, name: string, a: Corner, b: Corner, direction: FoldLine['direction'] = 'valley') {
    foldLines.push({
      id, pieceId, name, start: locate(pieceId, a[0], a[1]), end: locate(pieceId, b[0], b[1]),
      angleDeg: 90, maxAngleDeg: 180, direction, thicknessMm: t, radiusMm: t, neutralAxisRatio: 0.5,
    })
  }

  function snap(id: 'outer' | 'pouch', pieceId: string, y: number, ontoPieceId: string, ontoY: number, side: PieceFace) {
    const cap = spec.snapDiameterMm
    const name = id === 'outer' ? 'Wrap' : 'Pouch'
    const marker = (part: string, at: number, on: PieceFace, stud: boolean): HardwareMarker => ({
      id: `${id}-${stud ? 'stud' : 'socket'}`, layerId: layerId(part), point: locate(part, spec.widthMm / 2, at),
      label: `${name} · ${cap} mm snap ${stud ? 'stud' : 'socket'}`, kind: 'snap', visible: true,
      half: stud ? 'flap' : 'body', face: on, metal: spec.metal === 'brass' ? 'brass' : 'stainless', lengthMm: cap,
      installationSide: on === 'front' ? 'grain' : 'flesh', spacingMm: 0, holeDiameterMm: 3,
      notes: 'Pilot size only. Check the actual post and its reach on a scrap stack first.',
    })
    const stud = marker(pieceId, y, 'front', true)
    const socket = marker(ontoPieceId, ontoY, side, false)
    hardwareMarkers.push(stud, socket)
    faceJoins.push({
      id: `${id}-snap`, name: `${name} snap`, kind: 'fixing', pieceId, ontoPieceId, side,
      markerId: stud.id, ontoMarkerId: socket.id, faceDown: true,
    })
  }

  return {
    cut, sew, fold, snap, stitch,
    /** The leathers as the editor paints them, flat and folded. */
    leathers() {
      const parts = Object.entries(layout)
      const hides = [...new Set([spec.leatherColor, spec.liningColor])]
      return hides.flatMap((color, i): LeatherImageFill[] => {
        const ids = parts.filter(([, part]) => (part.lining ? spec.liningColor : spec.leatherColor) === color).map(([id]) => `${id}-cut-`)
        const assignedShapeIds = objects.map(({ id }) => id).filter((id) => ids.some((cut) => id.startsWith(cut)))
        return assignedShapeIds.length ? [{ ...createColorLeather(i ? 'Lining' : 'Leather', color), id: i ? 'hide-lining' : 'hide-main', assignedShapeIds }] : []
      })
    },
    drawing: { layers, objects, patternPieces, pieceLabels, foldLines, stitchHoles, hardwareMarkers, faceJoins },
  }
}

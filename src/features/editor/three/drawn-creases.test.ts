import { Matrix4 } from 'three'
import { describe, expect, it } from 'vitest'
import { keepSharedCorners } from '../assembly/seam-direction'
import { withMirroredSingleRefs } from '../assembly/seam-spans'
import type { FoldLine, LineType, PatternPiece, Point, SeamConnection, PieceEdgeSpan, Shape } from '../cad/cad-types'
import { PUBLISHED_PATTERN_PRESETS } from '../data/published-sample-patterns'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { solveFoldDrape } from './assembled-fold-drape'
import { foldLinesForPiece, splitPieceByFolds } from './assembled-fold-regions'
import { closeSeams, findClosingAngle, type Assembly } from './close-seams'
import { buildPieceMeshes } from './piece-mesh'
import { posedPiece } from './piece-pose'

/** A tote cut in one: front and back over a narrower base, with its sides folded in. */
const TOTE: Point[] = [
  [0, 0], [210, 0], [210, 160], [170, 160], [170, 240], [210, 240],
  [210, 400], [0, 400], [0, 240], [40, 240], [40, 160], [0, 160],
].map(([x, y]) => ({ x, y }))
const CREASES = [
  [40, 0, 40, 160], [40, 240, 40, 400], [170, 0, 170, 160], [170, 240, 170, 400], [40, 160, 170, 160], [40, 240, 170, 240],
].map(([x0, y0, x1, y1], index): FoldLine => ({
  id: `crease-${index}`, name: `Crease ${index}`, start: { x: x0, y: y0 }, end: { x: x1, y: y1 },
  angleDeg: 0, maxAngleDeg: 180, direction: 'mountain',
}))

function toteMesh() {
  const lineTypes = [{ id: 'cut', name: 'Cut', role: 'cut', style: 'solid', color: '#000', visible: true }] as LineType[]
  const shapes: Shape[] = TOTE.map((start, index) => ({
    id: `edge-${index}`, type: 'line', layerId: 'layer', lineTypeId: 'cut', start, end: TOTE[(index + 1) % TOTE.length],
  }))
  const piece = { id: 'bag', name: 'Bag', boundaryShapeId: 'edge-0', internalShapeIds: [], layerId: 'layer', quantity: 1 } as unknown as PatternPiece
  return buildPieceMeshes([piece], resolvePatternPieceChains(shapes, lineTypes).byShapeId)[0]
}

/** A seam of the tote; a trailing minus is an edge clicked nearer its far end. */
function seam(id: string, from: string[], to: string[]): SeamConnection {
  const spans = (names: string[]): PieceEdgeSpan[] => names.map((name) => ({
    pieceId: 'bag', edgeIndex: parseInt(name, 10), boundaryShapeId: `edge-${parseInt(name, 10)}`, t0: 0, t1: 1, reversed: name.endsWith('-'),
  }))
  const [a, b] = [spans(from), spans(to)]
  return withMirroredSingleRefs({
    id, kind: 'sewn', from: { pieceId: 'bag', edgeIndex: a[0].edgeIndex }, to: { pieceId: 'bag', edgeIndex: b[0].edgeIndex },
    reversed: a[0].reversed !== b[0].reversed,
  }, a, b)
}
/** Clicked near the middle of their edges, so the ends the clicks chose are chance. */
const PICKED = [seam('right', ['1-'], ['5']), seam('left', ['11'], ['7-']), seam('base right', ['2', '4-'], ['3']), seam('base left', ['10-', '8-'], ['9-'])]

const degrees = (folds: readonly FoldLine[]) => folds.map(({ angleDeg }) => angleDeg)
const toteAssembly = (): Assembly => {
  const mesh = toteMesh()
  return {
    pieceMeshes: [mesh], thicknessMm: 1.8, restingFolds: new Map([['bag', CREASES]]),
    seamConnections: PICKED.map((picked) => keepSharedCorners(picked, [mesh])),
  }
}

describe('keepSharedCorners', () => {
  it('sews a corner both sides share to itself, whichever ends the clicks were near', () => {
    const mesh = toteMesh()
    for (const reversed of [true, false]) {
      const base = keepSharedCorners({ ...PICKED[2], reversed }, [mesh])
      expect(findClosingAngle({ ...toteAssembly(), seamConnections: [base] }, undefined, true).stillOpen).toEqual([])
    }
  })

  it('leaves a seam with no shared corner as it was picked', () => {
    const mesh = toteMesh()
    expect(keepSharedCorners(PICKED[0], [mesh])).toBe(PICKED[0])
    const other = { ...PICKED[0], reversed: false }
    expect(keepSharedCorners(other, [mesh])).toBe(other)
  })
})

describe('splitPieceByFolds on a tote', () => {
  const at90 = CREASES.map((fold) => ({ ...fold, angleDeg: 90 }))
  const steps = (folds: FoldLine[]) => splitPieceByFolds(TOTE, folds).map(({ hinges }) => hinges.length).sort()

  it('cuts only as far as each crease is drawn', () => {
    // The front stays. The base and two flaps hang from it, the back from the
    // base, and the last two flaps from the back.
    expect(steps(at90)).toEqual([0, 1, 1, 1, 2, 3, 3])
  })

  it('comes apart the same way whatever order the creases were drawn in', () => {
    expect(steps([...at90].reverse())).toEqual(steps(at90))
    expect(steps([at90[4], at90[0], at90[5], at90[3], at90[1], at90[2]])).toEqual(steps(at90))
  })
})

describe('closing seams with creases that are drawn', () => {
  it('turns the maker\'s own creases before it shapes any leather', () => {
    const closed = closeSeams(toteAssembly())
    expect(closed.gaps.filter((gap) => !gap.closed)).toEqual([])
    expect(closed).toMatchObject({ by: 'creasing', angleDeg: 90, strain: null })
    expect(closed.turnedFolds.map(({ id }) => id).sort()).toEqual(CREASES.map(({ id }) => id).sort())
    expect(degrees(closed.turnedFolds)).toEqual(CREASES.map(() => 90))
    // Only turned: where they were drawn is not touched.
    for (const fold of closed.turnedFolds) {
      const drawn = CREASES.find(({ id }) => id === fold.id)!
      expect([fold.start, fold.end]).toEqual([drawn.start, drawn.end])
    }
    expect(closed.placements.flatMap(({ fit }) => fit?.suggestedFolds ?? [])).toEqual([])
  })

  it('leaves the drawing alone when the pieces close without them', () => {
    const { seamConnections, ...rest } = toteAssembly()
    expect(closeSeams({ ...rest, seamConnections: seamConnections.slice(0, 0) }).turnedFolds).toEqual([])
  })

  it('keeps each pocket of a folded wallet on its own half', () => {
    const { doc } = PUBLISHED_PATTERN_PRESETS.find(({ id }) => id === 'passport-wallet')!
    const pieceMeshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
    for (const direction of ['mountain', 'valley'] as const) {
      const drawnFolds = new Map(doc.patternPieces!.flatMap((piece) => {
        const mesh = pieceMeshes.find(({ pieceId }) => pieceId === piece.id)!
        const folds = foldLinesForPiece(piece, doc.foldLines ?? [], mesh).map((fold) => ({ ...fold, angleDeg: 100, direction }))
        return folds.length > 0 ? [[piece.id, folds] as const] : []
      }))
      expect(drawnFolds.size).toBe(1)
      const { stillOpen } = findClosingAngle({ pieceMeshes, seamConnections: doc.seamConnections!, thicknessMm: 1.8, drawnFolds })
      expect(stillOpen).toEqual([])
    }
  })
})

describe('the fold the seams are closed on and the fold that is drawn', () => {
  it('turn the same way, whichever side swings and however the crease was drawn', () => {
    const outer = [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 100 }, { x: 0, y: 100 }]
    for (const x of [60, 100, 140]) {
      for (const [y0, y1] of [[0, 100], [100, 0]]) {
        for (const direction of ['mountain', 'valley'] as const) {
          const regions = splitPieceByFolds(outer, [{ ...CREASES[0], start: { x, y: y0 }, end: { x, y: y1 }, angleDeg: 60, direction }])
          const swings = regions.find(({ hinges }) => hinges.length > 0)!
          const middle = swings.polygon.reduce((sum, p) => sum + p.x / swings.polygon.length, 0)
          const drape = solveFoldDrape({
            outer, holes: [], thicknessMm: 1.8, obstacles: [],
            folds: [{ ...swings.hinges[0], swingSample: { x: middle, y: 50 } }],
          })!
          const sheet = posedPiece({ matrix: new Matrix4(), bend: null, regions })
          const tip = { x: middle < x ? 5 : 195, y: 50 }
          const height = sheet.point(tip).y
          expect(Math.abs(height)).toBeGreaterThan(30)
          expect(Math.abs(drape.mapPoint(tip).y - height)).toBeLessThan(3)
        }
      }
    }
  }, 30000)
})

import { describe, expect, it } from 'vitest'
import type { DocFile, FoldLine, LineShape } from '../cad/cad-types'
import { sanitizePiecePlacement3d } from '../editor-preview-parsers'
import { HARD_SEAM_PATTERNS } from '../data/hard-seam-patterns'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { normalizeDartSettings } from '../ops/piece-command-settings'
import { addDarts } from '../ops/piece-darts'
import type { PieceDocument } from '../ops/piece-outline'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { closeSeams, findClosingAngle, gapsForPlacements, type Assembly } from './close-seams'
import { EASY_STRAIN } from './leather-limits'
import { buildPieceMeshes } from './piece-mesh'
import { posedPiece, poseFromPlacement } from './piece-pose'
import { drawSuggestedFolds, suggestedFolds } from './suggested-folds'

function assemblyOf(doc: DocFile): Assembly {
  const { byShapeId } = resolvePatternPieceChains(doc.objects, doc.lineTypes)
  return {
    pieceMeshes: buildPieceMeshes(doc.patternPieces ?? [], byShapeId),
    seamConnections: doc.seamConnections ?? [],
    thicknessMm: 1.8,
  }
}
const docOf = (id: string) => [...HARD_SEAM_PATTERNS, ...SEAMED_PATTERN_PRESETS].find((entry) => entry.id === id)!.doc

/** How far each piece's front faces away from the middle of the whole, averaged. */
function frontsOutside(assembly: Assembly, placements: ReturnType<typeof closeSeams>['placements']) {
  const posed = assembly.pieceMeshes.map((mesh) => {
    const pose = posedPiece(poseFromPlacement(mesh, placements.find((entry) => entry.pieceId === mesh.pieceId)!))
    // Just inside the outline, where a point is on one side of a crease or the other.
    const middle = mesh.outer.reduce((sum, p) => ({ x: sum.x + p.x / mesh.outer.length, y: sum.y + p.y / mesh.outer.length }), { x: 0, y: 0 })
    const samples = mesh.outer.map((p) => ({ x: p.x + (middle.x - p.x) * 0.1, y: p.y + (middle.y - p.y) * 0.1 }))
    return { pieceId: mesh.pieceId, points: samples.map((p) => ({ at: pose.point(p), front: pose.normal(p) })) }
  })
  // Each piece counts once: a round one has far more points than a square one.
  const centre = posed[0].points[0].at.clone().multiplyScalar(0)
  for (const { points } of posed) for (const { at } of points) centre.addScaledVector(at, 1 / points.length / posed.length)
  return Object.fromEntries(posed.map(({ pieceId, points }) =>
    [pieceId, points.reduce((sum, { at, front }) => sum + at.clone().sub(centre).dot(front), 0) / points.length]))
}

describe('findClosingAngle', () => {
  it('finds the angle each sample was cut to close at', () => {
    const angles = SEAMED_PATTERN_PRESETS.map(({ id, doc }) => {
      const { angleDeg, stillOpen } = findClosingAngle(assemblyOf(doc))
      expect(stillOpen).toEqual([])
      return [id, angleDeg]
    })
    expect(Object.fromEntries(angles)).toEqual({ 'card-case': 180, 'boxed-pouch': 90, 'dice-cup': 90, 'tote-bag': 180 })
  })

  it('stays flat when there is nothing to close', () => {
    expect(findClosingAngle({ pieceMeshes: [], seamConnections: [], thicknessMm: 1.8 })).toMatchObject({ angleDeg: 0, stillOpen: [] })
  })

  it('names the seam that no fold or roll can shut', () => {
    const doc = docOf('card-case')
    // Sewn end for end, so the two edges cannot both lie on their partners.
    const seamConnections = (doc.seamConnections ?? []).map((seam) =>
      seam.name === 'Bottom edge' ? { ...seam, reversed: true } : seam)
    expect(findClosingAngle({ ...assemblyOf(doc), seamConnections }).stillOpen.length).toBeGreaterThan(0)
  })

  // What placing alone leaves open. These are the reason for everything below.
  it.each([
    ['box-net', 54.8], ['fold-over-pouch', 158.2], ['folded-sheath', 71.1], ['split-gusset-bag', 200],
    ['darted-pouch', 9], ['curved-gusset-bag', 290], ['oversize-lid', 7],
  ])('leaves %s open by %d mm or more', (id, leastMm) => {
    expect(findClosingAngle(assemblyOf(docOf(id))).widestMm).toBeGreaterThan(leastMm - 0.1)
  })
})

describe('closeSeams', () => {
  it.each(['card-case', 'boxed-pouch', 'dice-cup', 'tote-bag'])('only places the pieces of %s, which need no more', (id) => {
    const closure = closeSeams(assemblyOf(docOf(id)))
    expect(closure.by).toBe('placing')
    expect(closure.gaps.every((gap) => gap.closed)).toBe(true)
    expect(closure.placements.some((placement) => placement.fit)).toBe(false)
  })

  it.each([
    ['box-net', 90, 4], ['fold-over-pouch', 180, 1], ['folded-sheath', 180, 1], ['split-gusset-bag', 90, 3],
  ])('closes %s at %d degrees along %d creases nobody drew', (id, angleDeg, creases) => {
    const closure = closeSeams(assemblyOf(docOf(id)))
    expect(closure).toMatchObject({ by: 'creasing', angleDeg })
    expect(closure.gaps.every((gap) => gap.closed && gap.gapMm < 0.1)).toBe(true)
    expect(closure.placements.flatMap((placement) => placement.fit?.suggestedFolds ?? [])).toHaveLength(creases)
  })

  it.each(['gored-ball', 'darted-pouch', 'curved-gusset-bag', 'oversize-lid'])('curves the leather of %s both ways', (id) => {
    const closure = closeSeams(assemblyOf(docOf(id)))
    expect(closure).toMatchObject({ by: 'shaping', tangled: false })
    expect(closure.gaps.every((gap) => gap.closed)).toBe(true)
    expect(closure.strain!.stretched.ratio - 1).toBeLessThan(EASY_STRAIN)
    expect(1 - closure.strain!.gathered.ratio).toBeLessThan(EASY_STRAIN)
  })

  it('makes a ball round, not a flat pile of gores that happens to meet', () => {
    const assembly = assemblyOf(docOf('gored-ball'))
    const { placements } = closeSeams(assembly)
    const points = assembly.pieceMeshes.flatMap((mesh) => {
      const pose = posedPiece(poseFromPlacement(mesh, placements.find((entry) => entry.pieceId === mesh.pieceId)!))
      return mesh.outer.map((point) => pose.point(point))
    })
    const middle = points.reduce((sum, point) => sum.addScaledVector(point, 1 / points.length), points[0].clone().multiplyScalar(0))
    const radii = points.map((point) => point.distanceTo(middle))
    expect(Math.min(...radii)).toBeGreaterThan(30)
    expect(Math.max(...radii)).toBeLessThan(50)
  })

  it('says how far the leather has to give when that is more than it can', () => {
    const doc = docOf('oversize-lid')
    const assembly = assemblyOf(doc)
    // The lid half as large again as the band it is sewn to.
    const pieceMeshes = assembly.pieceMeshes.map((mesh) => {
      if (mesh.pieceId !== 'lid') return mesh
      const grow = ({ x, y }: { x: number; y: number }) => ({ x: x * 1.5, y: y * 1.5 })
      return {
        ...mesh, outer: mesh.outer.map(grow),
        edges: mesh.edges.map((edge) => ({
          ...edge, start: grow(edge.start), end: grow(edge.end), midpoint: grow(edge.midpoint), lengthMm: edge.lengthMm * 1.5,
        })),
      }
    })
    const { strain } = closeSeams({ ...assembly, pieceMeshes })
    expect(Math.max(strain!.stretched.ratio - 1, 1 - strain!.gathered.ratio)).toBeGreaterThan(EASY_STRAIN)
  })

  it('shuts darts cut into a flat panel, and the leather domes without folding', () => {
    const panel = docOf('card-case')
    const document = { pieceInterfaces: [], pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], hardwareMarkers: [], dimensionLines: [], stitchHoles: [], ...panel, shapes: panel.objects } as unknown as PieceDocument
    const [piece] = document.patternPieces
    const edge = document.shapes.find((shape) => shape.id === piece.boundaryShapeId) as LineShape
    for (const tip of ['point', 'round', 'drilled'] as const) {
      for (const count of [1, 3]) {
        const cut = addDarts({
          document: { ...document, patternPieces: [piece], seamConnections: [] }, shapeId: edge.id, holeDefaults: { holeType: 'round' },
          at: { x: (edge.start.x + edge.end.x) / 2, y: (edge.start.y + edge.end.y) / 2 },
          settings: { ...normalizeDartSettings(null), count, tip, widthMm: 8, depthMm: 25 },
        })
        if (!cut.ok) throw new Error(cut.reason)
        const assembly = assemblyOf({ ...panel, objects: cut.document.shapes, patternPieces: cut.document.patternPieces, seamConnections: cut.document.seamConnections })
        const { gaps, by, strain, tangled, placements } = closeSeams(assembly)
        expect(gaps.map((gap) => gap.closed)).toEqual(Array(count).fill(true))
        expect(by).toBe('shaping')
        expect(tangled).toBe(false)
        // The pucker at an open tip is not counted: the piece itself hardly gives.
        expect(Math.max(strain!.stretched.ratio - 1, 1 - strain!.gathered.ratio)).toBeLessThan(EASY_STRAIN)
        const heights = placements[0].fit!.shape!.positionsMm.filter((_, index) => index % 3 === 1)
        expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(8)
        // A fold drawn by hand says nothing about a dart, so that shuts all the same.
        const { x, y } = edge.start
        const fold: FoldLine = { id: 'fold', name: 'Fold', pieceId: piece.id, start: { x, y: y + 50 }, end: { x: edge.end.x, y: y + 50 }, angleDeg: 30, maxAngleDeg: 180 }
        if (tip === 'round') expect(closeSeams({ ...assembly, drawnFolds: new Map([[piece.id, [fold]]]) }).gaps.every((gap) => gap.closed)).toBe(true)
      }
    }
  })

  it('gives the same answer twice', () => {
    const assembly = assemblyOf(docOf('darted-pouch'))
    expect(closeSeams(assembly)).toEqual(closeSeams(assembly))
  })

  it.each(['boxed-pouch', 'dice-cup', 'box-net', 'split-gusset-bag', 'gored-ball', 'curved-gusset-bag', 'oversize-lid'])(
    'puts the fronts of %s on the outside', (id) => {
      const assembly = assemblyOf(docOf(id))
      for (const [pieceId, outward] of Object.entries(frontsOutside(assembly, closeSeams(assembly).placements))) {
        expect(outward, pieceId).toBeGreaterThan(5)
      }
    })

  it('leaves a pocket sewn face up on its panel face up', () => {
    const assembly = assemblyOf(docOf('card-case'))
    const { placements } = closeSeams(assembly)
    for (const mesh of assembly.pieceMeshes) {
      const pose = posedPiece(poseFromPlacement(mesh, placements.find((entry) => entry.pieceId === mesh.pieceId)!))
      expect(pose.normal(mesh.outer[0]).y).toBeCloseTo(1, 5)
    }
  })

  it('keeps a fit through saving, and drops it once the outline has changed', () => {
    const assembly = assemblyOf(docOf('darted-pouch'))
    const placements = closeSeams(assembly).placements.map((placement) =>
      sanitizePiecePlacement3d(JSON.parse(JSON.stringify(placement)) as typeof placement))
    expect(gapsForPlacements({ ...assembly, placements }).every((gap) => gap.closed)).toBe(true)

    const pieceMeshes = assembly.pieceMeshes.map((mesh) => ({
      ...mesh, outer: mesh.outer.map((point, index) => (index === 0 ? { x: point.x - 5, y: point.y } : point)),
    }))
    const front = pieceMeshes.find((mesh) => mesh.pieceId === 'front')!
    const pose = poseFromPlacement(front, placements.find((entry) => entry.pieceId === 'front')!)
    expect(pose.shape).toBeUndefined()
  })

  it('ignores a damaged fit', () => {
    const { placements } = closeSeams(assemblyOf(docOf('darted-pouch')))
    const placement = placements.find((entry) => entry.fit?.shape)!
    const fit = { ...placement.fit!, shape: { ...placement.fit!.shape!, triangles: [0, 1, 99999] } }
    expect(sanitizePiecePlacement3d({ ...placement, fit }).fit).toBeUndefined()
  })
})

describe('drawing suggested folds', () => {
  it.each(['box-net', 'fold-over-pouch', 'split-gusset-bag'])('leaves %s closed, now by its own fold lines', (id) => {
    const doc = docOf(id)
    const assembly = assemblyOf(doc)
    const assembled = {
      patternPieces: doc.patternPieces!, pieceMeshes: assembly.pieceMeshes, foldLines: [] as FoldLine[],
      piecePlacements3d: closeSeams(assembly).placements,
    }
    let next = 0
    const drawn = drawSuggestedFolds(assembled, () => `fold-${(next += 1)}`)
    expect(drawn.foldLines).toHaveLength(suggestedFolds(assembled).length)
    expect(suggestedFolds({ ...assembled, ...drawn })).toEqual([])

    const drawnFolds = new Map(doc.patternPieces!.flatMap(({ id: pieceId }) => {
      const folds = drawn.foldLines.filter((fold) => fold.pieceId === pieceId)
      return folds.length > 0 ? [[pieceId, folds] as const] : []
    }))
    const gaps = gapsForPlacements({ ...assembly, placements: drawn.piecePlacements3d, drawnFolds })
    expect(gaps.every((gap) => gap.closed)).toBe(true)
    // And closing them again finds nothing more to do.
    const again = closeSeams({ ...assembly, drawnFolds })
    expect(again.by).toBe('placing')
    expect(again.gaps.every((gap) => gap.closed)).toBe(true)
  })
})

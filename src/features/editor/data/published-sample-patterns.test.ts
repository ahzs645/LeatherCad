import { describe, expect, it } from 'vitest'
import { resolveConnectionSide } from '../assembly/seam-geometry'
import { detectOutlines } from '../ops/outline-detection'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { findClosingAngle } from '../three/close-seams'
import { buildPieceMeshes } from '../three/piece-mesh'
import { PUBLISHED_PATTERN_PRESETS } from './published-sample-patterns'

/** Piece, width, height and stitch holes, from the measurements in docs/PATTERN_ACCEPTANCE.md. */
const EXPECTED: Record<string, { seams: number; pieces: Array<[string, number, number, number]> }> = {
  'five-pocket-card-holder': { seams: 7, pieces: [
    ['Panel A', 110, 80, 109], ['Slot A', 110, 51, 64], ['T slot A', 110, 51, 35],
    ['Panel B', 110, 80, 109], ['Slot B', 110, 51, 64], ['T slot B', 110, 51, 35],
  ] },
  'passport-wallet': { seams: 3, pieces: [
    ['Outer', 220, 140, 248], ['Passport slot', 95, 140, 103], ['Card slot back', 100, 140, 131], ['Card slot front', 85, 140, 121],
  ] },
  'round-pencil-case': { seams: 2, pieces: [
    ['Body', 200, 220, 70], ['End A', 55, 55, 35], ['End B', 55, 55, 35],
    ['Support A', 170, 5, 34], ['Support B', 170, 5, 34], ['Strap A', 15, 250, 0], ['Strap B', 15, 250, 0],
  ] },
  'watch-strap': { seams: 3, pieces: [
    ['Long top', 125, 20, 87], ['Long lining', 125, 20, 87], ['Short top', 75, 20, 55], ['Short lining', 75, 20, 55], ['Keeper', 56, 8, 0],
  ] },
  'knife-slip-sheath': { seams: 2, pieces: [['Front', 212.5, 69.45, 86], ['Back', 212.5, 69.45, 86], ['Welt', 212.5, 69.45, 86]] },
}

describe.each(PUBLISHED_PATTERN_PRESETS)('$label', ({ id, doc }) => {
  const meshes = buildPieceMeshes(doc.patternPieces ?? [], resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  const seams = doc.seamConnections ?? []

  it('has its measured pieces, each with its holes', () => {
    const { pieces } = EXPECTED[id]
    expect(meshes.map((mesh) => mesh.name)).toEqual(pieces.map(([name]) => name))
    for (const [index, [name, width, height, holes]] of pieces.entries()) {
      const { bounds } = meshes[index]
      expect(Math.abs(bounds.width - width), `${name} width`).toBeLessThan(0.1)
      expect(Math.abs(bounds.height - height), `${name} height`).toBeLessThan(0.1)
      const inside = doc.stitchHoles!.filter(({ point }) =>
        point.x > bounds.minX - 0.01 && point.x < bounds.maxX + 0.01 && point.y > bounds.minY - 0.01 && point.y < bounds.maxY + 0.01)
      expect(inside, `${name} holes`).toHaveLength(holes)
    }
    expect(detectOutlines(doc.objects, doc.lineTypes).some((chain) => chain.isClosed)).toBe(true)
  })

  it('sews sides of one length together', () => {
    expect(seams).toHaveLength(EXPECTED[id].seams)
    const byId = new Map(meshes.map((mesh) => [mesh.pieceId, mesh]))
    for (const seam of seams) {
      const [from, to] = (['from', 'to'] as const).map((side) => resolveConnectionSide(byId, seam, side)!.lengthMm)
      // Round ends are sampled as facets, so they come out a little short.
      expect(Math.abs(from - to), seam.id).toBeLessThan(0.3)
    }
  })

  it('closes every seam in 3D', () => {
    expect(findClosingAngle({ pieceMeshes: meshes, seamConnections: seams, thicknessMm: 1.8 }).stillOpen).toEqual([])
  })
})

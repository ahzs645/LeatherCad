import { meshSheet, pointInPolygon, polygonArea, triangulate } from '@atelier/geometry'
import { describe, expect, it } from 'vitest'
import { buildFaceJoinDiagnostics } from '../assembly/face-join-diagnostics'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { buildHardwareDiagnostics, placedHardware } from '../assembly/hardware-checks'
import type { DocFile } from '../cad/cad-types'
import { parseImportedJsonDocument } from '../editor-json-import'
import { POCKET_ITEMS } from '../fit/pocket-items'
import { fitItem } from '../fit/pockets'
import { whatFits } from '../fit/what-fits'
import { buildCuttingList } from '../ops/cutting-list'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { buildFinishedMeshes, joinedShapes } from '../three/turned-mesh'
import { boxOpening, buildWalletPattern, patternLayout, walletDimensions } from './pattern'
import { walletDefaults, walletDimensions as inputs, walletRanges, type WalletSpec } from './spec'

function geometry(doc: DocFile) {
  const { objects: shapes, foldLines } = doc
  const patternPieces = doc.patternPieces!
  const hardwareMarkers = doc.hardwareMarkers!
  const stitchHoles = doc.stitchHoles!
  const pieceMeshes = buildFinishedMeshes(patternPieces, resolvePatternPieceChains(shapes, doc.lineTypes).byShapeId, foldLines)
  const resolvedJoins = resolveFaceJoins(doc.faceJoins!, { patternPieces, shapes, hardwareMarkers, stitchHoles, ...joinedShapes(pieceMeshes) })
  return {
    patternPieces, shapes, foldLines, stitchHoles, hardwareMarkers, pieceMeshes, resolvedJoins,
    faceJoins: doc.faceJoins!, thicknessMm: doc.threePreviewSettings!.thicknessMm,
    seamConnections: doc.seamConnections!, piecePlacements3d: doc.piecePlacements3d!, contents: [],
  }
}

function checkCuts(spec: WalletSpec) {
  const doc = buildWalletPattern(spec)
  const parts = patternLayout(spec)
  const { pieceMeshes, resolvedJoins, patternPieces, stitchHoles, hardwareMarkers, foldLines, thicknessMm } = geometry(doc)
  expect(pieceMeshes).toHaveLength(spec.design === 'book' ? 12 : 10)
  expect(resolvedJoins).toHaveLength(doc.faceJoins!.length)
  expect(buildFaceJoinDiagnostics(resolvedJoins)).toEqual([])
  expect(resolvedJoins.every((join) => join.spots.length > 0)).toBe(true)
  const byId = new Map(stitchHoles.map((hole) => [hole.id, hole]))
  expect(byId.size).toBe(stitchHoles.length)
  expect(stitchHoles.every((hole) => !hole.pairedHoleId || byId.get(hole.pairedHoleId)?.pairedHoleId === hole.id)).toBe(true)
  const placed = placedHardware(hardwareMarkers, resolvedJoins, pieceMeshes)
  expect(placed).toHaveLength(4)
  expect(buildHardwareDiagnostics({
    placed, joins: resolvedJoins, meshes: pieceMeshes, thicknessMm, foldLines, stitchHoles,
    layerOf: (id) => patternPieces.find((piece) => piece.id === id)?.layerId,
  })).toEqual([])
  const layerByShape = new Map(doc.objects.map((shape) => [shape.id, shape.layerId]))
  for (const piece of patternPieces) {
    const mesh = pieceMeshes.find((mesh) => mesh.pieceId === piece.id)!
    const part = parts[piece.id]
    expect(mesh.bounds.width).toBeCloseTo(part.width, 3)
    expect(mesh.bounds.height).toBeCloseTo(part.height, 3)
    const holes = stitchHoles.filter((hole) => layerByShape.get(hole.shapeId) === piece.layerId)
    expect(holes.length).toBeGreaterThan(0)
    expect(holes.filter(({ point }) => !pointInPolygon(point, mesh.outer)), piece.id).toEqual([])
    // In particular, a three-layer hinge should leave just one set of
    // punches on the carrier. Two nearly coincident rows can tear through.
    const ordered = holes.sort((a, b) => a.point.x - b.point.x)
    let nearest = Infinity
    ordered.forEach((a, i) => {
      for (let j = i + 1; j < ordered.length && ordered[j].point.x < a.point.x + 1.8; j++) {
        const b = ordered[j]
        if (b.chainId !== a.chainId) nearest = Math.min(nearest, Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y))
      }
    })
    expect(nearest, piece.id).toBeGreaterThanOrEqual(1.8)
  }
}

describe.each(['trifold', 'book'] as const)('%s reference pattern', (design) => {
  const spec = walletDefaults(design)
  const doc = buildWalletPattern(spec)

  it('rebuilds deterministically and keeps its construction through native import', () => {
    expect(buildWalletPattern(spec)).toEqual(doc)
    const imported = parseImportedJsonDocument(JSON.stringify(doc), { preserveShapeIds: true }).doc
    const { resolvedJoins, hardwareMarkers, patternPieces, foldLines, stitchHoles } = geometry(imported)
    expect(patternPieces.map(({ id }) => id)).toEqual(doc.patternPieces!.map(({ id }) => id))
    expect(stitchHoles).toHaveLength(doc.stitchHoles!.length)
    expect(foldLines.map(({ pieceId }) => pieceId)).toEqual(doc.foldLines.map(({ pieceId }) => pieceId))
    expect(resolvedJoins.filter(({ opens }) => opens).map(({ id }) => id)).toEqual(['outer-snap', 'pouch-snap'])
    expect(hardwareMarkers.every(({ holeDiameterMm }) => holeDiameterMm === 3)).toBe(true)
    const list = buildCuttingList({ ...imported, hardwareMarkers, patternPieces, stitchHoles, faceJoins: imported.faceJoins!, seamConnections: [] }, spec.thicknessMm)
    expect(list.unmeasured).toEqual([])
    expect(list.pieces).toHaveLength(patternPieces.length)
    expect(list.fittings).toHaveLength(2)
    expect(list.steps.some(({ stage }) => stage === 'join')).toBe(true)
    expect(list.threadMm).toBeGreaterThan(0)
  }, 30_000)

  it('triangulates the native contours, including the concave ID scoop, and follows every fold', () => {
    const { pieceMeshes, patternPieces } = geometry(doc)
    for (const mesh of pieceMeshes) {
      const piece = patternPieces.find(({ id }) => id === mesh.pieceId)!
      const { outer, holes } = mesh
      const { points, triangles } = triangulate({ outer, holes })
      let area = 0
      for (let i = 0; i < triangles.length; i += 3) {
        area += Math.abs(polygonArea(triangles.slice(i, i + 3).map((index) => points[index])))
      }
      expect(area, piece.id).toBeCloseTo(Math.abs(polygonArea(outer)), 5)
      const lines = foldLinesForPiece(piece, doc.foldLines, mesh).map(({ start, end }) => [start, end] as const)
      const sheet = meshSheet({ outer, holes, lines, spacing: 6 })
      expect(sheet.rest.every(Number.isFinite)).toBe(true)
      expect(sheet.lines).toHaveLength(lines.length)
      expect(sheet.lines.every((line) => line.length > 0)).toBe(true)
    }
  })

  it.each(['left', 'right'] as const)('keeps the %s-side opening, both card slots and the full note clear', (hand) => {
    const draft = buildWalletPattern({ ...spec, hand })
    const { pockets } = whatFits(geometry(draft))
    const card = POCKET_ITEMS.find(({ id }) => id === 'card')!
    const note = POCKET_ITEMS.find(({ id }) => id === (design === 'book' ? 'jpy-10000' : 'usd'))!
    const pocket = (id: string) => pockets.find((item) => item.id === id)!
    expect(Math.sign(pocket('bill-seam').out.x)).toBe(hand === 'right' ? 1 : -1)
    expect(fitItem(pocket('bill-seam'), note)).toMatchObject({ fits: true, layers: 1, pastLeatherMm: 0 })
    for (const id of design === 'book' ? ['id-seam', 'band-seam'] : ['card-seam', 'transit-seam']) {
      const fit = fitItem(pocket(id), card)
      expect(fit).toMatchObject({ fits: true, pastLeatherMm: 0 })
      expect(fit.showsMm).toBeLessThan(12)
    }
    if (design === 'trifold') {
      expect(walletDimensions(spec).openMm).toBe(200)
      expect(patternLayout(spec).transit.height).toBe(57)
      expect(boxOpening(spec).widthMm).toBeGreaterThan(91)
      expect(fitItem(pocket('card-seam'), card, card.thicknessMm * 2).fits).toBe(true)
    } else {
      expect(fitItem(pocket('band-seam'), card, card.thicknessMm * 2).fits).toBe(true)
      expect(fitItem(pocket('id-seam'), card).showsMm).toBe(0)
    }
  })

  it.each(['default', 'min', 'max', 'compact'] as const)('keeps %s paths, paired holes and hardware inside their cuts', (mode) => {
    const variant = { ...spec }
    if (mode === 'min' || mode === 'max') for (const field of inputs) variant[field] = walletRanges[field][mode]
    if (mode === 'compact') Object.assign(variant, {
      widthMm: 92, heightMm: 68, thicknessMm: 2, gussetMm: 3, seamInsetMm: 2,
      radiusMm: 20, snapDiameterMm: 14, hand: 'left', foldAllowanceMm: 0,
    })
    checkCuts(variant)
  })
})

// Stable, reproducible samples across the input grid. Alternate between
// mixed extreme values and interior values on both hands of each design.
if (import.meta.env.MODE === 'wallet-sweep') {
  let seed = 103
  const draw = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (const design of ['trifold', 'book'] as const) {
    for (let i = 0; i < 80; i++) {
      const spec = walletDefaults(design)
      spec.hand = i % 4 < 2 ? 'left' : 'right'
      for (const field of inputs) {
        const { min, max, step } = walletRanges[field]
        const value = i % 2 ? (draw() < 0.5 ? min : max) : min + step * Math.floor(draw() * ((max - min) / step + 1))
        spec[field] = Number(value.toFixed(2))
      }
      it(`${design} ${spec.hand} cut sweep #${i + 1}`, () => checkCuts(spec))
    }
  }
}

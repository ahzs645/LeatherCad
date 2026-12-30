import { Group, Material, MeshStandardMaterial } from 'three'
import { describe, expect, it } from 'vitest'
import type { DocFile } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece, pieceIsFolded } from './assembled-fold-regions'
import { rebuildAssembledModel } from './assembled-model-builder'
import { closeSeams } from './close-seams'
import { joinedPencilCase, patchPocket, pouchWithSewnTab, pouchWithTab, toteWithHandles, toteWithShoulderStrap, trifoldWallet } from './face-join-fixtures'
import { buildPieceMeshes } from './piece-mesh'
import { createSharedMaterials } from './shared-materials'

/** Close a document, then draw it as the 3D view does, and measure that. */
function drawnClosed(doc: DocFile, explodedFactor = 0) {
  const pieceMeshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  const faceJoins = resolveFaceJoins(doc.faceJoins!, {
    patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!,
    outlines: new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.outer])),
  })
  const folded = doc.patternPieces!.flatMap((piece) => {
    const mesh = pieceMeshes.find(({ pieceId }) => pieceId === piece.id)!
    const folds = foldLinesForPiece(piece, doc.foldLines, mesh)
    return folds.length > 0 ? [{ id: piece.id, folds, drawn: pieceIsFolded(piece, doc.foldLines, mesh) }] : []
  })
  const settings = { ...doc.threePreviewSettings!, explodedFactor, mode: 'assembled' as const }
  const closure = closeSeams({
    pieceMeshes, seamConnections: doc.seamConnections!, thicknessMm: settings.thicknessMm, faceJoins,
    drawnFolds: new Map(folded.filter(({ drawn }) => drawn).map(({ id, folds }) => [id, folds])),
    restingFolds: new Map(folded.filter(({ drawn }) => !drawn).map(({ id, folds }) => [id, folds])),
  })
  const turned = new Map(closure.turnedFolds.map((fold) => [fold.id, fold]))
  const material = () => new MeshStandardMaterial()
  const assembledGroup = new Group()
  const model = rebuildAssembledModel({
    layers: doc.layers, lineTypes: doc.lineTypes, shapes: doc.objects, stitchHoles: [], outlinePolygons: [],
    foldLines: doc.foldLines.map((fold) => turned.get(fold.id) ?? fold),
    patternPieces: doc.patternPieces!, piecePlacements3d: closure.placements, seamConnections: doc.seamConnections!, faceJoins,
    previewSettings: settings, pieceMeshes, transform: { scale: 0.02, centerX: 0, centerY: 0 },
    documentBounds: { minX: 0, maxX: 400, minY: 0, maxY: 400 }, threadColor: '#fb923c', texturedShapeIdSet: new Set(), hasActiveTexture: false,
    materials: {
      shared: createSharedMaterials(), leftMaterial: material(), rightMaterial: material(), leftTextureMaterial: material(), rightTextureMaterial: material(),
      assembledFrontMaterial: material(), assembledBackMaterial: material(), assembledSideMaterial: material(),
    },
    preservedMaterials: new Set<Material>(), fitControlsToModel: () => undefined, rebuildAvatarModel: async () => undefined,
    assembledGroup, finalProductGroup: new Group(), staticSideGroup: new Group(), foldingSideGroup: new Group(),
    foldGuideGroup: new Group(), avatarGroup: new Group(),
  })
  return { ...model, assembledGroup, widest: Math.max(...model.faceJoinGaps.map(({ gapMm }) => gapMm)) }
}

describe('joined pieces as the 3D view draws them', () => {
  it.each([
    ['tote', toteWithHandles], ['shoulder strap', toteWithShoulderStrap], ['patch pocket', patchPocket], ['riveted tab', pouchWithTab],
    ['sewn tab', pouchWithSewnTab], ['pencil case', joinedPencilCase], ['wallet', trifoldWallet],
  ] as const)('meets every spot of the %s', (_name, build) => {
    expect(drawnClosed(build()).widest).toBeLessThan(1)
  }, 30_000)

  it('puts a cap on both ends of every fixing', () => {
    const caps = drawnClosed(pouchWithTab()).assembledGroup.children.filter(({ name }) => name.startsWith('fixing-cap-'))
    expect(caps).toHaveLength(6)
  })
})

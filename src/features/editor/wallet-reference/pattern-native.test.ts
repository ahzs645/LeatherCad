import { Box3, Group, InstancedMesh, Matrix4, Mesh, type Material, MeshStandardMaterial, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { placedHardware } from '../assembly/hardware-checks'
import type { DocFile } from '../cad/cad-types'
import { parseImportedJsonDocument } from '../editor-json-import'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece } from '../three/assembled-fold-regions'
import { rebuildAssembledModel } from '../three/assembled-model-builder'
import { findOpening } from '../three/opening'
import { createSharedMaterials } from '../three/shared-materials'
import { buildFinishedMeshes, joinedShapes } from '../three/turned-mesh'
import { buildWalletPattern, walletDimensions } from './pattern'
import { walletDefaults, type WalletSpec } from './spec'

const SCALE = 0.02

/** The finished CAD mode with no placements baked into the imported drawing. */
function assembled(doc: DocFile, closed: number) {
  const pieces = doc.patternPieces!
  const pieceMeshes = buildFinishedMeshes(pieces, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId, doc.foldLines)
  const faceJoins = resolveFaceJoins(doc.faceJoins!, {
    patternPieces: pieces, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!, ...joinedShapes(pieceMeshes),
  })
  const drawnFolds = new Map(pieceMeshes.map((mesh) =>
    [mesh.pieceId, foldLinesForPiece(pieces.find(({ id }) => id === mesh.pieceId)!, doc.foldLines, mesh)]))
  const opening = findOpening({
    pieceMeshes, faceJoins, drawnFolds, foldLines: doc.foldLines, seamConnections: [],
    placements: [], timeline: doc.threePreviewSettings?.foldTimeline,
  })!
  const { foldLines, placements, releasedJoinIds } = opening.at(closed)
  const material = () => new MeshStandardMaterial()
  const assembledGroup = new Group()
  const { faceJoinGaps } = rebuildAssembledModel({
    layers: doc.layers, lineTypes: doc.lineTypes, shapes: doc.objects, stitchHoles: doc.stitchHoles!, outlinePolygons: [],
    foldLines, patternPieces: pieces, piecePlacements3d: placements, seamConnections: [], faceJoins, releasedJoinIds,
    hardware: placedHardware(doc.hardwareMarkers!, faceJoins, pieceMeshes),
    previewSettings: doc.threePreviewSettings!, pieceMeshes, transform: { scale: SCALE, centerX: 0, centerY: 0 },
    documentBounds: { minX: 0, maxX: 500, minY: 0, maxY: 500 }, threadColor: doc.stitchThreadColor!,
    texturedShapeIdSet: new Set(), hasActiveTexture: false,
    materials: {
      shared: createSharedMaterials(), leftMaterial: material(), rightMaterial: material(), leftTextureMaterial: material(),
      rightTextureMaterial: material(), assembledFrontMaterial: material(), assembledBackMaterial: material(), assembledSideMaterial: material(),
    },
    preservedMaterials: new Set<Material>(), fitControlsToModel: () => undefined, rebuildAvatarModel: async () => undefined,
    assembledGroup, finalProductGroup: new Group(), staticSideGroup: new Group(), foldingSideGroup: new Group(),
    foldGuideGroup: new Group(), avatarGroup: new Group(),
  })
  assembledGroup.updateMatrixWorld(true)
  // The bounding box of a whole row of instanced stitches includes empty
  // corners when its parent is rotated. Inspect the individual marks instead.
  const bounds = new Box3()
  const p = new Vector3()
  const mat = new Matrix4()
  assembledGroup.traverse((node) => {
    if (node instanceof InstancedMesh) {
      for (let i = 0; i < node.count; i++) {
        node.getMatrixAt(i, mat)
        bounds.expandByPoint(p.setFromMatrixPosition(mat).applyMatrix4(node.matrixWorld))
      }
    } else if (node instanceof Mesh) {
      bounds.expandByObject(node, true)
    }
  })
  const size = bounds.getSize(new Vector3()).divideScalar(SCALE)
  return { size, faceJoinGaps, opening, releasedJoinIds }
}

function checkPose(doc: DocFile, spec: WalletSpec, closed: number) {
  const { size, faceJoinGaps, opening, releasedJoinIds } = assembled(doc, closed)
  expect(opening.steps.map((step) => [...step.foldLineIds].sort())).toEqual([
    ['lid-end', 'lid-start'], ['inner-end', 'inner-start'], ['outer-end', 'outer-start'],
  ])
  expect(releasedJoinIds).toEqual(closed === 1 ? [] : closed === 0 ? ['outer-snap', 'pouch-snap'] : ['outer-snap'])
  expect(faceJoinGaps).toHaveLength(doc.faceJoins!.length - releasedJoinIds.length)
  for (const { joinId, gapMm } of faceJoinGaps) {
    // The socket sits on the outside of the book's shell, a gauge from the stud. Its
    // flat box bridges the step down in the leaf where the slip below ends, under a gauge.
    const bridges = spec.design === 'book' && ['outer-snap', 'back-seam'].includes(joinId)
    const reach = bridges ? Math.max(1, spec.thicknessMm) + 0.01 : 1 + 1e-6
    expect(gapMm, `${joinId} at ${closed}`).toBeLessThanOrEqual(reach)
  }
  // The tab of the book's back slip wraps the free edge.
  if (spec.design === 'book') {
    expect(size.x).toBeGreaterThan(spec.widthMm)
    expect(size.x).toBeLessThan(spec.widthMm + 2 * spec.thicknessMm + 0.05)
  } else {
    expect(size.x).toBeCloseTo(spec.widthMm, 2)
  }
  if (closed === 1) {
    expect(size.z).toBeGreaterThanOrEqual(spec.heightMm)
    expect(size.z).toBeLessThan(spec.heightMm + 2 * spec.thicknessMm + 0.5)
    expect(size.y).toBeLessThan(walletDimensions(spec).outerSpineMm + 3 * spec.thicknessMm)
  } else if (closed === 0) {
    expect(size.z).toBeCloseTo(walletDimensions(spec).openMm, 2)
  }
  return { size, faceJoinGaps, releasedJoinIds }
}

describe.each(['trifold', 'book'] as const)('%s in the CAD assembly renderer', (design) => {
  it.each(['left', 'right'] as const)('reopens the %s-handed JSON and carries the joined cuts through all three stages', (hand) => {
    const spec = { ...walletDefaults(design), hand }
    const doc = parseImportedJsonDocument(JSON.stringify(buildWalletPattern(spec))).doc
    expect(doc.threePreviewSettings).toMatchObject({ mode: 'assembled', leatherFolds: 'exact', usePhysicsRelaxation: false })
    for (const closed of [1, 0.5, 0]) checkPose(doc, spec, closed)
  }, 30_000)
})

// Keep the heavier native 3D checks opt-in. Each named case covers both
// designs and hands, including large gussets on small or very thick pieces.
if (import.meta.env.MODE === 'wallet-sweep') {
  const settings = {
    defaults: {},
    min: { widthMm: 92, heightMm: 68, thicknessMm: 0.5, stitchPitchMm: 2.5, seamInsetMm: 2, radiusMm: 4, gussetMm: 3, snapDiameterMm: 7, foldAllowanceMm: 0 },
    max: { widthMm: 145, heightMm: 108, thicknessMm: 2, stitchPitchMm: 5, seamInsetMm: 4, radiusMm: 20, gussetMm: 16, snapDiameterMm: 14, foldAllowanceMm: 6 },
    heavy: { widthMm: 92, heightMm: 68, thicknessMm: 2, seamInsetMm: 2, radiusMm: 20, gussetMm: 3, snapDiameterMm: 14, foldAllowanceMm: 0 },
    spare: { widthMm: 145, heightMm: 108, thicknessMm: 0.5, seamInsetMm: 4, radiusMm: 4, gussetMm: 16, foldAllowanceMm: 6 },
    packed: { widthMm: 92, heightMm: 68, thicknessMm: 2, seamInsetMm: 4, radiusMm: 20, gussetMm: 16, snapDiameterMm: 14, foldAllowanceMm: 6 },
    broad: { widthMm: 145, heightMm: 68, thicknessMm: 1.4, seamInsetMm: 2, radiusMm: 18, gussetMm: 16, foldAllowanceMm: 0 },
    // Fractional height catches rounding at the native 45 mm spine threshold.
    decimalMax: { widthMm: 111.4, heightMm: 68.2, thicknessMm: 2, stitchPitchMm: 3.9, seamInsetMm: 4, radiusMm: 4, gussetMm: 16, snapDiameterMm: 14, foldAllowanceMm: 6 },
    deep: { widthMm: 111.4, heightMm: 102.3, thicknessMm: 1.7, stitchPitchMm: 3.7, seamInsetMm: 3.8, radiusMm: 14, gussetMm: 16, snapDiameterMm: 14, foldAllowanceMm: 3.2 },
    low: { widthMm: 96, heightMm: 68, thicknessMm: 0.9, stitchPitchMm: 3.7, seamInsetMm: 2.65, radiusMm: 19, gussetMm: 3, snapDiameterMm: 8, foldAllowanceMm: 0 },
    flat: { widthMm: 108, heightMm: 74, thicknessMm: 0.5, stitchPitchMm: 2.5, seamInsetMm: 4, radiusMm: 20, gussetMm: 3, snapDiameterMm: 14, foldAllowanceMm: 0 },
    tuned: { widthMm: 108.7, heightMm: 75.3, thicknessMm: 1.3, seamInsetMm: 2.7, radiusMm: 8.5, gussetMm: 4.9, foldAllowanceMm: 1.8 },
  } satisfies Record<string, Partial<WalletSpec>>
  const round = (value: number) => Number(value.toFixed(6))
  describe.each(['trifold', 'book'] as const)('%s native assembly sweep', (design) => {
    describe.each(['left', 'right'] as const)('%s-handed', (hand) => {
      it.each(Object.entries(settings))('%s', (key, changes) => {
        const spec = { ...walletDefaults(design), ...changes, hand }
        const doc = parseImportedJsonDocument(JSON.stringify(buildWalletPattern(spec))).doc
        const { openMm, innerSpineMm, outerSpineMm } = walletDimensions(spec)
        const poses = [1, 0.5, 0].map((closed) => {
          const { size, faceJoinGaps, releasedJoinIds } = checkPose(doc, spec, closed)
          const seams = faceJoinGaps.filter(({ joinId }) => !joinId.endsWith('-snap'))
          const snaps = faceJoinGaps.filter(({ joinId }) => joinId.endsWith('-snap'))
          return {
            closed, widthMm: round(size.x), heightMm: round(size.z), depthMm: round(size.y),
            sewnGapMm: round(Math.max(...seams.map(({ gapMm }) => gapMm))),
            snapGapMm: snaps.length ? round(Math.max(...snaps.map(({ gapMm }) => gapMm))) : null,
            releasedJoinIds,
          }
        })
        console.log('WALLET_SWEEP ' + JSON.stringify({
          key, spec, openMm: round(openMm), innerSpineMm: round(innerSpineMm), outerSpineMm: round(outerSpineMm), poses,
        }))
      }, 30_000)
    })
  })
}

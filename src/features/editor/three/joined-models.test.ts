import { Box3, Group, Material, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { DocFile, HardwareKind, HardwareMarker } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { placedHardware } from '../assembly/hardware-checks'
import { claspSizes, HARDWARE_PART_DEFAULTS } from '../ops/hardware-parts'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { foldLinesForPiece, pieceIsFolded } from './assembled-fold-regions'
import { rebuildAssembledModel } from './assembled-model-builder'
import { closeSeams } from './close-seams'
import { flapWallet, joinedPencilCase, patchPocket, pouchWithSewnTab, pouchWithTab, toteWithHandles, toteWithShoulderStrap, trifoldWallet } from './face-join-fixtures'
import { buildPieceMeshes } from './piece-mesh'
import { createSharedMaterials } from './shared-materials'

/** Close a document, then draw it as the 3D view does, and measure that. */
function drawnClosed(doc: DocFile, { explodedFactor = 0, releasedJoinIds = [] as string[] } = {}) {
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
  const hardware = placedHardware(doc.hardwareMarkers!, faceJoins, pieceMeshes)
  const model = rebuildAssembledModel({
    layers: doc.layers, lineTypes: doc.lineTypes, shapes: doc.objects, stitchHoles: [], outlinePolygons: [],
    foldLines: doc.foldLines.map((fold) => turned.get(fold.id) ?? fold),
    patternPieces: doc.patternPieces!, piecePlacements3d: closure.placements, seamConnections: doc.seamConnections!, faceJoins, releasedJoinIds, hardware,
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
  assembledGroup.updateMatrixWorld(true)
  return { ...model, assembledGroup, hardware, widest: Math.max(...model.faceJoinGaps.map(({ gapMm }) => gapMm)) }
}

describe('joined pieces as the 3D view draws them', () => {
  it.each([
    ['tote', toteWithHandles], ['shoulder strap', toteWithShoulderStrap], ['patch pocket', patchPocket], ['riveted tab', pouchWithTab],
    ['sewn tab', pouchWithSewnTab], ['pencil case', joinedPencilCase], ['wallet', trifoldWallet],
    // The flap reaches under the card panel on the page only: folded, nothing lifts the panel.
    ['flap in a wallet', flapWallet],
  ] as const)('meets every spot of the %s', (_name, build) => {
    expect(drawnClosed(build()).widest).toBeLessThan(1)
  }, 30_000)

  it('puts a cap on both ends of every fixing', () => {
    const caps = drawnClosed(pouchWithTab()).assembledGroup.children.filter(({ name }) => name.startsWith('fixing-cap-'))
    expect(caps).toHaveLength(6)
  })

  it('shows both halves of a snap that is undone, and neither while it is shut', () => {
    const halves = (releasedJoinIds: string[]) => drawnClosed(pouchWithTab(), { releasedJoinIds }).assembledGroup.children
      .map(({ name }) => name).filter((name) => /^snap-(stud|socket)-/.test(name)).sort()
    expect(halves([])).toEqual([])
    expect(halves(['snap'])).toEqual(['snap-socket-snap', 'snap-stud-snap'])
  }, 30_000)

  it('hides the cap of a snap under leather it does not go through, and stands it on leather it does', () => {
    const wallet = trifoldWallet()
    const [cover, socket] = wallet.hardwareMarkers!
    const facing = { ...cover, point: { x: cover.point.x + 140, y: cover.point.y + 200 } }
    const doc = {
      ...wallet, hardwareMarkers: [facing, socket],
      faceJoins: wallet.faceJoins!.map((join) => (join.kind === 'fixing' ? { ...join, pieceId: 'facing', faceDown: true } : join)),
    }
    const caps = (markers: HardwareMarker[]) => {
      const { assembledGroup } = drawnClosed({ ...doc, hardwareMarkers: markers })
      return { assembledGroup, caps: assembledGroup.children.filter(({ name }) => name.startsWith('fixing-cap-')) }
    }
    // It is set in the facing before that is sewn on, and in the pocket before that is.
    expect(caps(doc.hardwareMarkers).caps).toHaveLength(0)
    const through = caps([...doc.hardwareMarkers, { ...cover, id: 'through' }])
    expect(through.caps).toHaveLength(1)
    const [cap] = through.caps
    const out = new Vector3(0, 1, 0).applyQuaternion(cap.quaternion)
    const beside = new Vector3(1, 0, 0).applyQuaternion(cap.quaternion).multiplyScalar(4.5 * SCALE)
    const from = cap.position.clone().add(beside).addScaledVector(out, 6 * SCALE)
    const [seen] = new Raycaster(from, out.clone().negate()).intersectObject(through.assembledGroup, true).filter(({ object }) => (object as Mesh).isMesh)
    expect(cap.children).toContain(seen.object)
  }, 30_000)
})

const SCALE = 0.02

/** The pouch whose tab snaps on its front, with another kind of closure there. */
function pouchClosedWith(kind: HardwareKind): DocFile {
  const doc = pouchWithTab()
  const part = HARDWARE_PART_DEFAULTS[kind as 'clasp']
  const halves: Record<string, Partial<HardwareMarker>> = { 'snap-a': { half: 'flap', rotationDeg: 90 }, 'snap-b': { half: 'body', rotationDeg: 90 } }
  return { ...doc, hardwareMarkers: doc.hardwareMarkers!.map((marker) => (halves[marker.id] ? { ...marker, ...part, kind, holeDiameterMm: 0, ...halves[marker.id] } : marker)) }
}
const named = (group: Group, name: string) => {
  const found = group.getObjectByName(name)
  if (!found) throw new Error(`no ${name}: ${group.children.map((child) => child.name).join(', ')}`)
  return found
}
const sizeOf = (object: { parent: unknown }) => new Box3().setFromObject(object as Mesh, true).getSize(new Vector3()).divideScalar(SCALE).toArray().sort((a, b) => b - a)

describe('a turn-lock clasp in 3D', () => {
  it('shows a plate of the size bought, and the post through a hole in the leather', () => {
    const { assembledGroup, widest } = drawnClosed(pouchClosedWith('clasp'))
    expect(widest).toBeLessThan(1)
    const plate = named(assembledGroup, 'hardware-clasp-snap-a')
    const [length, width] = sizeOf(plate)
    expect(length).toBeCloseTo(28, 0)
    expect(width).toBeCloseTo(16, 0)
    const post = named(assembledGroup, 'hardware-clasp-snap-b')
    const out = new Vector3(0, 1, 0).transformDirection(post.matrixWorld)
    const base = post.getWorldPosition(new Vector3())
    // Looking in beside the knob, the next thing seen is the base plate and not the tab.
    const { window, knob } = claspSizes(HARDWARE_PART_DEFAULTS.clasp)
    const aside = new Vector3(1, 0, 0).transformDirection(post.matrixWorld).multiplyScalar(((knob.widthMm / 2 + window.lengthMm / 2) / 2 - 0.5) * SCALE)
    const [seen] = new Raycaster(base.clone().add(aside).addScaledVector(out, 1), out.clone().negate())
      .intersectObject(assembledGroup, true).filter(({ object }) => (object as Mesh).isMesh)
    expect(seen.point.clone().sub(base).dot(out) / SCALE).toBeLessThan(0.7)
    // The knob stands above the plate.
    const knobAt = named(assembledGroup, 'clasp-knob').getWorldPosition(new Vector3()).sub(base).dot(out)
    const plateTop = new Box3().setFromObject(plate, true)
    expect(knobAt).toBeGreaterThanOrEqual(Math.max(...[plateTop.min, plateTop.max].map((corner) => corner.clone().sub(base).dot(out))) - 1e-3)
  }, 30_000)

  it('has its knob across the window when shut and along it when undone', () => {
    const turn = (releasedJoinIds: string[]) => named(drawnClosed(pouchClosedWith('clasp'), { releasedJoinIds }).assembledGroup, 'clasp-knob').rotation.y
    expect(turn([])).toBeCloseTo(Math.PI / 2)
    expect(turn(['snap'])).toBe(0)
  }, 30_000)

  it('leaves the ordinary caps off', () => {
    const names = drawnClosed(pouchClosedWith('clasp')).assembledGroup.children.map(({ name }) => name)
    expect(names.filter((name) => name.startsWith('fixing-cap-'))).toHaveLength(4)
  }, 30_000)
})

describe('magnets and trim in 3D', () => {
  it('draws two discs that face each other through the leather', () => {
    const { assembledGroup } = drawnClosed(pouchClosedWith('magnet'))
    const [a, b] = ['hardware-magnet-snap-a', 'hardware-magnet-snap-b'].map((name) => named(assembledGroup, name))
    expect(sizeOf(a)[0]).toBeCloseTo(12, 0)
    const [from, to] = [a, b].map((disc) => disc.getWorldPosition(new Vector3()))
    expect(from.distanceTo(to) / SCALE).toBeLessThan(5)
  }, 30_000)

  it('lays a bar flat on the leather, facing out on either face', () => {
    for (const face of ['front', 'back'] as const) {
      const doc = patchPocket()
      const bar: HardwareMarker = { id: 'bar', layerId: 'layer-1', point: { x: 40, y: 20 }, kind: 'trim', label: 'Metal trim', holeDiameterMm: 0, spacingMm: 0, visible: true, ...HARDWARE_PART_DEFAULTS.trim, face, rotationDeg: 0 }
      const { assembledGroup } = drawnClosed({ ...doc, hardwareMarkers: [bar] })
      const trim = named(assembledGroup, 'hardware-trim-bar') as Mesh
      const [length, width, thick] = sizeOf(trim)
      expect([length, width, thick].map((size) => Math.round(size * 10) / 10)).toEqual([60, 6, 0.8])
      // Every side of it faces outwards, or it would be seen through.
      const box = new Box3().setFromObject(trim, true)
      const middle = box.getCenter(new Vector3())
      const { position, normal } = trim.geometry.attributes
      for (let at = 0; at < position.count; at += 1) {
        const from = new Vector3().fromBufferAttribute(position, at).sub(middle)
        expect(from.dot(new Vector3().fromBufferAttribute(normal, at))).toBeGreaterThan(0)
      }
    }
  }, 30_000)
})

describe('the faces a fixing names', () => {
  const pouch = (change: Partial<DocFile['faceJoins'] extends (infer T)[] | undefined ? T : never>) => {
    const doc = pouchWithTab()
    return drawnClosed({ ...doc, faceJoins: doc.faceJoins!.map((join) => (join.id === 'snap' ? { ...join, ...change } as typeof join : join)) })
  }

  it('says nothing when they are the ones that meet', () => {
    expect(pouch({}).faceJoinGaps.filter(({ meets }) => meets)).toEqual([])
  }, 30_000)

  it('says which ones do when a lined flap is said to close with its hidden side', () => {
    const doc = trifoldWallet()
    const [facing, pocket] = doc.hardwareMarkers!
    const facingJoin = (faceDown: boolean) => drawnClosed({
      ...doc,
      hardwareMarkers: [{ ...facing, point: { x: 191, y: 218 } }, pocket],
      faceJoins: doc.faceJoins!.map((join) => (join.id === 'snap' ? { ...join, pieceId: 'facing', faceDown } : join)),
    }).faceJoinGaps.find(({ joinId }) => joinId === 'snap')!
    expect(facingJoin(true)).toMatchObject({ closed: true })
    expect(facingJoin(true).meets).toBeUndefined()
    const wrong = facingJoin(false)
    expect(wrong).toMatchObject({ closed: true, meets: { side: 'front', faceDown: true } })
  }, 60_000)
})

describe('a closure that misses its other half', () => {
  it('says where on the other piece it comes down, and closes once that is put there', () => {
    const doc = trifoldWallet()
    const shut = (x: number) => drawnClosed({
      ...doc, hardwareMarkers: doc.hardwareMarkers!.map((marker) => (marker.id === 'snap-b' ? { ...marker, point: { ...marker.point, x } } : marker)),
    }).faceJoinGaps.find(({ joinId }) => joinId === 'snap')!
    expect(shut(191).landsAt).toBeUndefined()
    const missed = shut(196)
    expect(missed.closed).toBe(false)
    expect(missed.landsAt!.x).toBeCloseTo(191, 0)
    expect(shut(missed.landsAt!.x).closed).toBe(true)
  }, 60_000)
})

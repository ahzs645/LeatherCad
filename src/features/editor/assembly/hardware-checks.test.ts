import { describe, expect, it } from 'vitest'
import type { DocFile, HardwareMarker } from '../cad/cad-types'
import { HARDWARE_PART_DEFAULTS } from '../ops/hardware-parts'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { patchPocket, pouchWithTab, trifoldWallet } from '../three/face-join-fixtures'
import { buildPieceMeshes } from '../three/piece-mesh'
import { assemblyFixEdit } from './assembly-fixes'
import { resolveFaceJoins } from './face-join-spots'
import { buildHardwareDiagnostics, buildPostTurnDiagnostics, closureFits, placedHardware } from './hardware-checks'

function check(doc: DocFile, thicknessMm = 1.2) {
  const meshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  const joins = resolveFaceJoins(doc.faceJoins!, {
    patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!,
    outlines: new Map(meshes.map((mesh) => [mesh.pieceId, mesh.outer])),
  })
  const scene = { joins, meshes, thicknessMm }
  const placed = placedHardware(doc.hardwareMarkers!, joins, meshes)
  return {
    joins, meshes, placed, fits: closureFits(scene),
    problems: buildHardwareDiagnostics({ ...scene, placed, foldLines: doc.foldLines, layerOf: () => 'layer-1' }),
  }
}

const closedWith = (doc: DocFile, kind: 'clasp' | 'magnet', patches: Partial<HardwareMarker>[] = []): DocFile => ({
  ...doc,
  hardwareMarkers: doc.hardwareMarkers!.map((marker) => {
    const index = ['snap-a', 'snap-b'].indexOf(marker.id)
    return index < 0 ? marker : { ...marker, ...HARDWARE_PART_DEFAULTS[kind], kind, half: index === 0 ? 'flap' : 'body', rotationDeg: 90, holeDiameterMm: 0, ...patches[index] }
  }),
})
/** The pouch with its tab made long enough past the clasp. */
const pouch = () => {
  const doc = pouchWithTab()
  return { ...doc, hardwareMarkers: doc.hardwareMarkers!.map((marker) => (marker.id === 'snap-a' ? { ...marker, point: { ...marker.point, y: 72 } } : marker)) }
}
const codes = ({ problems }: ReturnType<typeof check>) => problems.map(({ code }) => code)

describe('leather in a closure', () => {
  it('counts one layer for a tab alone', () => {
    expect(check(closedWith(pouch(), 'clasp')).fits).toMatchObject([{ kind: 'clasp', layers: 1, leatherMm: 1.2, allowedMm: 2.5, fits: true }])
    expect(codes(check(closedWith(pouch(), 'clasp')))).toEqual([])
  })

  it('counts the facing under the flap as well, and says when the post is too short', () => {
    const wallet = closedWith(trifoldWallet(), 'clasp')
    expect(check(wallet).fits[0]).toMatchObject({ layers: 2, fits: true })
    const thick = check(wallet, 1.5)
    expect(thick.fits[0]).toMatchObject({ layers: 2, leatherMm: 3, fits: false })
    expect(thick.problems.find(({ code }) => code === 'hardware.leather')?.message).toContain('2.5 mm')
  })

  it('counts what lies between two magnets by the face each is let into', () => {
    // The tab lies on its back, and the pouch takes it on its front.
    const layers = (mine: 'front' | 'back', theirs: 'front' | 'back') =>
      check(closedWith(pouch(), 'magnet', [{ face: mine }, { face: theirs }])).fits[0].layers
    expect(layers('back', 'front')).toBe(0)
    expect(layers('back', 'back')).toBe(1)
    expect(layers('front', 'back')).toBe(2)
  })

  it('says so past 3 mm, and gives no force', () => {
    const far = check(closedWith(pouch(), 'magnet', [{ face: 'front' }, { face: 'back' }]), 1.8)
    expect(far.fits[0]).toMatchObject({ fits: false })
    expect(far.problems[0].message).toMatch(/3\.6 mm of leather lies between the magnets \(2 layers\)/)
    expect(codes(check(closedWith(pouch(), 'magnet', [{ face: 'front' }, { face: 'back' }]), 1.5))).toEqual([])
  })
})

describe('halves that do not go together', () => {
  it('names two of the same half, two sizes and two kinds', () => {
    expect(codes(check(closedWith(pouch(), 'clasp', [{}, { half: 'flap' }])))).toEqual(['hardware.halves'])
    expect(codes(check(closedWith(pouch(), 'clasp', [{}, { lengthMm: 38, widthMm: 22 }])))).toContain('hardware.size')
    expect(codes(check(closedWith(pouch(), 'clasp', [{}, { kind: 'snap' }])))).toEqual(['hardware.kinds'])
  })

  it('says when metal reaches past the edge or over a fold', () => {
    // 16 mm wide on a tab of 24 is fine lengthways; across it, 28 is not.
    expect(codes(check(closedWith(pouch(), 'clasp', [{ rotationDeg: 0 }])))).toEqual(['hardware.over_edge'])
    const doc = pouch()
    const bar: HardwareMarker = { ...doc.hardwareMarkers[0], id: 'bar', kind: 'trim', point: { x: 20, y: 100 }, ...HARDWARE_PART_DEFAULTS.trim, rotationDeg: 90 }
    expect(codes(check({ ...doc, hardwareMarkers: [...doc.hardwareMarkers, bar] }))).toEqual(['hardware.over_fold'])
    expect(codes(check({ ...doc, hardwareMarkers: [...doc.hardwareMarkers, { ...bar, point: { x: 60, y: 90 }, rotationDeg: 0 }] }))).toEqual([])
  })
})

describe('a window under a lining', () => {
  it('asks for it in the facing too, and cuts it in the right place', () => {
    const wallet = closedWith(trifoldWallet(), 'clasp', [{ rotationDeg: 20 }])
    const issue = check(wallet).problems.find(({ code }) => code === 'hardware.lining')!
    expect(issue.message).toContain('Flap facing')
    const edit = assemblyFixEdit(issue, 'cut-lining-window')!
    const markers = edit.target === 'hardware' ? edit.update(wallet.hardwareMarkers!) : []
    const added = markers.at(-1)!
    expect(added).toMatchObject({ kind: 'clasp', half: 'lining', lengthMm: 28 })
    const after = check({ ...wallet, hardwareMarkers: markers })
    expect(codes(after)).not.toContain('hardware.lining')
    expect(after.placed.find(({ marker }) => marker.id === added.id)?.pieceId).toBe('facing')
  })

  it('does not count a pocket beside the clasp', () => {
    const doc = patchPocket()
    const plate: HardwareMarker = { id: 'plate', layerId: 'layer-1', point: { x: 30, y: 25 }, kind: 'clasp', label: 'Clasp', holeDiameterMm: 0, spacingMm: 0, visible: true, ...HARDWARE_PART_DEFAULTS.clasp }
    expect(codes(check({ ...doc, hardwareMarkers: [plate] }))).toEqual([])
    expect(codes(check({ ...doc, hardwareMarkers: [{ ...plate, point: { x: 100, y: 90 } }] }))).toEqual(['hardware.lining'])
  })
})

describe('a plate between two layers', () => {
  const wallet = trifoldWallet()
  const plate: HardwareMarker = { ...wallet.hardwareMarkers![0], id: 'plate', kind: 'plate', label: 'Hidden plate', holeDiameterMm: 0, point: { x: 51, y: 14 }, ...HARDWARE_PART_DEFAULTS.plate, lengthMm: 40 }
  const said = (patch: Partial<HardwareMarker>) => codes(check({ ...wallet, hardwareMarkers: [...wallet.hardwareMarkers!, { ...plate, ...patch }] })).filter((code) => code.startsWith('hardware.plate'))

  it('is fine under the facing, and shows on the side nothing covers', () => {
    expect(said({})).toEqual([])
    expect(said({ face: 'front' })).toEqual(['hardware.plate_open'])
  })

  it('may not lie where the needle goes, on its own piece or on what covers it', () => {
    const { joins, meshes, placed } = check({ ...wallet, hardwareMarkers: [plate] })
    const at = (x: number, y: number) => buildHardwareDiagnostics({ joins, meshes, thicknessMm: 1.2, placed, foldLines: [], stitchHoles: [{ point: { x, y } }], layerOf: () => undefined }).map(({ code }) => code)
    expect(at(51, 19)).toEqual(['hardware.plate_stitches'])
    expect(at(191, 219)).toEqual(['hardware.plate_stitches'])
    expect(at(51, 23)).toEqual([])
  })
})

describe('a post across its window', () => {
  const { joins } = check(closedWith(pouch(), 'clasp'))
  const say = (postRotationDeg: number, closed = true) =>
    buildPostTurnDiagnostics(joins, [{ seamId: 'snap', name: 'Snap', gapMm: 0, swappedGapMm: 0, closed, onFace: true, postRotationDeg }])

  it('says how far off, and turns it', () => {
    const [issue] = say(0)
    expect(issue.message).toContain('90°')
    const edit = assemblyFixEdit(issue, 'turn-post')!
    const turned = edit.target === 'hardware' ? edit.update(joins.find(({ id }) => id === 'snap')!.markers!) : []
    expect(turned.map(({ rotationDeg }) => rotationDeg)).toEqual([90, 0])
  })

  it('takes half a turn for none, and says nothing of an open flap', () => {
    expect(say(90)).toEqual([])
    expect(say(-90)).toEqual([])
    expect(say(0, false)).toEqual([])
  })
})

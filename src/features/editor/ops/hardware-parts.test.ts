import { describe, expect, it } from 'vitest'
import type { FaceJoin, HardwareKind, HardwareMarker } from '../cad/cad-types'
import { parseHardwareMarker } from '../editor-parsers'
import { updateMarker } from './hardware-ops'
import { claspSizes, HARDWARE_PART_DEFAULTS, HARDWARE_SIZES, hardwareShapes, isPart, kindPatch, movedMarker, windowOf } from './hardware-parts'
import { joinTouching } from './cutter-plan'

const marker = (kind: HardwareKind, patch: Partial<HardwareMarker> = {}): HardwareMarker => ({
  id: 'm', layerId: 'a', point: { x: 50, y: 40 }, kind, label: 'mine', holeDiameterMm: isPart(kind) ? 0 : 3, spacingMm: 0, visible: true,
  ...(isPart(kind) ? HARDWARE_PART_DEFAULTS[kind] : {}), ...patch,
})
const TYPES = { cut: 'cut', mark: 'mark' }

describe('what a part does to the leather', () => {
  it('cuts one closed window and four slits for the plate, and only marks the plate', () => {
    const { cuts, marks } = hardwareShapes(marker('clasp'), TYPES)
    const runs = joinTouching(cuts)
    expect(runs.filter(({ closed }) => closed)).toHaveLength(1)
    expect(runs.filter(({ closed }) => !closed)).toHaveLength(4)
    expect(joinTouching(marks)).toMatchObject([{ closed: true }])
    expect(cuts.every(({ lineTypeId }) => lineTypeId === 'cut') && marks.every(({ lineTypeId }) => lineTypeId === 'mark')).toBe(true)
  })

  it('cuts two slits for the post, and the window alone needs no plate on a lining', () => {
    const post = hardwareShapes(marker('clasp', { half: 'body' }), TYPES)
    expect(post.cuts.map(({ type }) => type)).toEqual(['line', 'line'])
    expect(post.marks.length).toBeGreaterThan(0)
    expect(windowOf(marker('clasp', { half: 'body' }))).toBeNull()
    expect(hardwareShapes(marker('clasp', { half: 'lining' }), TYPES).marks).toEqual([])
  })

  it('never cuts for a magnet or a trim', () => {
    expect(hardwareShapes(marker('magnet'), TYPES)).toMatchObject({ cuts: [], marks: [{ type: 'ellipse', radiusX: 6 }] })
    expect(hardwareShapes(marker('trim'), TYPES)).toMatchObject({ cuts: [] })
  })

  it('keeps the hole of a rivet as it was', () => {
    expect(hardwareShapes(marker('rivet'), TYPES)).toMatchObject({ cuts: [{ id: 'hardware-hole-m', type: 'ellipse', radiusX: 1.5 }], marks: [] })
  })

  it('lets every size sold through its own window, and stops at the plate when turned', () => {
    for (const size of HARDWARE_SIZES.clasp) {
      const { window, base, knob, plateProngs } = claspSizes(size)
      expect(knob.lengthMm).toBeLessThan(window.lengthMm)
      expect(knob.widthMm).toBeLessThan(window.widthMm)
      expect(knob.lengthMm).toBeGreaterThan(window.widthMm)
      expect(base.lengthMm).toBeLessThan(window.lengthMm)
      // The slits are under the plate and clear of the window.
      expect(plateProngs.x).toBeGreaterThan(window.lengthMm / 2 + 1)
      expect(plateProngs.x).toBeLessThan(size.lengthMm / 2 - 1)
    }
  })

  it('turns the outline with the marker', () => {
    const [first] = hardwareShapes(marker('trim', { rotationDeg: 90 }), TYPES).marks
    expect(first.type === 'line' && [first.start, first.end].map(({ x, y }) => [Math.round(x), Math.round(y)])).toEqual([[53, 10], [53, 70]])
  })

  it('goes along when its piece is turned or mirrored', () => {
    const start = marker('clasp', { rotationDeg: 30 })
    expect(movedMarker(start, ({ x, y }) => ({ x: -y, y: x }))).toMatchObject({ point: { x: -40, y: 50 }, rotationDeg: 120 })
    expect(movedMarker(start, ({ x, y }) => ({ x: -x, y })).rotationDeg).toBeCloseTo(150)
    expect(movedMarker(marker('rivet'), (point) => point)).not.toHaveProperty('rotationDeg')
  })
})

describe('in a file', () => {
  it('comes back as it was saved', () => {
    for (const kind of ['clasp', 'magnet', 'trim'] as const) {
      const saved = marker(kind, { rotationDeg: 33, half: 'body', face: 'back' })
      expect(parseHardwareMarker(JSON.parse(JSON.stringify(saved)))).toMatchObject(saved)
    }
  })

  it('leaves the markers of old files as they were', () => {
    const old = marker('snap')
    expect(Object.keys(parseHardwareMarker(old)!).filter((key) => !(key in old) && key !== 'groupId' && key !== 'notes')).toEqual([])
  })

  it('puts nonsense right', () => {
    expect(parseHardwareMarker({ ...marker('clasp'), lengthMm: -5, widthMm: 'wide', half: 'both', rotationDeg: null })).toMatchObject({ lengthMm: 2, widthMm: 16, half: 'flap', rotationDeg: 0 })
  })
})

describe('changing a marker', () => {
  const join: FaceJoin = { id: 'j', kind: 'fixing', pieceId: 'p', ontoPieceId: 'q', side: 'front', markerId: 'm', ontoMarkerId: 'n' }
  const pair = [marker('clasp'), marker('clasp', { id: 'n', half: 'body', rotationDeg: 90 })]

  it('gives the other half the same size, but not the turn', () => {
    expect(updateMarker(pair, [join], 'm', { lengthMm: 38, widthMm: 22, rotationDeg: 10 })[1]).toMatchObject({ lengthMm: 38, widthMm: 22, rotationDeg: 90, half: 'body' })
  })

  it('swaps the halves over together', () => {
    expect(updateMarker(pair, [join], 'm', { half: 'body' }).map(({ half }) => half)).toEqual(['body', 'flap'])
  })

  it('makes both halves a magnet, one of each', () => {
    const changed = updateMarker(pair, [join], 'n', { kind: 'magnet' })
    expect(changed.map(({ kind }) => kind)).toEqual(['magnet', 'magnet'])
    expect(new Set(changed.map(({ half }) => half)).size).toBe(2)
  })

  it('drops the sizes and gets a hole again as a snap', () => {
    const snap = { ...marker('clasp'), ...kindPatch('snap', marker('clasp')) }
    expect(snap.holeDiameterMm).toBeGreaterThan(0)
    expect(JSON.parse(JSON.stringify(snap))).not.toHaveProperty('lengthMm')
  })

  it('leaves the mate of a rivet alone, as before', () => {
    const rivets = [marker('rivet'), marker('rivet', { id: 'n' })]
    expect(updateMarker(rivets, [join], 'm', { holeDiameterMm: 5 })[1]).toBe(rivets[1])
  })
})

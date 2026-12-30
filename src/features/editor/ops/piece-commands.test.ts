import { describe, expect, it } from 'vitest'

import type { LineShape, LineType, PatternPiece, Point, StitchHole } from '../cad/cad-types'
import { normalizeInterfacePreferences, type InterfacePreferences } from './interface-preferences'
import type { PieceDocument } from './piece-outline'
import { POINTING_COMMANDS, type PointingAim, type PointingCommand, type PointingPick } from './pointing-commands'

const base = { layerId: 'layer', lineTypeId: 'cut' }
const corners = [[0, 0], [200, 0], [200, 100], [0, 100]]
const sides = corners.map(([x, y], index): LineShape => {
  const [endX, endY] = corners[(index + 1) % 4]
  return { id: `side-${index}`, type: 'line', ...base, start: { x, y }, end: { x: endX, y: endY } }
})
const piece: PatternPiece = { id: 'panel', name: 'Panel', boundaryShapeId: 'side-0', internalShapeIds: [], layerId: 'layer', quantity: 1, onFold: false, orientation: 'any', allowFlip: true, includeInLayout: true, locked: false }
const document = (more: Partial<PieceDocument> = {}): PieceDocument => ({
  shapes: sides, lineTypes: [{ id: 'cut', role: 'cut' }] as LineType[], foldLines: [], stitchHoles: [], patternPieces: [piece], seamConnections: [], pieceInterfaces: [],
  pieceNotches: [], piecePlacementLabels: [], seamAllowances: [], hardwareMarkers: [], dimensionLines: [], ...more,
})
function aim(command: PointingCommand, doc: PieceDocument, point: Point | null, picks: PointingPick[] = [], preferences: Partial<InterfacePreferences> = {}, locked: string[] = []): PointingAim {
  return POINTING_COMMANDS[command]({
    shapes: doc.shapes, editable: doc.shapes, foldLines: doc.foldLines, stitchHoles: doc.stitchHoles, workspace: { document: doc, lockedIds: new Set(locked) },
    selectedShapeIds: [], picks, point, snapped: point, reachMm: 8, ...base, preferences: normalizeInterfacePreferences(preferences),
  })
}
const spread = normalizeInterfacePreferences(null).spread

describe('slash and spread by pointing', () => {
  it('takes the turning point, then opens the edge across from it', () => {
    const first = aim('spread', document(), { x: 97, y: 102 })
    // Settles on the middle of the edge.
    expect(first.pick).toEqual({ point: { x: 100, y: 100 }, shapeId: 'side-0' })
    const second = aim('spread', document(), { x: 98, y: 2 }, [first.pick!])
    expect(second.message).toBe('Open 10 mm (5.7°): edge 200 mm becomes 210 mm')
    const { before, after } = second.change!.document!
    expect(before.shapes).toBe(sides)
    expect(after.shapes.length).toBe(7)
    expect(second.preview).toEqual(after.shapes.filter((shape) => !sides.includes(shape as LineShape)))
  })

  it('can turn about a stitch hole', () => {
    const hole: StitchHole = { id: 'h', shapeId: 'side-0', point: { x: 60, y: 90 }, angleDeg: 0, holeType: 'round', sequence: 0 }
    expect(aim('spread', document({ stitchHoles: [hole] }), { x: 61, y: 91 }).pick).toEqual({ point: { x: 60, y: 90 }, shapeId: 'side-0' })
  })

  it('lets the pointer set the opening after a third point', () => {
    const preferences = { spread: { ...spread, by: 'pointer' as const } }
    const pivot = { point: { x: 80, y: 100 }, shapeId: 'side-0' }
    const second = aim('spread', document(), { x: 80, y: 1 }, [pivot], preferences)
    expect(second.pick?.point).toEqual({ x: 80, y: 0 })
    expect(second.change).toBeUndefined()
    // The left side is smaller and moves, so pulling left opens.
    expect(aim('spread', document(), { x: 68, y: 0 }, [pivot, second.pick!], preferences).message).toContain('Open 12 mm')
    expect(aim('spread', document(), { x: 86, y: 0 }, [pivot, second.pick!], preferences).message).toContain('Close 6 mm')
  })

  it('leaves a locked piece alone and says so', () => {
    const aimed = aim('spread', document(), { x: 80, y: 0 }, [{ point: { x: 80, y: 100 }, shapeId: 'side-0' }], {}, ['side-3'])
    expect(aimed).toMatchObject({ message: expect.stringContaining('locked') as string })
    expect(aimed.change).toBeUndefined()
  })
})

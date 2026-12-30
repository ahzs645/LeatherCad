import { describe, expect, it } from 'vitest'
import type { DocFile, Point, SeamConnection, StitchHole } from '../../cad/cad-types'
import { flapWallet } from '../../three/face-join-fixtures'
import { layByHoles } from './lay-by-holes'

/** Holes 4 mm apart round three sides of a box, 3 mm in from its edge, as the import leaves them: on the cut line. */
function holesRound(id: string, x: number, width: number, depth: number, y = 0, floorAt = 3): StitchHole[] {
  const [left, right] = [x + 3, x + width - 3]
  const down = Array.from({ length: Math.floor((depth - 6) / 4) + 1 }, (_, index) => index * 4 + 3)
  const across = Array.from({ length: Math.floor((right - left) / 4) }, (_, index) => left + (index + 1) * 4).filter((at) => at < right)
  const level = (at: number) => y + (floorAt === 3 ? at : depth - at)
  const points: Point[] = [
    ...[...down].reverse().map((at) => ({ x: left, y: level(at) })), ...across.map((at) => ({ x: at, y: level(3) })), ...down.map((at) => ({ x: right, y: level(at) })),
  ]
  return points.map((point, sequence): StitchHole => ({ id: `${id}-${sequence}`, shapeId: `${id}-0`, chainId: `${id}-holes`, point, angleDeg: 0, holeType: 'round', sequence }))
}

function imported(stitchHoles: StitchHole[], seamConnections: SeamConnection[] = []): DocFile {
  const doc = flapWallet()
  return { ...doc, objects: doc.objects.filter(({ id }) => !/near|far/.test(id)), faceJoins: [], hardwareMarkers: [], stitchHoles, seamConnections }
}

describe('laying the pieces of an imported pattern on each other', () => {
  const holes = [...holesRound('body', 0, 100, 60), ...holesRound('pocket', 280, 100, 60)]

  it('joins a pocket to the panel whose holes match, and leaves the others alone', () => {
    const { doc, laidPieceIds } = layByHoles(imported(holes))
    expect(laidPieceIds.sort()).toEqual(['body', 'pocket'])
    expect(doc.faceJoins).toMatchObject([{ kind: 'sewn', pieceId: 'pocket', ontoPieceId: 'body' }])
  })

  it('draws a stitch line for every straight run of holes and moves the holes onto it', () => {
    const { doc } = layByHoles(imported(holes))
    const lines = doc.objects.filter(({ id }) => id.startsWith('pocket-holes-stitch'))
    expect(lines).toHaveLength(3)
    expect(new Set(doc.stitchHoles!.map(({ shapeId }) => shapeId)).has('pocket-0')).toBe(false)
    expect(doc.stitchHoles!.map(({ point }) => point)).toEqual(holes.map(({ point }) => point))
  })

  it('takes out the edge seam between two pieces that lie on each other', () => {
    const side = (pieceId: string) => ({ pieceId, edgeIndex: 0, t0: 0, t1: 1 })
    const seam = (id: string, from: string, to: string) => ({ id, kind: 'sewn', from: side(from), to: side(to) }) as SeamConnection
    const { doc } = layByHoles(imported(holes, [seam('a', 'pocket', 'body'), seam('b', 'panel', 'flap')]))
    expect(doc.seamConnections?.map(({ id }) => id)).toEqual(['b'])
  })
})

import { describe, expect, it } from 'vitest'
import type { DocFile, PocketContent } from '../cad/cad-types'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { trifoldWallet } from '../three/face-join-fixtures'
import { buildPieceMeshes } from '../three/piece-mesh'
import { whatFits } from './what-fits'

function filled(doc: DocFile, contents: PocketContent[]) {
  const pieceMeshes = buildPieceMeshes(doc.patternPieces!, resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId)
  return whatFits({
    patternPieces: doc.patternPieces!, pieceMeshes, shapes: doc.objects, stitchHoles: doc.stitchHoles ?? [], foldLines: doc.foldLines, piecePlacements3d: [],
    seamConnections: doc.seamConnections!, faceJoins: doc.faceJoins!, thicknessMm: 1.2, contents,
    resolvedJoins: resolveFaceJoins(doc.faceJoins!, {
      patternPieces: doc.patternPieces!, shapes: doc.objects, hardwareMarkers: doc.hardwareMarkers!, outlines: new Map(pieceMeshes.map((mesh) => [mesh.pieceId, mesh.outer])),
    }),
  })
}

describe('what a wallet holds and still closes', () => {
  const bills = (count: number): PocketContent => ({ pocketId: 'divider seam', itemId: 'usd', count })
  const cards = (count: number): PocketContent => ({ pocketId: 'pocket sides', itemId: 'card', count })

  it('has the air of each spine, less the leather between', () => {
    const { closing, heightsMm } = filled(trifoldWallet(90), [])
    const airOf = (first: string) => closing.rooms.find(({ spine }) => spine?.foldNames.includes(first))!
    // 10 wide, less half a layer on each side, the divider and the coin pocket.
    expect(airOf('spine-3')).toMatchObject({ spine: { widthMm: 10 }, filledMm: 0 })
    expect(airOf('spine-3').airMm).toBeCloseTo(10 - 3 * 1.2, 1)
    // 14 wide, less those, the front panel, the card pocket and the facing.
    expect(airOf('spine-1').airMm).toBeCloseTo(14 - 6 * 1.2, 1)
    expect(closing.verdict).toBe('flat')
    expect([...heightsMm.values()].map((height) => Number(height.toFixed(1))).sort()).toEqual([1.2, 1.2, 2.4])
  })

  it('counts bills in both and cards only under the flap', () => {
    const { closing } = filled(trifoldWallet(90), [bills(10), cards(4)])
    const fillOf = (first: string) => closing.rooms.find(({ spine }) => spine?.foldNames.includes(first))!.filledMm
    expect(fillOf('spine-3')).toBeCloseTo(3, 6)
    expect(fillOf('spine-1')).toBeCloseTo(3 + 4 * 0.76, 6)
    expect(closing.verdict).toBe('flat')
  })

  it('bulges and then stays open as more goes in, and says which strip is too narrow', () => {
    const some = filled(trifoldWallet(90), [bills(10), cards(7)]).closing
    expect(some.verdict).toBe('bulges')
    expect(some.rooms[0].spine?.foldNames).toEqual(expect.arrayContaining(['spine-1', 'spine-2']))
    expect(filled(trifoldWallet(90), [bills(40)]).closing.verdict).toBe('open')
  })
})

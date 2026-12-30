import { expect, it } from 'vitest'
import type { PatternPiece } from '../cad/cad-types'
import { parsePatternPiece } from '../editor-parsers'
import { edgeColor, edgeKind, sharedEdge, withEdge } from './edge-finish'

it('keeps the colour and the sealer while an edge is raw', () => {
  const painted = withEdge(withEdge(undefined, { kind: 'paint' }), { color: '#a02424', sealer: 'wax' })
  const raw = withEdge(painted, { kind: 'raw' })
  expect(edgeKind(raw)).toBe('raw')
  expect(withEdge(raw, { kind: 'paint' })).toEqual(painted)
})

it('gives paint a colour always and a burnished edge only when dyed', () => {
  expect(edgeColor({ enabled: true, style: 'paint' })).toMatch(/^#/)
  expect(edgeColor({ enabled: true, style: 'burnish' })).toBeNull()
  expect(edgeColor({ enabled: true, style: 'burnish', color: '#1b1917' })).toBe('#1b1917')
})

it('knows whether pieces share a finish', () => {
  const piece = (edgeFinish?: PatternPiece['edgeFinish']) => ({ id: 'p', edgeFinish }) as PatternPiece
  const wax = { enabled: true, style: 'burnish', sealer: 'wax' } as const
  expect(sharedEdge([piece(), piece({ enabled: false, style: 'paint' })])).toMatchObject({ enabled: false })
  expect(sharedEdge([piece(wax), piece({ ...wax })])).toEqual(wax)
  expect(sharedEdge([piece(wax), piece({ ...wax, sealer: 'gum' })])).toBeNull()
})

it('is read back from a file, without what is not known', () => {
  const read = (edgeFinish: object) => parsePatternPiece({ id: 'p', name: 'P', boundaryShapeId: 'b', internalShapeIds: [], layerId: 'l', edgeFinish })?.edgeFinish
  expect(read({ enabled: true, style: 'burnish', color: '#1b1917', sealer: 'gum' })).toEqual({ enabled: true, style: 'burnish', color: '#1b1917', sealer: 'gum' })
  expect(read({ enabled: true, style: 'paint', color: '#1b1917', sealer: 'tar' })).toEqual({ enabled: true, style: 'paint', color: '#1b1917' })
})

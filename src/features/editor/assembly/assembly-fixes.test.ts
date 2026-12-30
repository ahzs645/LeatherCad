import { describe, expect, it } from 'vitest'
import type { FaceJoin, FoldLine, HardwareMarker, Layer, PatternPiece, SeamConnection } from '../cad/cad-types'
import type { PieceMeshData } from '../three/piece-mesh'
import { buildPieceMeshes } from '../three/piece-mesh'
import { SEAMED_PATTERN_PRESETS } from '../data/seamed-sample-patterns'
import { resolvePatternPieceChains } from '../ops/pattern-piece-ops'
import { buildAssemblyDiagnostics } from './assembly-diagnostics'
import { assemblyFixEdit } from './assembly-fixes'

const { doc } = SEAMED_PATTERN_PRESETS.find((entry) => entry.id === 'card-case')!
type State = { seams: SeamConnection[]; folds: FoldLine[]; pieces: PatternPiece[]; layers: Layer[]; hardware: HardwareMarker[]; faceJoins: FaceJoin[]; meshes: PieceMeshData[] }
const start: State = {
  seams: doc.seamConnections ?? [],
  folds: [],
  pieces: doc.patternPieces ?? [],
  layers: doc.layers,
  hardware: [],
  faceJoins: [],
  meshes: buildPieceMeshes(doc.patternPieces ?? [], resolvePatternPieceChains(doc.objects, doc.lineTypes).byShapeId),
}
const diagnose = (state: State) => buildAssemblyDiagnostics({
  patternPieces: state.pieces,
  pieceMeshes: state.meshes,
  seamConnections: state.seams,
  foldLines: state.folds,
  layers: state.layers,
  fallbackThicknessMm: 2,
})
const fold = (id: string, y: number, radiusMm?: number): FoldLine => ({
  id, name: id, start: { x: -115, y }, end: { x: -15, y }, angleDeg: 0, maxAngleDeg: 180, direction: 'mountain', radiusMm,
})

const broken: Record<string, State> = {
  'seam.duplicate_connection': { ...start, seams: [...start.seams, { ...start.seams[0], id: 'again' }] },
  'piece.edge.invalid_ref': {
    ...start,
    seams: [...start.seams, {
      id: 'stale',
      kind: 'sewn',
      from: { pieceId: start.pieces[0].id, edgeIndex: 99 },
      to: { pieceId: start.pieces[1].id, edgeIndex: 0 },
    }],
  },
  'fold.radius_too_small': { ...start, folds: [fold('tight', 0, 1)] },
  'fold.on_cut_boundary': { ...start, folds: [fold('edge', -35)] },
  'layer.stack_missing': {
    ...start,
    layers: start.layers.map((layer) => ({ ...layer, stackLevel: 0 })),
    meshes: [start.meshes[0], { ...start.meshes[1], bounds: start.meshes[0].bounds }],
  },
}

describe('assembly fixes', () => {
  it('starts from a pattern with nothing wrong', () => {
    expect(diagnose(start)).toEqual([])
  })

  for (const [code, state] of Object.entries(broken)) {
    it(`points at ${code} on the pattern, and its fix clears it`, () => {
      const issue = diagnose(state).find((entry) => entry.code === code)!
      expect(issue.locations?.length).toBeGreaterThan(0)
      const edit = assemblyFixEdit(issue, issue.suggestedFixes![0].action)!
      const update = edit.update as (previous: unknown[]) => never[]
      const fixed = { ...state, [edit.target]: update(state[edit.target]) }
      expect(diagnose(fixed).filter((entry) => entry.code === code)).toEqual([])
      // Only the faulty entry is touched.
      expect(fixed.seams.slice(0, start.seams.length)).toEqual(start.seams)
    })
  }

  it('numbers layers without upsetting the order they already had', () => {
    const layers = ['a', 'b', 'c'].map((id, index) => ({ ...start.layers[0], id, stackLevel: [1, 0, 1][index] }))
    const edit = assemblyFixEdit(diagnose(broken['layer.stack_missing'])[0], 'assign-layer-order')!
    expect(edit.target === 'layers' && edit.update(layers).map((layer) => layer.stackLevel)).toEqual([1, 0, 2])
  })
})

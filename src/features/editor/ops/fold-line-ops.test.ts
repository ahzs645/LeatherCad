import { expect, it } from 'vitest'
import { buildFoldAssemblyDiagnostics } from '../assembly/assembly-diagnostics'
import type { FoldLine } from '../cad/cad-types'
import { executeToolPointerDown } from '../tools/tool-executor'
import type { ToolRuntime } from '../tools/tool-types'
import { foldsForLeather, newFoldBend } from './fold-line-ops'

const fold = (id: string, thicknessMm: number, radiusMm: number): FoldLine => ({
  id, name: id, start: { x: 0, y: 0 }, end: { x: 50, y: 0 }, angleDeg: 0, maxAngleDeg: 180, thicknessMm, radiusMm,
})
const warnings = (foldLines: FoldLine[]) => buildFoldAssemblyDiagnostics({ foldLines, pieceMeshes: [], fallbackThicknessMm: 1 }).filter(({ code }) => code === 'fold.radius_too_small')

it('starts a fold as thick as the leather, and never too tight for it', () => {
  expect(newFoldBend(1.2)).toEqual({ thicknessMm: 1.2, radiusMm: 1.8 })
  for (let hundredths = 20; hundredths <= 2000; hundredths += 1) {
    const { thicknessMm, radiusMm } = newFoldBend(hundredths / 100)
    expect(warnings([fold('new', thicknessMm, radiusMm)])).toEqual([])
  }
  expect(warnings([fold('tight', 1.2, 1.7)])).toHaveLength(1)
})

it('draws a fold in the leather that is set', () => {
  let folds: FoldLine[] = []
  let draftPoints: ToolRuntime['draftPoints'] = []
  const runtime = () => ({
    draftPoints, leatherMm: 1.2, setStatus: () => undefined, clearDraft: () => { draftPoints = [] },
    setDraftPoints: (points: ToolRuntime['draftPoints']) => { draftPoints = points },
    setFoldLines: (update: (previous: FoldLine[]) => FoldLine[]) => { folds = update(folds) },
    toolSession: { setReferencePoint: () => undefined },
  }) as unknown as ToolRuntime
  executeToolPointerDown('fold', { x: 0, y: 0 }, runtime())
  executeToolPointerDown('fold', { x: 40, y: 0 }, runtime())
  expect(folds).toHaveLength(1)
  expect(folds[0]).toMatchObject({ thicknessMm: 1.2, radiusMm: 1.8 })
  expect(warnings(folds)).toEqual([])
})

it('takes folds along with the leather, but not what was set by hand', () => {
  const folds = [fold('new', 1.8, 2.7), fold('own radius', 1.8, 4), fold('own thickness', 1, 2.7), fold('old file', 1.6, 1.2)]
  expect(foldsForLeather(folds, 1.8, 1.2)).toEqual([
    { id: 'new', patch: { thicknessMm: 1.2, radiusMm: 1.8 } },
    { id: 'own radius', patch: { thicknessMm: 1.2 } },
  ])
  expect(foldsForLeather(folds, 1.8, 1.8)).toEqual([])
})

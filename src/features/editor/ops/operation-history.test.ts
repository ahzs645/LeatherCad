import { describe, it, expect } from 'vitest'
import {
  createOperationHistory,
  pushOperation,
  compressLastOps,
  undoOperation,
  redoOperation,
  getUndoLabels,
  getRedoLabels,
  applyOperationForward,
  applyOperationReverse,
  type AddShapesOp,
  type MoveShapesOp,
} from './operation-history'
import type { EditorSnapshot } from '../editor-types'
import { DEFAULT_THREE_PREVIEW_SETTINGS } from '../editor-constants'
import type { CubicShape, EllipseShape } from '../cad/cad-types'

function makeSnapshot(shapes: { id: string }[] = []): EditorSnapshot {
  return {
    layers: [{ id: 'l1', name: 'Layer 1', visible: true, locked: false }],
    activeLayerId: 'l1',
    sketchGroups: [],
    activeSketchGroupId: null,
    lineTypes: [],
    activeLineTypeId: 'lt1',
    shapes: shapes.map((s) => ({
      id: s.id,
      type: 'line' as const,
      layerId: 'l1',
      lineTypeId: 'lt1',
      start: { x: 0, y: 0 },
      end: { x: 10, y: 10 },
    })),
    foldLines: [],
    stitchHoles: [],
    constraints: [],
    patternPieces: [],
    pieceInterfaces: [],
    assemblyConnections: [],
    pieceGrainlines: [],
    pieceLabels: [],
    piecePlacementLabels: [],
    piecePlacements3d: [],
    seamConnections: [],
    faceJoins: [],
    seamAllowances: [],
    pieceNotches: [],
    hardwareMarkers: [],
    dimensionLines: [],
    snapSettings: { enabled: false, grid: false, gridStep: 5, endpoints: true, midpoints: false, quarterPoints: false, guides: false, hardware: false },
    showAnnotations: true,
    tracingOverlays: [],
    backdrops: [],
    projectMemo: '',
    stitchAlwaysShapeIds: [],
    stitchThreadColor: '#ffffff',
    threePreviewSettings: DEFAULT_THREE_PREVIEW_SETTINGS,
    avatars: [],
    threeTextureSource: null,
    threeTextureShapeIds: [],
    leatherImageFills: [],
    activeLeatherImageFillId: null,
    showCanvasRuler: true,
    showDimensions: true,
    layerColorOverrides: {},
    frontLayerColor: '#3b82f6',
    backLayerColor: '#ef4444',
  }
}

describe('createOperationHistory', () => {
  it('creates empty history', () => {
    const h = createOperationHistory()
    expect(h.past).toHaveLength(0)
    expect(h.future).toHaveLength(0)
    expect(h.maxOps).toBe(500)
  })
})

describe('native curve operation history', () => {
  it('moves and undoes native controls/ellipse centers without flattening or losing style metadata', () => {
    const cubic: CubicShape = { id: 'cubic', type: 'cubic', layerId: 'l1', lineTypeId: 'lt1', start: { x: 0, y: 0 }, control1: { x: 5, y: 20 }, control2: { x: 30, y: -10 }, end: { x: 40, y: 0 }, opacity: 0.5, locked: true }
    const ellipse: EllipseShape = { id: 'ellipse', type: 'ellipse', layerId: 'l1', lineTypeId: 'lt1', center: { x: 80, y: 20 }, radiusX: 20, radiusY: 8, rotationDeg: 30, startAngleDeg: 0, sweepDeg: 360, strokeWidthOverride: 0.35 }
    const snapshot = { ...makeSnapshot(), shapes: [cubic, ellipse] }
    const op: MoveShapesOp = { type: 'move-shapes', label: 'Move curves', shapeIds: ['cubic', 'ellipse'], dx: 12, dy: -3 }
    const changed = applyOperationForward(snapshot, op)
    const changedCubic = changed.shapes[0]
    if (changedCubic.type !== 'cubic') throw new Error('Expected cubic')
    expect(changedCubic.control1).toEqual({ x: 17, y: 17 })
    expect(changedCubic.locked).toBe(true)
    const changedEllipse = changed.shapes[1]
    if (changedEllipse.type !== 'ellipse') throw new Error('Expected ellipse')
    expect(changedEllipse.center).toEqual({ x: 92, y: 17 })
    expect(changedEllipse.strokeWidthOverride).toBe(0.35)
    const restored = applyOperationReverse(changed, op)
    const restoredCubic = restored.shapes[0], restoredEllipse = restored.shapes[1]
    expect(restoredCubic).toEqual(cubic)
    if (restoredEllipse.type !== 'ellipse') throw new Error('Expected ellipse')
    expect(restoredEllipse.center.x).toBeCloseTo(ellipse.center.x, 8)
    expect(restoredEllipse.center.y).toBeCloseTo(ellipse.center.y, 8)
    expect(restoredEllipse.radiusX).toBeCloseTo(ellipse.radiusX, 8)
    expect(restoredEllipse.radiusY).toBeCloseTo(ellipse.radiusY, 8)
  })
})

describe('pushOperation', () => {
  it('adds operation to past and clears future', () => {
    let h = createOperationHistory()
    const op: AddShapesOp = {
      type: 'add-shapes',
      label: 'Draw line',
      shapes: [{ id: 's1', type: 'line', layerId: 'l1', lineTypeId: 'lt1', start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }],
    }
    h = pushOperation(h, op)
    expect(h.past).toHaveLength(1)
    expect(h.future).toHaveLength(0)
  })

  it('evicts oldest ops when exceeding maxOps', () => {
    let h = createOperationHistory(3)
    for (let i = 0; i < 5; i++) {
      h = pushOperation(h, { type: 'add-shapes', label: `op ${i}`, shapes: [] })
    }
    expect(h.past.length).toBeLessThanOrEqual(3)
  })
})

describe('compressLastOps', () => {
  it('merges consecutive moves on same shapes', () => {
    const move1: MoveShapesOp = { type: 'move-shapes', label: 'Move', shapeIds: ['s1'], dx: 5, dy: 0 }
    const move2: MoveShapesOp = { type: 'move-shapes', label: 'Move', shapeIds: ['s1'], dx: 0, dy: 3 }
    let h = createOperationHistory()
    h = pushOperation(h, move1)
    h = pushOperation(h, move2)
    h = compressLastOps(h)
    expect(h.past).toHaveLength(1)
    const merged = h.past[0] as MoveShapesOp
    expect(merged.dx).toBe(5)
    expect(merged.dy).toBe(3)
  })

  it('does not merge moves on different shapes', () => {
    const move1: MoveShapesOp = { type: 'move-shapes', label: 'Move', shapeIds: ['s1'], dx: 5, dy: 0 }
    const move2: MoveShapesOp = { type: 'move-shapes', label: 'Move', shapeIds: ['s2'], dx: 0, dy: 3 }
    let h = createOperationHistory()
    h = pushOperation(h, move1)
    h = pushOperation(h, move2)
    h = compressLastOps(h)
    expect(h.past).toHaveLength(2)
  })
})

describe('applyOperationForward / applyOperationReverse', () => {
  it('add-shapes forward adds, reverse removes', () => {
    const snap = makeSnapshot()
    const op: AddShapesOp = {
      type: 'add-shapes',
      label: 'Add',
      shapes: [{ id: 'new1', type: 'line', layerId: 'l1', lineTypeId: 'lt1', start: { x: 0, y: 0 }, end: { x: 1, y: 1 } }],
    }
    const after = applyOperationForward(snap, op)
    expect(after.shapes).toHaveLength(1)
    expect(after.shapes[0].id).toBe('new1')

    const reverted = applyOperationReverse(after, op)
    expect(reverted.shapes).toHaveLength(0)
  })

  it('move-shapes forward moves, reverse reverts', () => {
    const snap = makeSnapshot([{ id: 's1' }])
    const op: MoveShapesOp = { type: 'move-shapes', label: 'Move', shapeIds: ['s1'], dx: 10, dy: 20 }

    const after = applyOperationForward(snap, op)
    if (after.shapes[0].type !== 'line') throw new Error('Expected moved line')
    expect(after.shapes[0].start.x).toBe(10)
    expect(after.shapes[0].start.y).toBe(20)

    const reverted = applyOperationReverse(after, op)
    if (reverted.shapes[0].type !== 'line') throw new Error('Expected restored line')
    expect(reverted.shapes[0].start.x).toBe(0)
    expect(reverted.shapes[0].start.y).toBe(0)
  })
})

describe('undoOperation / redoOperation', () => {
  it('undo pops last op and applies reverse', () => {
    const snap = makeSnapshot()
    const op: AddShapesOp = {
      type: 'add-shapes',
      label: 'Draw',
      shapes: [{ id: 's1', type: 'line', layerId: 'l1', lineTypeId: 'lt1', start: { x: 0, y: 0 }, end: { x: 5, y: 5 } }],
    }
    let h = createOperationHistory()
    h = pushOperation(h, op)

    const afterAdd = applyOperationForward(snap, op)
    const result = undoOperation(h, afterAdd)
    expect(result.snapshot).not.toBeNull()
    expect(result.snapshot!.shapes).toHaveLength(0)
    expect(result.history.past).toHaveLength(0)
    expect(result.history.future).toHaveLength(1)
  })

  it('redo restores undone operation', () => {
    const snap = makeSnapshot()
    const op: AddShapesOp = {
      type: 'add-shapes',
      label: 'Draw',
      shapes: [{ id: 's1', type: 'line', layerId: 'l1', lineTypeId: 'lt1', start: { x: 0, y: 0 }, end: { x: 5, y: 5 } }],
    }
    let h = createOperationHistory()
    h = pushOperation(h, op)

    const afterAdd = applyOperationForward(snap, op)
    const undoResult = undoOperation(h, afterAdd)
    const redoResult = redoOperation(undoResult.history, undoResult.snapshot!)
    expect(redoResult.snapshot).not.toBeNull()
    expect(redoResult.snapshot!.shapes).toHaveLength(1)
  })

  it('returns null snapshot when nothing to undo', () => {
    const h = createOperationHistory()
    const snap = makeSnapshot()
    const result = undoOperation(h, snap)
    expect(result.snapshot).toBeNull()
  })
})

describe('getUndoLabels / getRedoLabels', () => {
  it('returns labels in reverse order for undo', () => {
    let h = createOperationHistory()
    h = pushOperation(h, { type: 'add-shapes', label: 'First', shapes: [] })
    h = pushOperation(h, { type: 'add-shapes', label: 'Second', shapes: [] })
    const labels = getUndoLabels(h)
    expect(labels).toEqual(['Second', 'First'])
  })

  it('returns empty array for empty history', () => {
    const h = createOperationHistory()
    expect(getRedoLabels(h)).toEqual([])
  })
})

describe('snapshot budgets', () => {
  it('only measures each snapshot once and evicts the first entry over budget', () => {
    let calls = 0
    const entry = (label: string) => ({
      type: 'snapshot' as const, label,
      beforeSnapshot: { ...makeSnapshot(), toJSON: () => { calls++; return label } },
    })
    let history = createOperationHistory(10, 12)
    for (const label of ['a', 'b', 'c', 'd']) history = pushOperation(history, entry(label))
    expect(calls).toBe(4)
    expect(getUndoLabels(history)).toEqual(['d', 'c'])
    history = pushOperation(history, entry('oversized'))
    expect(getUndoLabels(history)).toEqual(['oversized'])
    expect(calls).toBe(5)
    expect(pushOperation(createOperationHistory(0), entry('x')).past).toHaveLength(0)
  })

  it('stops at the initial state and does not redo through a new branch', () => {
    const a = makeSnapshot([{ id: 'a' }])
    const b = makeSnapshot([{ id: 'b' }])
    const first = pushOperation(createOperationHistory(), { type: 'snapshot', label: 'Edit', beforeSnapshot: a })
    const back = undoOperation(first, b)
    expect(undoOperation(back.history, back.snapshot!).snapshot).toBeNull()
    const forward = redoOperation(back.history, back.snapshot!)
    expect(forward.history.past[0]).not.toHaveProperty('afterSnapshot')
    const branch = pushOperation(back.history, { type: 'snapshot', label: 'New', beforeSnapshot: a })
    expect(redoOperation(branch, b).snapshot).toBeNull()
    expect(back.history.future).toHaveLength(1)
    back.snapshot!.shapes.splice(0)
    expect(a.shapes).toHaveLength(1)
  })

  it('retains one snapshot per edit while walking a limited history in both directions', () => {
    const states = ['a', 'b', 'c', 'd', 'e'].map((id) => makeSnapshot([{ id }]))
    const bytes = 2 * JSON.stringify(states[0]).length
    let history = createOperationHistory(10, 3 * bytes)
    for (const beforeSnapshot of states.slice(0, -1)) {
      history = pushOperation(history, { type: 'snapshot', label: beforeSnapshot.shapes[0].id, beforeSnapshot })
    }
    expect(getUndoLabels(history)).toEqual(['d', 'c', 'b'])

    let current = states[4]
    for (const index of [3, 2, 1]) {
      const previous = undoOperation(history, current, 'captured')
      const next = previous.history.future[0]
      if (next.type !== 'snapshot') throw new Error('Expected a snapshot')
      expect(next).not.toHaveProperty('beforeSnapshot')
      expect(next.afterSnapshot).toBe(current)
      expect(previous.snapshot).toEqual(states[index])
      expect(previous.snapshot).not.toBe(states[index])
      current = structuredClone(previous.snapshot!)
      history = previous.history
    }
    expect(getRedoLabels(history)).toEqual(['b', 'c', 'd'])
    expect(undoOperation(history, current).snapshot).toBeNull()
    for (const index of [2, 3, 4]) {
      const next = redoOperation(history, current, 'captured')
      const previous = next.history.past.at(-1)
      if (previous?.type !== 'snapshot') throw new Error('Expected a snapshot')
      expect(previous).not.toHaveProperty('afterSnapshot')
      expect(previous.beforeSnapshot).toBe(current)
      expect(next.snapshot).toEqual(states[index])
      expect(next.snapshot).not.toBe(states[index])
      current = structuredClone(next.snapshot!)
      history = next.history
    }
    expect(getUndoLabels(history)).toEqual(['d', 'c', 'b'])
    expect(getRedoLabels(history)).toEqual([])
  })

  it('does not share live inputs with the undo or redo stack', () => {
    const before = makeSnapshot([{ id: 'a' }])
    const after = makeSnapshot([{ id: 'b' }])
    const first = pushOperation(createOperationHistory(), { type: 'snapshot', label: 'Edit', beforeSnapshot: before })
    const back = undoOperation(first, after)
    after.shapes.splice(0)
    const forward = redoOperation(back.history, back.snapshot!)
    expect(forward.snapshot?.shapes[0].id).toBe('b')
    back.snapshot!.shapes.splice(0)
    expect(undoOperation(forward.history, forward.snapshot!).snapshot).toEqual(before)
  })
})

describe('snapshot edit redo', () => {
  it('redoes a generic snapshot edit after it is undone', () => {
    const before = makeSnapshot([{ id: 'a' }])
    const after = makeSnapshot([{ id: 'a' }, { id: 'b' }])
    const history = pushOperation(createOperationHistory(), { type: 'snapshot', label: 'Edit', beforeSnapshot: before })
    const undone = undoOperation(history, after)
    expect(undone.snapshot?.shapes.map((shape) => shape.id)).toEqual(['a'])
    const redone = redoOperation(undone.history, undone.snapshot!)
    expect(redone.snapshot?.shapes.map((shape) => shape.id)).toEqual(['a', 'b'])
    const undoneAgain = undoOperation(redone.history, redone.snapshot!)
    expect(undoneAgain.snapshot?.shapes.map((shape) => shape.id)).toEqual(['a'])
  })
})

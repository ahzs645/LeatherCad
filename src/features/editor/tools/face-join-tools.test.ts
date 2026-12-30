import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { DocFile, FaceJoin, HardwareKind, HardwareMarker, Point, Tool } from '../cad/cad-types'
import { buildFaceJoinDiagnostics } from '../assembly/face-join-diagnostics'
import { assemblyFixEdit } from '../assembly/assembly-fixes'
import { resolveFaceJoins } from '../assembly/face-join-spots'
import { getFaceJoinDraft, setFaceJoinSettings } from '../ops/face-join-draft'
import { HARDWARE_PART_DEFAULTS } from '../ops/hardware-parts'
import { setHardwareSettings } from '../ops/hardware-settings'
import { patchPocket, pouchWithTab, trifoldWallet } from '../three/face-join-fixtures'
import { executeToolCommand, executeToolPointerDown, getToolHint } from './tool-executor'
import { fixingSpot } from './face-join-tools'
import { DefaultEditorToolSession } from './tool-session'
import type { ToolRuntime } from './tool-types'

const none = () => undefined

/** The editor as a tool sees it, on a pattern whose joins have been taken off. */
function editor(doc: DocFile, tool: Tool, hardwarePreset: HardwareKind = 'rivet') {
  const state = { hardwareMarkers: [] as HardwareMarker[], faceJoins: [] as FaceJoin[], status: '', selected: null as string | null, edits: 0 }
  const toolSession = new DefaultEditorToolSession()
  const runtime = (): ToolRuntime => ({
    draftPoints: [], cursorPoint: null, activeLayerId: 'layer-1', activeLineTypeId: 'type-cut', activeSketchGroup: null,
    viewportScale: 2, lineToolConstraint: 'none', relativeAngleStepDeg: 15, lastLineAngleRad: null, tangentCircleMode: false,
    stitchHoleDefaults: { holeType: 'round', renderShape: 'round', diameterMm: 1.2, widthMm: 1.2, heightMm: 1.2, tiltDeg: 0, inverted: false },
    hardwarePreset, customHardwareDiameterMm: 4, customHardwareSpacingMm: 0,
    textDraftValue: '', textFontFamily: 'sans-serif', textFontSizeMm: 12, textTransformMode: 'none', textRadiusMm: 40, textSweepDeg: 140,
    stitchTargetShapes: doc.objects, patternPieces: doc.patternPieces ?? [],
    lineTypesById: Object.fromEntries(doc.lineTypes.map((entry) => [entry.id, entry])),
    shapesById: Object.fromEntries(doc.objects.map((entry) => [entry.id, entry])),
    layers: doc.layers, selectedShapeIds: [], cadCommandMode: null, stitchHoles: [], pieceNotches: [], seamConnections: [],
    hardwareMarkers: state.hardwareMarkers, faceJoins: state.faceJoins,
    dimensionDefaults: { fontSizeMm: 4, precision: 1, arrowOnly: false, singleLine: false, textInside: false, textReverse: false },
    setDraftPoints: none, clearDraft: none, setActiveTool: none, setCadCommandMode: none,
    setStatus: (status) => { state.status = status },
    setShapes: none, setSelectedShapeIds: none, setFoldLines: none, setStitchHoles: none, setSelectedStitchHoleId: none,
    setPieceNotches: none, setSeamConnections: none,
    setHardwareMarkers: (update) => { state.hardwareMarkers = typeof update === 'function' ? update(state.hardwareMarkers) : update },
    setFaceJoins: (update) => { state.faceJoins = update(state.faceJoins); state.edits += 1 },
    setSelectedSeamId: (id) => { state.selected = id },
    setSelectedHardwareMarkerId: none, setDimensionLines: none,
    ensureActiveLayerWritable: () => true, ensureActiveLineTypeWritable: () => true, toolSession,
  })
  return {
    state,
    toolSession,
    spot: (raw: Point, snapped: Point) => fixingSpot(raw, snapped, runtime()),
    click: (x: number, y: number) => executeToolPointerDown(tool, { x, y }, runtime()),
    command: (text: string) => executeToolCommand(tool, text, runtime()),
    hint: () => getToolHint(tool, []),
  }
}

beforeEach(() => {
  new DefaultEditorToolSession().resetForTool('pan')
  setFaceJoinSettings({ side: 'front', faceDown: false })
})

describe('rivet or snap two pieces', () => {
  it('joins two clicked spots, with one marker on each piece', () => {
    const { state, click, hint } = editor(pouchWithTab(), 'face-fixing')
    click(162, 8)
    // Nothing is in the drawing until both spots are known.
    expect(state.hardwareMarkers).toEqual([])
    expect(hint()).toBe('Click the matching spot on the other piece')
    click(60, 172)
    expect(state.faceJoins).toHaveLength(1)
    expect(state.faceJoins[0]).toMatchObject({ kind: 'fixing', pieceId: 'tab', ontoPieceId: 'pouch', side: 'front' })
    expect(state.hardwareMarkers.map(({ point }) => point)).toEqual([{ x: 162, y: 8 }, { x: 60, y: 172 }])
    expect(new Set(state.hardwareMarkers.map(({ holeDiameterMm }) => holeDiameterMm)).size).toBe(1)
    expect(state.selected).toBe(state.faceJoins[0].id)
    expect(state.status).toContain('Tab is fixed to Pouch')
    expect(getFaceJoinDraft()).toBeNull()
  })

  it('uses the markers that are there, and copies the size onto the mate', () => {
    const { state, click } = editor(pouchWithTab(), 'face-fixing')
    state.hardwareMarkers = [{ id: 'mine', layerId: 'layer-1', point: { x: 162, y: 80 }, kind: 'snap', label: 'Snap', holeDiameterMm: 5.5, spacingMm: 0, visible: true }]
    click(163, 81)
    click(60, 28)
    expect(state.faceJoins[0]).toMatchObject({ markerId: 'mine' })
    expect(state.hardwareMarkers[1]).toMatchObject({ kind: 'snap', holeDiameterMm: 5.5, point: { x: 60, y: 28 } })
  })

  it('keeps later fixings between two pieces on the same side, clicked in either order', () => {
    const { state, click } = editor(pouchWithTab(), 'face-fixing')
    setFaceJoinSettings({ side: 'back' })
    click(162, 8)
    click(60, 172)
    setFaceJoinSettings({ side: 'front' })
    click(60, 184)
    click(162, 20)
    expect(state.faceJoins.map(({ pieceId, side }) => [pieceId, side])).toEqual([['tab', 'back'], ['tab', 'back']])
    click(162, 8)
    click(60, 172)
    expect(state.faceJoins).toHaveLength(2)
    expect(state.status).toBe('Those two spots are joined already')
  })

  it('does not let the grid pull a spot to the edge of its piece', () => {
    const { spot } = editor(pouchWithTab(), 'face-fixing')
    const raw = { x: 161, y: 8 }
    expect(spot(raw, { x: 160, y: 10 })).toEqual({ x: 160, y: 10 })
    expect(spot(raw, { x: 150.5, y: 10 })).toBe(raw)
    expect(spot(raw, { x: 160, y: 0 })).toBe(raw)
    expect(spot(raw, { x: 140, y: 10 })).toBe(raw)
  })

  it('takes a marker under the pointer, not one the pointer would snap to from beside it', () => {
    const { state, spot, click } = editor(pouchWithTab(), 'face-fixing')
    click(162, 8)
    click(60, 172)
    const [{ point }] = state.hardwareMarkers
    expect(spot({ x: 163, y: 10 }, { x: 160, y: 10 })).toBe(point)
    const beside = { x: 162, y: 20 }
    expect(spot(beside, point)).toBe(beside)
  })

  it('keeps the second rivet as far from the first on both pieces', () => {
    const { spot, click } = editor(pouchWithTab(), 'face-fixing')
    click(162, 8)
    click(60, 172)
    click(162, 20)
    const even = spot({ x: 60, y: 182 }, { x: 60, y: 182 })
    expect(even.x).toBeCloseTo(60)
    expect(even.y).toBeCloseTo(184)
    // Nowhere near, so it was not meant to be even.
    const far = { x: 60, y: 28 }
    expect(spot(far, far)).toBe(far)
  })

  it('says so when a click is on no piece, and forgets the first spot with the tool', () => {
    const { state, click, toolSession } = editor(pouchWithTab(), 'face-fixing')
    click(500, 500)
    expect(state.status).toContain('Click inside a pattern piece')
    click(162, 8)
    toolSession.resetForTool('line')
    expect(getFaceJoinDraft()).toBeNull()
  })
})

describe('sew onto a face', () => {
  it('sews three edges onto three lines, and is done when they are all taken', () => {
    const { state, click } = editor(patchPocket(), 'face-sew')
    for (const [x, y] of [[320, 35], [280, 70], [240, 35]]) click(x, y)
    expect(state.edits).toBe(0)
    for (const [x, y] of [[60, 85], [100, 120]]) click(x, y)
    expect(state.edits).toBe(0)
    click(140, 85)
    expect(state.edits).toBe(1)
    expect(state.faceJoins[0]).toMatchObject({
      kind: 'sewn', pieceId: 'pocket', ontoPieceId: 'panel',
      lines: [{ shapeId: 'pocket-1' }, { shapeId: 'pocket-2' }, { shapeId: 'pocket-3' }],
      ontoLines: [{ shapeId: 'sew-left' }, { shapeId: 'sew-low' }, { shapeId: 'sew-right' }],
    })
  })

  it('takes only as much of a longer line as is needed, where it was clicked', () => {
    const { state, click } = editor(patchPocket(), 'face-sew')
    click(280, 0)
    click(110, 0)
    const [line] = (state.faceJoins[0] as Extract<FaceJoin, { kind: 'sewn' }>).ontoLines
    expect(line.shapeId).toBe('panel-0')
    expect(line.from! * 200).toBeCloseTo(70)
    expect(line.to! * 200).toBeCloseTo(150)
  })

  it('takes a line back when it is clicked again, and can be finished with less', () => {
    const { state, click, command } = editor(patchPocket(), 'face-sew')
    click(320, 35)
    click(280, 70)
    click(280, 70)
    expect(getFaceJoinDraft()).toMatchObject({ lines: [{ shapeId: 'pocket-1' }] })
    expect(command('finish')).toContain('Now click where')
    click(280, 70)
    click(60, 85)
    expect(state.faceJoins).toEqual([])
    expect(command('finish')).toBe('Pocket is sewn onto Panel. The lines differ: 150.0 and 70.0 mm.')
    expect(state.faceJoins).toHaveLength(1)
  })
})

describe('clasps, magnets and trim', () => {
  afterEach(() => {
    setHardwareSettings('clasp', HARDWARE_PART_DEFAULTS.clasp)
    setHardwareSettings('trim', HARDWARE_PART_DEFAULTS.trim)
  })

  it('puts the window on the piece clicked first and the post on the other, both of the size set', () => {
    setHardwareSettings('clasp', { lengthMm: 33, widthMm: 18, rotationDeg: 90 })
    const { state, click } = editor(pouchWithTab(), 'face-fixing', 'clasp')
    click(162, 70)
    click(60, 28)
    expect(state.hardwareMarkers).toMatchObject([
      { kind: 'clasp', half: 'flap', lengthMm: 33, widthMm: 18, rotationDeg: 90, point: { x: 162, y: 70 } },
      { kind: 'clasp', half: 'body', lengthMm: 33, widthMm: 18, rotationDeg: 90, point: { x: 60, y: 28 } },
    ])
    expect(state.faceJoins).toMatchObject([{ kind: 'fixing', pieceId: 'tab', ontoPieceId: 'pouch' }])
    expect(state.status).not.toContain('holes differ')
  })

  it('finishes a clasp whose post is there already with its window', () => {
    const { state, click } = editor(pouchWithTab(), 'face-fixing', 'magnet')
    state.hardwareMarkers = [{ id: 'post', layerId: 'layer-1', point: { x: 60, y: 28 }, kind: 'clasp', label: 'Clasp', holeDiameterMm: 0, spacingMm: 0, visible: true, ...HARDWARE_PART_DEFAULTS.clasp, half: 'body' }]
    click(162, 70)
    click(60, 28)
    expect(state.hardwareMarkers[1]).toMatchObject({ kind: 'clasp', half: 'flap' })
  })

  it('closes a facing that is sewn down with its front', () => {
    const { state, click } = editor(trifoldWallet(), 'face-fixing', 'clasp')
    state.faceJoins = trifoldWallet().faceJoins!.filter(({ kind }) => kind === 'sewn')
    click(191, 212)
    click(191, 25)
    expect(state.faceJoins.at(-1)).toMatchObject({ pieceId: 'facing', ontoPieceId: 'card-pocket', faceDown: true })
    expect(state.status).toContain('its front meets')
  })

  it('lays a trim along the edge it is put down near', () => {
    const { state, click } = editor(pouchWithTab(), 'hardware', 'trim')
    click(2, 60)
    const [trim] = state.hardwareMarkers
    expect(Math.abs(trim.rotationDeg!)).toBeCloseTo(90)
    expect(trim.point.x).toBeCloseTo(3)
    expect(trim.point.y).toBeCloseTo(60)
  })

  it('brings a trim in on an arched edge, so that its ends lie on leather', () => {
    const { state, click } = editor(trifoldWallet(), 'hardware', 'trim')
    click(51, 1)
    const [trim] = state.hardwareMarkers
    expect(trim.point.x).toBeCloseTo(51, 0)
    expect(trim.point.y).toBeGreaterThan(5)
    expect(trim.point.y).toBeLessThan(9)
  })

  it('places one half alone with the hardware tool', () => {
    setHardwareSettings('clasp', { half: 'body' })
    const { state, click } = editor(pouchWithTab(), 'hardware', 'clasp')
    click(60, 60)
    expect(state.hardwareMarkers).toMatchObject([{ kind: 'clasp', half: 'body', holeDiameterMm: 0 }])
  })
})

describe('what does not agree between the two halves', () => {
  const resolved = (doc: DocFile, change: Partial<DocFile>) => {
    const next = { ...doc, ...change }
    return resolveFaceJoins(next.faceJoins ?? [], {
      patternPieces: next.patternPieces ?? [], shapes: next.objects, hardwareMarkers: next.hardwareMarkers ?? [], stitchHoles: next.stitchHoles,
    })
  }

  it('names both hole sizes, pins both spots, and opens the smaller one up', () => {
    const doc = pouchWithTab()
    const hardwareMarkers = doc.hardwareMarkers!.map((marker) => (marker.id === 'snap-b' ? { ...marker, holeDiameterMm: 4.5 } : marker))
    const [issue, ...rest] = buildFaceJoinDiagnostics(resolved(doc, { hardwareMarkers }))
    expect(rest).toEqual([])
    expect(issue.message).toBe('C · Tab on Pouch: the holes are 3.0 and 4.5 mm. One fixing goes through both.')
    expect(issue.locations).toEqual([{ x: 162, y: 80 }, { x: 60, y: 28 }])
    const edit = assemblyFixEdit(issue, 'match-hole-size')!
    const fixed = edit.target === 'hardware' ? edit.update(hardwareMarkers) : []
    expect(fixed.filter(({ id }) => id.startsWith('snap')).map(({ holeDiameterMm }) => holeDiameterMm)).toEqual([4.5, 4.5])
    expect(fixed.find(({ id }) => id === 'tab-1-a')).toBe(hardwareMarkers.find(({ id }) => id === 'tab-1-a'))
  })

  it('counts the stitch holes on both sides', () => {
    const doc = patchPocket()
    const holes = (shapeId: string, count: number) => Array.from({ length: count }, (_, index) => ({
      id: `${shapeId}-${index}`, shapeId, point: { x: 0, y: 0 }, angleDeg: 0, holeType: 'round' as const, sequence: index,
    }))
    const stitchHoles = [...holes('pocket-1', 9), ...holes('sew-left', 11)]
    expect(buildFaceJoinDiagnostics(resolved(doc, { stitchHoles })).map(({ message }) => message))
      .toEqual(['A · Pocket on Panel: 9 stitch holes meet 11. Each stitch goes through both, so the counts should be the same.'])
    expect(buildFaceJoinDiagnostics(resolved(doc, {}))).toEqual([])
  })
})

import { act, createElement } from 'react'
import { afterEach, expect, it } from 'vitest'
import { cleanupRender, renderForTest } from '../../../../test/render'
import type { HardwareMarker, LineType } from '../../cad/cad-types'
import { HARDWARE_PART_DEFAULTS } from '../../ops/hardware-parts'
import { useEditorDocumentActions } from '../providers/EditorDocumentStateProvider'
import { useEditorLayerSelector } from '../providers/EditorLayerStateProvider'
import { EditorStateProviders } from '../providers/EditorStateProviders'
import { usePrintPreviewState } from './usePrintPreviewState'

let rendered: ReturnType<typeof renderForTest> | null = null
afterEach(() => { cleanupRender(rendered); rendered = null })

it('prints the holes, windows and marks of hardware that shows', () => {
  const lineTypes: LineType[] = [
    { id: 'cut', name: 'Cut', role: 'cut', style: 'solid', color: '#000000', visible: true },
    { id: 'mark', name: 'Mark', role: 'mark', style: 'solid', color: '#00a000', visible: true },
  ]
  let print!: ReturnType<typeof usePrintPreviewState>
  let actions!: ReturnType<typeof useEditorDocumentActions>
  let layerId = ''
  function Harness() {
    actions = useEditorDocumentActions()
    layerId = useEditorLayerSelector((state) => state.layers)[0].id
    print = usePrintPreviewState({
      lineTypes, activeLineTypeId: 'cut', activeLayerId: layerId, showAnnotations: false, selectedShapeIdSet: new Set(), patternPiecesById: {},
      annotationLabels: [], pieceGrainlineSegments: [], pieceNotchLines: [], piecePlacementGuides: [], printableShapes: [], stitchHoles: [], foldLines: [],
      lineTypesById: { cut: lineTypes[0], mark: lineTypes[1] },
    })
    return null
  }
  rendered = renderForTest(createElement(EditorStateProviders, null, createElement(Harness)))
  const at = (id: string, patch: Partial<HardwareMarker>): HardwareMarker =>
    ({ id, layerId, point: { x: 40, y: 40 }, kind: 'rivet', label: id, holeDiameterMm: 3, spacingMm: 0, visible: true, ...patch })
  act(() => actions.setHardwareMarkers([
    at('rivet', {}), at('magnet', { kind: 'magnet', ...HARDWARE_PART_DEFAULTS.magnet }), at('hidden', { visible: false }), at('elsewhere', { layerId: 'none' }),
  ]))
  expect(print.printOutputShapes.map(({ id, lineTypeId }) => [id, lineTypeId])).toEqual([['hardware-hole-rivet', 'cut'], ['hardware-mark-magnet', 'mark']])
})

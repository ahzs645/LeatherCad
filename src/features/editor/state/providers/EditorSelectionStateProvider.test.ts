import { expect, it } from 'vitest'
import { selectionReducer } from './EditorSelectionStateProvider'

const seamSelected = { selectedShapeIds: ['a', 'b'], selectedStitchHoleId: null, selectedHardwareMarkerId: null, selectedSeamId: 'seam', clipboardPayload: null }

it('lets go of the seam when other shapes are selected, not when nothing changes', () => {
  expect(selectionReducer(seamSelected, { type: 'selectedShapeIds', value: ['c'] }).selectedSeamId).toBeNull()
  expect(selectionReducer(seamSelected, { type: 'selectedShapeIds', value: (ids: string[]) => ids.filter(() => true) }).selectedSeamId).toBe('seam')
})

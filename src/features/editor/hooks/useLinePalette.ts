import type { LineType } from '../cad/cad-types'
import { applyLineTypeToShapeIds, countShapesByLineType, lineTypeName, resetLineType, selectableOfType, shapesToRestyle } from '../ops/line-type-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { useOptionalEditorLayers } from '../state/providers/EditorLayerStateProvider'
import { useOptionalEditorSelection } from '../state/providers/EditorSelectionStateProvider'
import { useOptionalEditorUIApi } from '../state/providers/EditorUIStateProvider'

export type LinePalette = NonNullable<ReturnType<typeof useLinePalette>>

/** Everything that can be done with the line types of the open document, or null outside the editor. */
export function useLinePalette() {
  const documentApi = useOptionalEditorDocumentApi()
  const selection = useOptionalEditorSelection()
  const ui = useOptionalEditorUIApi()
  const layers = useOptionalEditorLayers()
  if (!documentApi || !selection || !layers) return null

  const { state: { lineTypes, activeLineTypeId, shapes, sketchGroups }, actions } = documentApi
  const { selectedShapeIds } = selection.state
  const { setSelectedShapeIds } = selection.actions
  const say = (message: string) => ui?.actions.setStatus(message)
  const nameOf = (id: string) => {
    const index = lineTypes.findIndex((lineType) => lineType.id === id)
    const name = index < 0 ? '' : lineTypeName(lineTypes[index])
    return `line type ${index + 1}${name ? ` (${name})` : ''}`
  }
  const typeOf = new Map(shapes.map((shape) => [shape.id, shape.lineTypeId]))
  /** What cannot be seen cannot stay selected. */
  const letGo = (isHidden: (lineTypeId: string) => boolean) =>
    setSelectedShapeIds((previous) => (previous.some((id) => isHidden(typeOf.get(id) ?? '')) ? previous.filter((id) => !isHidden(typeOf.get(id) ?? '')) : previous))
  const change = (id: string, patch: Partial<LineType>) =>
    actions.setLineTypes((previous) => previous.map((lineType) => (lineType.id === id ? { ...lineType, ...patch } : lineType)))

  /** Draws with it from now on, and gives it to what is selected. */
  const use = (id: string) => {
    actions.setActiveLineTypeId(id)
    const targets = shapesToRestyle(shapes, selectedShapeIds, layers, sketchGroups)
    if (targets.size === 0) {
      say(selectedShapeIds.length > 0 ? 'The selected shapes are locked' : `Drawing with ${nameOf(id)}`)
      return
    }
    actions.setShapes((previous) => applyLineTypeToShapeIds(previous, targets, id))
    say(`${targets.size} selected shape${targets.size === 1 ? '' : 's'} set to ${nameOf(id)}`)
  }

  const background = ui?.state.gridBackgroundMode ?? 'light'
  const theme = ui?.state.themeMode === 'system' ? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : ui?.state.themeMode

  return {
    /** What the drawing lies on, which its colours have to stand out from. */
    surface: background === 'theme' ? theme ?? 'light' : background,
    lineTypes,
    active: lineTypes.find((lineType) => lineType.id === activeLineTypeId) ?? null,
    counts: countShapesByLineType(shapes),
    selectedCount: selectedShapeIds.length,
    use,
    useNumber: (number: number) => {
      const lineType = lineTypes[number - 1]
      if (lineType) use(lineType.id)
    },
    change,
    toggle: (id: string) => {
      const isShown = lineTypes.find((lineType) => lineType.id === id)?.visible !== false
      change(id, { visible: !isShown })
      if (isShown) letGo((lineTypeId) => lineTypeId === id)
      say(`${isShown ? 'Hidden' : 'Shown'}: ${nameOf(id)}`)
    },
    showAll: () => {
      actions.setLineTypes((previous) => previous.map((lineType) => ({ ...lineType, visible: true })))
      say('All line types shown')
    },
    showOnly: (id: string) => {
      actions.setLineTypes((previous) => previous.map((lineType) => ({ ...lineType, visible: lineType.id === id })))
      letGo((lineTypeId) => lineTypeId !== id)
      say(`Only ${nameOf(id)} is shown`)
    },
    selectable: (id: string) => selectableOfType(shapes, id, layers, sketchGroups),
    selectAll: (id: string) => {
      const found = selectableOfType(shapes, id, layers, sketchGroups)
      setSelectedShapeIds((previous) => [...new Set([...previous, ...found])])
      say(`Selected ${found.length} shape${found.length === 1 ? '' : 's'} on ${nameOf(id)}`)
    },
    unselect: (id: string) => setSelectedShapeIds((previous) => previous.filter((shapeId) => typeOf.get(shapeId) !== id)),
    unselectOthers: (id: string) => setSelectedShapeIds((previous) => previous.filter((shapeId) => typeOf.get(shapeId) === id)),
    reset: (id: string) => {
      actions.setLineTypes((previous) => previous.map((lineType) => (lineType.id === id ? resetLineType(lineType) : lineType)))
      say(`Reset ${nameOf(id)}`)
    },
    resetAll: () => {
      actions.setLineTypes((previous) => previous.map(resetLineType))
      say('All line types are as in a new document. Undo brings yours back')
    },
  }
}

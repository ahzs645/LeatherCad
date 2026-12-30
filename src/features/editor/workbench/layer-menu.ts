import type { ContextMenuItem } from '../components/CanvasContextMenu'
import type { Layer } from '../cad/cad-types'
import { getInterfacePreferences, updateInterfacePreferences } from '../ops/interface-preferences'

/** Everything a layer list can do. Commands name their layer; none depends on which is active. */
export type LayerCommands = {
  layers: Layer[]
  activeLayerId: string | null
  selectedShapeCount: number
  dimOthers: boolean
  add: () => void
  rename: (layerId: string, name: string) => void
  move: (direction: -1 | 1) => void
  remove: () => void
  showOnly: (layerId: string) => void
  showAll: () => void
  setDimOthers: (dim: boolean) => void
  setIgnored: (layerId: string, ignored: boolean) => void
  setIndependent: (layerId: string, independent: boolean) => void
  colors: Record<string, string>
  setColor: (layerId: string, color: string) => void
  selectShapes: (layerId: string) => void
  putSelectionOn: (layerId: string, copy: boolean) => void
  putSelectionOnNew: (copy: boolean) => void
  mergeInto: (sourceLayerId: string, targetLayerId: string) => void
  flatten: () => void
}

type LayerMenuParams = {
  commands: LayerCommands
  layer: Layer
  onRename: () => void
  /** Opens the list of layers to merge into. */
  onChooseMerge: () => void
}

export function buildLayerMenu({ commands, layer, onRename, onChooseMerge }: LayerMenuParams): ContextMenuItem[] {
  const { layers, selectedShapeCount, dimOthers } = commands
  const below = layers[layers.findIndex((entry) => entry.id === layer.id) + 1]
  const alone = layers.length < 2
  const byLayer = getInterfacePreferences().strokeColors === 'layer'
  const nothing = selectedShapeCount === 0
  return [
    { id: 'rename', group: 'name', label: 'Rename', onSelect: onRename },
    { id: 'select', group: 'name', label: 'Select everything on it', onSelect: () => commands.selectShapes(layer.id) },
    { id: 'show-only', group: 'view', label: 'Show only this layer', disabled: alone, onSelect: () => commands.showOnly(layer.id) },
    { id: 'show-all', group: 'view', label: 'Show all layers', disabled: layers.every((entry) => entry.visible), onSelect: commands.showAll },
    { id: 'dim', group: 'view', label: dimOthers ? 'Stop dimming the other layers' : 'Dim all but the active layer', disabled: alone, onSelect: () => commands.setDimOthers(!dimOthers) },
    { id: 'ignore', group: 'view', label: layer.ignored ? 'Let it be picked again' : 'Show it, but ignore it when picking', onSelect: () => commands.setIgnored(layer.id, !layer.ignored) },
    { id: 'independent', group: 'view', label: layer.independent ? 'Snap to other layers again' : 'Keep it apart: no snapping to other layers', onSelect: () => commands.setIndependent(layer.id, !layer.independent) },
    { id: 'colors', group: 'view', label: byLayer ? 'Colour lines by line type' : 'Colour lines by layer', onSelect: () => updateInterfacePreferences({ strokeColors: byLayer ? 'line-type' : 'layer' }) },
    { id: 'move-here', group: 'selection', label: 'Move the selection here', disabled: nothing || layer.locked, onSelect: () => commands.putSelectionOn(layer.id, false) },
    { id: 'copy-here', group: 'selection', label: 'Copy the selection here', disabled: nothing || layer.locked, onSelect: () => commands.putSelectionOn(layer.id, true) },
    { id: 'move-new', group: 'selection', label: 'Move the selection to a new layer', disabled: nothing, onSelect: () => commands.putSelectionOnNew(false) },
    { id: 'copy-new', group: 'selection', label: 'Copy the selection to a new layer', disabled: nothing, onSelect: () => commands.putSelectionOnNew(true) },
    { id: 'merge-below', group: 'merge', label: 'Merge into the layer below', disabled: !below || below.locked || layer.locked, onSelect: () => below && commands.mergeInto(layer.id, below.id) },
    { id: 'merge-into', group: 'merge', label: 'Merge into another layer…', disabled: alone || layer.locked, onSelect: onChooseMerge },
    { id: 'flatten', group: 'merge', label: 'Merge all layers into one', disabled: alone || layers.some((entry) => entry.locked), onSelect: commands.flatten },
  ]
}

export function buildMergeMenu(commands: LayerCommands, layer: Layer): ContextMenuItem[] {
  return commands.layers
    .filter((entry) => entry.id !== layer.id)
    .map((entry) => ({ id: entry.id, label: entry.name, disabled: entry.locked, onSelect: () => commands.mergeInto(layer.id, entry.id) }))
}

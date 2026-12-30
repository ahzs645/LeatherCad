import { describe, expect, it, vi } from 'vitest'
import type { Layer } from '../cad/cad-types'
import { buildLayerMenu, buildMergeMenu, type LayerCommands } from './layer-menu'

const layer = (id: string, change: Partial<Layer> = {}): Layer => ({ id, name: id, visible: true, locked: false, ...change })

function commands(change: Partial<LayerCommands> = {}): LayerCommands {
  return {
    layers: [layer('a'), layer('b'), layer('c', { locked: true })],
    activeLayerId: 'a', selectedShapeCount: 1, dimOthers: false, colors: {},
    add: vi.fn(), rename: vi.fn(), move: vi.fn(), remove: vi.fn(), showOnly: vi.fn(), showAll: vi.fn(), setDimOthers: vi.fn(),
    setIgnored: vi.fn(), setIndependent: vi.fn(), setColor: vi.fn(), selectShapes: vi.fn(), putSelectionOn: vi.fn(), putSelectionOnNew: vi.fn(),
    mergeInto: vi.fn(), flatten: vi.fn(),
    ...change,
  }
}
const menuFor = (list: LayerCommands, index: number) => {
  const items = buildLayerMenu({ commands: list, layer: list.layers[index], onRename: vi.fn(), onChooseMerge: vi.fn() })
  return (id: string) => items.find((item) => item.id === id)!
}

describe('layer menu', () => {
  it('acts on the layer it was opened for, not the active one', () => {
    const list = commands()
    const item = menuFor(list, 1)
    item('show-only').onSelect()
    item('move-here').onSelect()
    item('ignore').onSelect()
    expect(list.showOnly).toHaveBeenCalledWith('b')
    expect(list.putSelectionOn).toHaveBeenCalledWith('b', false)
    expect(list.setIgnored).toHaveBeenCalledWith('b', true)
  })

  it('merges down, but not into a locked layer or past the last one', () => {
    const list = commands()
    menuFor(list, 0)('merge-below').onSelect()
    expect(list.mergeInto).toHaveBeenCalledWith('a', 'b')
    expect(menuFor(list, 1)('merge-below').disabled).toBe(true)
    expect(menuFor(list, 2)('merge-below').disabled).toBe(true)
    expect(menuFor(list, 0)('flatten').disabled).toBe(true)
    expect(buildMergeMenu(list, list.layers[0]).map((item) => [item.id, item.disabled])).toEqual([['b', false], ['c', true]])
  })

  it('offers nothing for the selection when there is none', () => {
    const item = menuFor(commands({ selectedShapeCount: 0 }), 0)
    for (const id of ['move-here', 'copy-here', 'move-new', 'copy-new']) expect(item(id).disabled).toBe(true)
  })
})

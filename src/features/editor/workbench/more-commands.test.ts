import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { EditorTopbarProps } from '../components/topbar/EditorTopbar.types'
import { MORE_COMMANDS, moreCommandDisabled, withMoreCommands } from './more-commands'
import { buildRibbonModel } from './workbench-models'

/** Phone buttons whose desktop entry has its own ribbon command. */
const ELSEWHERE = new Set([
  'onFlipSelectionHorizontally', 'onSpecifyRotationAngle', 'onSpecifyScaleRatio', 'onSpecifyScaleRatioHorizontally', 'onSpecifyScaleRatioVertically',
  'onClearRotationCenter', 'onSetAsRotationCenter', 'onClearSnapPoint', 'onSetAsSnapPoint', 'onLineSymmetry', 'onFilletSelectedCorner',
])

describe('More commands', () => {
  it('leaves no phone shape command without a desktop entry', () => {
    const source = readFileSync('src/features/editor/components/topbar/EditorTopbarSections.tsx', 'utf8')
    const start = source.indexOf('data-section="Transform"')
    const section = source.slice(start, source.indexOf('</div>', start))
    const handlers = new Set(section.match(/\bon[A-Z]\w+/g))
    handlers.delete('onClick')
    expect(handlers.size).toBeGreaterThan(20)
    const covered = new Set<string>(MORE_COMMANDS.map((command) => command.handler))
    expect([...handlers].filter((name) => !covered.has(name) && !ELSEWHERE.has(name))).toEqual([])
  })

  it('lists every one on the Modify tab', () => {
    const groups = buildRibbonModel({ activeTab: 'modify', canUndo: false, canRedo: false, canPaste: false, selectedShapeCount: 2, selectedPatternPiece: false, selectedStitchHole: false })
    const menu = groups.flatMap((group) => group.menu ?? [])
    expect(menu.map((item) => item.id)).toEqual(expect.arrayContaining(MORE_COMMANDS.map((command) => command.id)))
    expect(new Set(menu.map((item) => item.id)).size).toBe(menu.length)
    expect(menu.find((item) => item.id === 'more-center-line')?.disabled).toBe(false)
    expect(moreCommandDisabled('one', 2)).toBe(true)
  })

  it('runs its own commands and passes the rest on', () => {
    const onSplitIntoN = vi.fn()
    const rest = vi.fn()
    const invoke = withMoreCommands({ onSplitIntoN } as unknown as EditorTopbarProps, rest)
    invoke('more-split')
    invoke('undo')
    expect(onSplitIntoN).toHaveBeenCalledOnce()
    expect(rest.mock.calls).toEqual([['undo']])
  })

  it('starts an empty drawing from Output > File', () => {
    const items = buildRibbonModel({ activeTab: 'output', canUndo: false, canRedo: false, canPaste: false, selectedShapeCount: 0, selectedPatternPiece: false, selectedStitchHole: false })
      .flatMap((group) => group.items ?? [])
    expect(items.map((item) => item.id)).toContain('new-drawing')
    const onCloseProject = vi.fn()
    withMoreCommands({ onCloseProject } as unknown as EditorTopbarProps, vi.fn())('new-drawing')
    expect(onCloseProject).toHaveBeenCalledOnce()
  })
})

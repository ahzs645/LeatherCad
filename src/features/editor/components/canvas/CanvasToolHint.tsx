import type { Tool } from '../../cad/cad-types'
import { toolLabel } from '../../editor-utils'
import { useStatusText } from '../../hooks/useStatusText'
import { useTranslate } from '../../hooks/useTranslate'
import { COMMAND_KEYS, COMMAND_LABELS, TOOL_IDLE_HINTS, toolShortcutLabel } from '../../ops/tool-shortcuts'

type CanvasToolHintProps = {
  tool: Tool
  hint: string | null
  selectionCount: number
  /** Name of the modify command in progress; it replaces the tool. */
  command?: string | null
}

/** Tool name, shortcut and next step, pinned to the drawing area's top-left corner. */
export function CanvasToolHint({ tool, hint, selectionCount, command = null }: CanvasToolHintProps) {
  const t = useTranslate()
  const say = useStatusText()
  const shortcut = command ? COMMAND_KEYS.find((entry) => COMMAND_LABELS[entry.command] === command)?.label ?? null : toolShortcutLabel(tool)
  const step = hint
    ?? (tool === 'pan' && selectionCount > 0
      ? t('{count} selected · Enter edits size and position').replace('{count}', String(selectionCount))
      : t(TOOL_IDLE_HINTS[tool]))
  return (
    <div className="canvas-tool-hint" role="status" aria-live="polite" data-testid="canvas-tool-hint">
      <strong>{t(command ?? toolLabel(tool))}</strong>
      {shortcut && <kbd>{shortcut}</kbd>}
      <span aria-hidden="true">·</span>
      <span>{hint ? say(hint) : step}</span>
    </div>
  )
}

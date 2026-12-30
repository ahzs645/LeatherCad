import { updateDrawingCheck } from '../../ops/drawing-check-store'
import { COMMAND_HINTS, COMMAND_LABELS } from '../../ops/tool-shortcuts'
import { useTranslate } from '../../hooks/useTranslate'
import { useOptionalEditorToolActions, useOptionalEditorToolState } from '../../state/providers/EditorToolStateProvider'
import { useOptionalEditorUIApi } from '../../state/providers/EditorUIStateProvider'

const COMMANDS = ['trim', 'extend', 'offset', 'corner', 'stitch', 'mirror', 'tangent', 'spread', 'dart', 'leather'] as const

/** Phone buttons for the commands that are aimed on the drawing. */
export function EditCommandButtons() {
  const t = useTranslate()
  const mode = useOptionalEditorToolState()?.cadCommandMode ?? null
  const actions = useOptionalEditorToolActions()
  const ui = useOptionalEditorUIApi()
  if (!actions || !ui) return null
  return (
    <div className="group ribbon-section" data-section="Edit by pointing">
      {COMMANDS.map((command) => (
        <button
          key={command}
          type="button"
          data-testid={`command-${command}`}
          className={mode === command ? 'active' : ''}
          aria-pressed={mode === command}
          onClick={() => {
            actions.setActiveTool('pan')
            actions.setCadCommandMode(mode === command ? null : command)
            // The options cover the drawing, which is where the next tap goes.
            ui.actions.setShowMobileMenu(false)
            ui.actions.setStatus(mode === command ? t('Command ended') : `${t(COMMAND_LABELS[command])}: ${t(COMMAND_HINTS[command])}`)
          }}
        >
          {t(COMMAND_LABELS[command])}
        </button>
      ))}
      <button type="button" data-testid="command-check" onClick={() => {
          updateDrawingCheck({ open: true })
          ui.actions.setShowMobileMenu(false)
        }}>{t('Check the drawing')}</button>
    </div>
  )
}

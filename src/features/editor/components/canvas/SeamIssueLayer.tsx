import { useState } from 'react'
import type { AssemblyDiagnostic } from '../../assembly/assembly-diagnostics'
import { assemblyFixEdit, type AssemblyFixEdit } from '../../assembly/assembly-fixes'
import type { Viewport } from '../../cad/cad-types'
import { useAssemblyIssues } from '../../ops/assembly-issues'
import { useEditorDocumentActions } from '../../state/providers/EditorDocumentStateProvider'
import { useEditorLayerActions } from '../../state/providers/EditorLayerStateProvider'

type Pin = { key: string; x: number; y: number; issues: AssemblyDiagnostic[] }

/** One pin a place, however many problems meet there. */
function pinsFor(issues: readonly AssemblyDiagnostic[]): Pin[] {
  const pins = new Map<string, Pin>()
  for (const issue of issues) {
    for (const { x, y } of issue.locations ?? []) {
      const key = `${x.toFixed(1)}:${y.toFixed(1)}`
      const pin = pins.get(key) ?? { key, x, y, issues: [] }
      if (!pin.issues.includes(issue)) pin.issues.push(issue)
      pins.set(key, pin)
    }
  }
  return [...pins.values()]
}

const isError = (issue: AssemblyDiagnostic) => issue.severity === 'fatal' || issue.severity === 'error'

/**
 * Pins the assembly's problems to the places on the pattern that cause them.
 *
 * A pin stands above its point, so that the corner or edge it is about can
 * still be grabbed and put right.
 */
export function SeamIssueLayer({ viewport }: { viewport: Viewport }) {
  const issues = useAssemblyIssues()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const pins = pinsFor(issues)
  const openPin = pins.find((pin) => pin.key === openKey)
  const screen = (pin: Pin) => ({ left: viewport.x + pin.x * viewport.scale, top: viewport.y + pin.y * viewport.scale })
  if (pins.length === 0) {
    return null
  }
  return (
    <div className="seam-issue-layer">
      {pins.map((pin) => {
        const open = pin.key === openKey
        return (
          <div
            key={pin.key}
            className={`seam-issue ${pin.issues.some(isError) ? 'is-error' : 'is-warning'}`}
            style={screen(pin)}
          >
            <button
              type="button"
              className="seam-issue-pin"
              aria-expanded={open}
              aria-label={pin.issues.map((issue) => issue.message).join(' ')}
              title={pin.issues[0].message}
              onClick={() => setOpenKey(open ? null : pin.key)}
            >
              {pin.issues.length > 1 ? pin.issues.length : '!'}
            </button>
          </div>
        )
      })}
      {openPin && <SeamIssueCard issues={openPin.issues} at={screen(openPin)} onClose={() => setOpenKey(null)} />}
    </div>
  )
}

const CARD_WIDTH_PX = 230

function SeamIssueCard({ issues, at, onClose }: {
  issues: AssemblyDiagnostic[]
  at: { left: number; top: number }
  onClose: () => void
}) {
  const { setFaceJoins, setFoldLines, setHardwareMarkers, setPatternPieces, setSeamConnections } = useEditorDocumentActions()
  const { setLayers } = useEditorLayerActions()
  const apply = (edit: AssemblyFixEdit) => {
    if (edit.target === 'seams') setSeamConnections(edit.update)
    else if (edit.target === 'faceJoins') setFaceJoins(edit.update)
    else if (edit.target === 'folds') setFoldLines(edit.update)
    else if (edit.target === 'pieces') setPatternPieces(edit.update)
    else if (edit.target === 'hardware') setHardwareMarkers(edit.update)
    else setLayers(edit.update)
    onClose()
  }
  return (
    <div
      className="seam-issue-card"
      role="dialog"
      aria-label="Assembly issue"
      // Under its pin, but never past the edge of the canvas.
      style={{
        left: `clamp(8px, ${at.left - CARD_WIDTH_PX / 2}px, calc(100% - ${CARD_WIDTH_PX + 8}px))`,
        top: `clamp(8px, ${at.top + 8}px, calc(100% - 140px))`,
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      {issues.map((issue) => (
        <div key={issue.id}>
          <p>{issue.message}</p>
          {issue.suggestedFixes?.map((fix) => {
            const edit = assemblyFixEdit(issue, fix.action)
            return edit && (
              <button key={fix.action} type="button" onClick={() => apply(edit)}>
                {fix.label}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

import { useState } from 'react'
import type { FaceJoin, Layer, PiecePlacement3D, PocketContent, Shape, ThreePreviewSettings } from '../cad/cad-types'
import type { MoneyId } from '../fit/pocket-items'
import { sizeForMoney, widenToClose } from '../fit/resize'
import type { PieceDocument } from '../ops/piece-outline'
import { changesLocked } from '../ops/piece-change'
import type { DisplayUnit } from '../ops/unit-ops'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import { describeMoneySize, describeWidened } from '../workbench/what-fits-text'
import { usePieceWorkspace } from './canvas-interactions/usePieceWorkspace'
import { sayNow, translateNow } from '../ops/fill-text'

const NOTHING: PocketContent[] = []
const sentence = (reason: string) => sayNow('{text}.', { text: translateNow(reason) })
const LOCKED = ['Part of what has to change is locked. Unlock it first.']

/** Changes the pattern to what goes in it. Each press is one step to undo. */
export function useResize({ layers, placements, settings, onSetThreePreviewSettings, unit }: {
  layers: Layer[]
  placements: PiecePlacement3D[]
  settings: ThreePreviewSettings
  onSetThreePreviewSettings: (update: (previous: ThreePreviewSettings) => ThreePreviewSettings) => void
  unit: DisplayUnit
}) {
  const api = useOptionalEditorDocumentApi()
  const { workspace, applyDocument } = usePieceWorkspace(layers)
  /** What the last press did, for as long as the drawing is the one it made. */
  const [said, setSaid] = useState<{ lines: string[]; about: Shape[] } | null>(null)
  if (!api || !workspace) return null

  const { state, actions } = api
  const base = { thicknessMm: settings.thicknessMm, placements, contents: settings.contents ?? NOTHING }
  const put = (after: PieceDocument & { faceJoins: FaceJoin[] }, lines: string[]) => {
    if (changesLocked(workspace, after)) return setSaid({ lines: LOCKED.map(translateNow), about: state.shapes })
    applyDocument({ before: state, after })
    if (after.faceJoins !== state.faceJoins) actions.setFaceJoins(() => after.faceJoins)
    setSaid({ lines, about: after.shapes })
    return true
  }
  return {
    said: said?.about === state.shapes ? said.lines : [],
    drawnFor: settings.drawnFor ?? 'us',
    setDrawnFor: (drawnFor: MoneyId) => onSetThreePreviewSettings((previous) => ({ ...previous, drawnFor })),
    widen: () => {
      const result = widenToClose(state, base)
      if (!result.ok) setSaid({ lines: [sentence(result.reason)], about: state.shapes })
      else put(result.document, describeWidened(result, unit, translateNow))
    },
    sizeFor: (from: MoneyId, to: MoneyId) => {
      const result = sizeForMoney(state, from, to, base)
      if (!result.ok) return setSaid({ lines: [sentence(result.reason)], about: state.shapes })
      if (!put(result.document, describeMoneySize(result, from, to, unit, translateNow))) return
      onSetThreePreviewSettings((previous) => ({ ...previous, drawnFor: to, contents: result.contents.length > 0 ? result.contents : undefined }))
    },
  }
}

export type ResizeActions = ReturnType<typeof useResize>

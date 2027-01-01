import { useCallback, useMemo, useState } from 'react'
import { uid } from '../cad/cad-geometry'
import type { MakingPlan, StepChange } from '../cad/cad-types'
import { buildCuttingList } from '../ops/cutting-list'
import type { Tool } from '../ops/making-tools'
import { withoutOwnStep, withPlan, withStep } from '../ops/making-plan'
import { useOptionalEditorDocumentApi } from '../state/providers/EditorDocumentStateProvider'
import type { OpenClose } from './useOpening'
import { viewAtStep, type ShownStep } from '../three/step-view'
import type { ThreeBridgeDocument } from '../three/three-bridge-types'

const NONE: Tool[] = []

/** The steps of the drawing, and the one the model stands at. Which one that is, is only a way of looking. */
export function useMakingSteps({ enabled, isPresenting, document, openedAt, onSelect }: {
  enabled: boolean
  /** The steps are wanted for showing them to somebody. */
  isPresenting: boolean
  document: ThreeBridgeDocument
  openedAt: OpenClose['openedAt']
  /** Marks the pieces of a step on the drawing. */
  onSelect: (pieceIds: readonly string[]) => void
}) {
  const api = useOptionalEditorDocumentApi()
  const state = api?.state
  const setMaking = api?.actions.setMaking
  const [isOpen, setIsOpen] = useState(false)
  const [stepId, setStepId] = useState<string | null>(null)
  const isWanted = enabled && state !== undefined && (isOpen || stepId !== null || isPresenting)
  const { shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making } = state ?? {}
  const thicknessMm = state?.threePreviewSettings.thicknessMm ?? 1
  const list = useMemo(() => (isWanted ? buildCuttingList({
    objects: shapes!, lineTypes: lineTypes!, foldLines: foldLines!, patternPieces: patternPieces!, stitchHoles: stitchHoles!, hardwareMarkers: hardwareMarkers!, seamConnections: seamConnections!, faceJoins: faceJoins!, making,
  }, thicknessMm) : null), [isWanted, shapes, lineTypes, foldLines, patternPieces, stitchHoles, hardwareMarkers, seamConnections, faceJoins, making, thicknessMm])
  const steps = useMemo(() => list?.steps ?? [], [list])
  const index = steps.findIndex(({ id }) => id === stepId)
  const shown = useMemo<ShownStep | null>(() => (list && index >= 0 ? viewAtStep({ document, steps, index, study: list.study, openedAt }) : null), [document, index, list, openedAt, steps])

  const show = useCallback((id: string | null) => {
    setStepId(id)
    const step = steps.find((entry) => entry.id === id)
    // Marking everything would say nothing.
    const pieceIds = step?.parts.pieceIds ?? []
    onSelect(pieceIds.length < (patternPieces?.length ?? 0) ? pieceIds : [])
  }, [onSelect, patternPieces, steps])
  /** To the next step that is not hidden, forwards or back. */
  const go = (by: 1 | -1) => {
    for (let at = index + by; at >= 0 && at < steps.length; at += by) if (!steps[at].isHidden) return show(steps[at].id)
  }
  const change = (id: string, patch: StepChange) => setMaking?.((plan) => withStep(plan, id, patch))
  const setPlan = (patch: Partial<MakingPlan>) => setMaking?.((plan) => withPlan(plan, patch))
  const move = (id: string, by: 1 | -1) => {
    const order = steps.map((step) => step.id)
    const [from, to] = [order.indexOf(id), order.indexOf(id) + by]
    if (to < 0 || to >= order.length) return
    ;[order[from], order[to]] = [order[to], order[from]]
    setPlan({ order })
  }
  /** Behind the step that is shown, or at the end. */
  const add = (text: string) => {
    const id = `own:${uid()}`
    const order = steps.map((step) => step.id)
    order.splice(index >= 0 ? index + 1 : order.length, 0, id)
    setMaking?.((plan) => withPlan(plan, { own: [...(plan?.own ?? []), { id, text: text.slice(0, 500) }], order }))
  }
  return {
    enabled, list, isOpen, setIsOpen, tools: list?.tools ?? NONE, threadMm: list?.thread?.usualMm ?? null, steps, index, shown, plan: making, show, go, change, setPlan, move, add,
    remove: (id: string) => setMaking?.((plan) => withoutOwnStep(plan, id)),
    reset: () => setPlan({ order: undefined, changes: undefined }),
  }
}

export type MakingSteps = ReturnType<typeof useMakingSteps>

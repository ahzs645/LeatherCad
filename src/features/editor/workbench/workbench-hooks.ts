import { useMemo } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import type {
  DocumentBrowserModelParams,
  InspectorContext,
  RibbonCommandGroup,
  WorkbenchRibbonTab,
} from './workbench-types'
import type { HardwareMarker, PatternPiece, Shape, StitchHole } from '../cad/cad-types'
import {
  buildDocumentBrowserModel,
  buildInspectorContext,
  buildQuickActions,
  buildRibbonModel,
} from './workbench-models'

export function useDocumentBrowserModel(params: DocumentBrowserModelParams) {
  const t = useTranslate()
  return useMemo(() => buildDocumentBrowserModel(params, t), [params, t])
}

export function useInspectorModel(params: {
  selectedShapes: Shape[]
  selectedPatternPiece: PatternPiece | null
  selectedStitchHole: StitchHole | null
  selectedHardwareMarker: HardwareMarker | null
}): InspectorContext {
  const t = useTranslate()
  return useMemo(() => buildInspectorContext(params, t), [params, t])
}

export function useRibbonModel(params: {
  activeTab: WorkbenchRibbonTab
  canUndo: boolean
  canRedo: boolean
  canPaste: boolean
  selectedShapeCount: number
  selectedPatternPiece: boolean
  selectedStitchHole: boolean
  gridSnapEnabled?: boolean
  objectSnapEnabled?: boolean
  guideSnapEnabled?: boolean
}): RibbonCommandGroup[] {
  return useMemo(() => buildRibbonModel(params), [params])
}

export function useQuickActions(params: { canUndo: boolean; canRedo: boolean }) {
  return useMemo(() => buildQuickActions(params), [params])
}

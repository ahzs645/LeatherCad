import type {
  PatternPiece,
  PieceGrainline,
  PieceLabel,
  PiecePlacementLabel,
  PieceNotch,
  PieceSeamAllowance,
  SeamConnection,
} from '../cad/cad-types'
import type { SeamSide, SeamSideMeasure } from '../assembly/seam-spans'
import { ModalWindow } from './ModalWindow'
import { PieceInspectorContent } from './PieceInspectorContent'
import { useTranslate } from '../hooks/useTranslate'
import './PieceInspectorModal.css'
import type { InternalPath } from '../ops/pattern-piece-ops'

type PieceSeamConnectionEntry = {
  connection: SeamConnection
  counterpartPieceName: string
  sides?: Record<SeamSide, SeamSideMeasure>
}

export type PieceInspectorModalProps = {
  open: boolean
  piece: PatternPiece | null
  grainline: PieceGrainline | null
  pieceLabel: PieceLabel | null
  patternLabel: PieceLabel | null
  seamAllowance: PieceSeamAllowance | null
  seamConnections: PieceSeamConnectionEntry[]
  notches: PieceNotch[]
  placementLabels: PiecePlacementLabel[]
  edgeCount: number
  internalPaths: InternalPath[]
  selectedInternalShapeIds: Set<string>
  onClose: () => void
  onUpdatePiece: (patch: Partial<PatternPiece>) => void
  onToggleInternalPath: (shapeIds: string[], included: boolean) => void
  onUpdateGrainline: (patch: Partial<PieceGrainline>) => void
  onUpdatePieceLabel: (patch: Partial<PieceLabel>) => void
  onUpdatePatternLabel: (patch: Partial<PieceLabel>) => void
  onUpdateSeamAllowance: (patch: Partial<PieceSeamAllowance>) => void
  onUpdateSeamConnection: (connectionId: string, patch: Partial<SeamConnection>) => void
  onDeleteSeamConnection: (connectionId: string) => void
  onUpdateNotch: (notchId: string, patch: Partial<PieceNotch>) => void
  onDeleteNotch: (notchId: string) => void
  onAddPlacementLabel: () => void
  onUpdatePlacementLabel: (labelId: string, patch: Partial<PiecePlacementLabel>) => void
  onDeletePlacementLabel: (labelId: string) => void
}

export function PieceInspectorModal({
  open,
  piece,
  grainline,
  pieceLabel,
  patternLabel,
  seamAllowance,
  seamConnections,
  notches,
  placementLabels,
  edgeCount,
  internalPaths,
  selectedInternalShapeIds,
  onClose,
  onUpdatePiece,
  onToggleInternalPath,
  onUpdateGrainline,
  onUpdatePieceLabel,
  onUpdatePatternLabel,
  onUpdateSeamAllowance,
  onUpdateSeamConnection,
  onDeleteSeamConnection,
  onUpdateNotch,
  onDeleteNotch,
  onAddPlacementLabel,
  onUpdatePlacementLabel,
  onDeletePlacementLabel,
}: PieceInspectorModalProps) {
  const t = useTranslate()
  if (!open || !piece) {
    return null
  }

  return (
    <ModalWindow title={t('Pattern piece inspector')} subtitle={piece.name} className="piece-inspector-window" onClose={onClose}>
      <PieceInspectorContent
        piece={piece}
        grainline={grainline}
        pieceLabel={pieceLabel}
        patternLabel={patternLabel}
        seamAllowance={seamAllowance}
        seamConnections={seamConnections}
        notches={notches}
        placementLabels={placementLabels}
        edgeCount={edgeCount}
        internalPaths={internalPaths}
        selectedInternalShapeIds={selectedInternalShapeIds}
        onUpdatePiece={onUpdatePiece}
        onToggleInternalPath={onToggleInternalPath}
        onUpdateGrainline={onUpdateGrainline}
        onUpdatePieceLabel={onUpdatePieceLabel}
        onUpdatePatternLabel={onUpdatePatternLabel}
        onUpdateSeamAllowance={onUpdateSeamAllowance}
        onUpdateSeamConnection={onUpdateSeamConnection}
        onDeleteSeamConnection={onDeleteSeamConnection}
        onUpdateNotch={onUpdateNotch}
        onDeleteNotch={onDeleteNotch}
        onAddPlacementLabel={onAddPlacementLabel}
        onUpdatePlacementLabel={onUpdatePlacementLabel}
        onDeletePlacementLabel={onDeletePlacementLabel}
      />
    </ModalWindow>
  )
}

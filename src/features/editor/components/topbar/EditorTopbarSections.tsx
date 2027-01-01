import { showPatternLibrary } from '../../ops/pattern-library-store'
import { showWalletStudio } from '../../wallet-reference/studio-store'
import { FaceJoinList } from '../FaceJoinBar'
import { LanguageSelector } from '../LanguageSelector'
import { useTranslate } from '../../hooks/useTranslate'
import { useState } from 'react'
import { clamp } from '../../cad/cad-geometry'
import { MOBILE_OPTIONS_TABS } from '../../editor-constants'
import type {
  MobileFileAction,
  MobileLayerAction,
} from '../../editor-types'
import { describeSeamConnection, seamsInSewOrder } from '../../assembly/seam-spans'
import { StitchHolePanel } from '../StitchHolePanel'
import type { EditorTopbarProps } from './EditorTopbar.types'
import { ThemeModeToggle } from './ThemeModeToggle'
import { fillText } from '../../ops/fill-text'

/**
 * The mobile actions that are useful but not per-stroke. Keeping them out of the
 * always-visible bar is what lets that bar stay one row tall.
 */
export function MobileQuickActions({
  onOpenPrecisionModal,
  onOpenProjectMemoModal,
  onOpenTemplateRepositoryModal,
  onOpenLoadJson,
  onSaveJson,
  onOpenExportModal,
  onOpenFileTools,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group mobile-quick-actions">
      <div className="mobile-direct-file-actions" role="group" aria-label={t('Common file actions')}>
        <button type="button" onClick={onOpenLoadJson}>{t('Open')}</button>
        <button type="button" onClick={onSaveJson}>{t('Save')}</button>
        <button type="button" onClick={onOpenExportModal}>{t('Export')}</button>
        {onOpenFileTools && <button type="button" onClick={onOpenFileTools}>{t('File tools')}</button>}
      </div>
      <button type="button" onClick={onOpenPrecisionModal}>
        {t('Precision')}
      </button>
      <button type="button" onClick={onOpenProjectMemoModal}>
        {t('Project memo')}
      </button>
      <button type="button" onClick={onOpenTemplateRepositoryModal}>
        {t('Catalog')}
      </button>
      <LanguageSelector compact />
    </div>
  )
}

/**
 * Pieces and seams for the compact shell.
 *
 * The workbench's document tree is desktop-only, and every route to creating a
 * piece or opening the piece inspector ran through it — so on a phone the Seam
 * tool had nothing to connect and nothing to show. This is the same three
 * actions in a form the phone can render: make a piece, pick one, and see the
 * seams that join it.
 */
export function MobilePiecesSection({
  patternPieces,
  seamConnections,
  selectedPatternPieceId,
  selectedSeamId,
  canCreatePatternPiece,
  onCreatePatternPieceFromSelection,
  onSelectPatternPiece,
  onOpenPieceInspector,
  onSelectSeam,
  onDeleteSeamConnection,
}: EditorTopbarProps) {
  const t = useTranslate()
  const pieceNameById = new Map(patternPieces.map((piece) => [piece.id, piece.name]))

  return (
    <div className="group mobile-pieces-section">
      <div className="mobile-pieces-actions">
        <button
          type="button"
          onClick={onCreatePatternPieceFromSelection}
          disabled={!canCreatePatternPiece}
          title={
            t(canCreatePatternPiece
              ? 'Create a pattern piece from the selected closed outline'
              : 'Select a closed outline first')
          }
        >
          {t('Create piece')}
        </button>
        <button type="button" onClick={onOpenPieceInspector} disabled={selectedPatternPieceId === null}>
          {t('Edit piece')}
        </button>
      </div>

      {patternPieces.length === 0 ? (
        <p className="hint">
          {t('No pattern pieces yet. Select a closed outline on the canvas, then Create piece.')}
        </p>
      ) : (
        <ul className="mobile-pieces-list">
          {patternPieces.map((piece) => (
            <li key={piece.id}>
              <button
                type="button"
                className={selectedPatternPieceId === piece.id ? 'active' : ''}
                onClick={() => onSelectPatternPiece(piece.id)}
              >
                <span>{piece.name}</span>
                <span className="mobile-pieces-meta">{piece.code ?? `${piece.quantity}x`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mobile-pieces-heading">{fillText(t('Seams ({count})'), { count: seamConnections.length })}</h3>
      {seamConnections.length === 0 ? (
        <p className="hint">
          {t('No seams yet. Pick the Seam tool, then tap one piece edge and the edge it joins.')}
        </p>
      ) : (
        <ul className="mobile-pieces-list">
          {seamsInSewOrder(seamConnections).map((seam, index) => (
            <li key={seam.id}>
              <button
                type="button"
                className={selectedSeamId === seam.id ? 'active' : ''}
                onClick={() => onSelectSeam(seam.id)}
              >
                <span>{`${index + 1}. ${describeSeamConnection(seam, pieceNameById)}`}</span>
                <span className="mobile-pieces-meta">{t(seam.kind)}</span>
              </button>
              <button
                type="button"
                className="mobile-pieces-delete"
                aria-label={fillText(t('Delete {name}'), { name: describeSeamConnection(seam, pieceNameById) })}
                onClick={() => onDeleteSeamConnection(seam.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <FaceJoinList />
    </div>
  )
}

export function MobileOptionsTabs({
  mobileOptionsTab,
  onSetMobileOptionsTab,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group mobile-options-tabs">
      {MOBILE_OPTIONS_TABS.map((tab) => (
        <button
          key={tab.value}
          className={mobileOptionsTab === tab.value ? 'active' : ''}
          onClick={() => onSetMobileOptionsTab(tab.value)}
        >
          {t(tab.label)}
        </button>
      ))}
    </div>
  )
}

export function WorkspaceViewSection({
  sketchWorkspaceMode,
  onSetSketchWorkspaceMode,
  showDimensions,
  onToggleDimensions,
  gridBackgroundMode,
  onSetGridBackgroundLight,
  onSetGridBackgroundDark,
  isMobileLayout,
  themeMode,
  onSetThemeMode,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group zoom-controls ribbon-section" data-section="View">
      <div className="view-mode-toggle" role="tablist" aria-label={t('Workspace view mode')}>
        <button className={sketchWorkspaceMode === 'assembly' ? 'active' : ''} onClick={() => onSetSketchWorkspaceMode('assembly')}>
          {t('Assembly')}
        </button>
        <button className={sketchWorkspaceMode === 'sketch' ? 'active' : ''} onClick={() => onSetSketchWorkspaceMode('sketch')}>
          {t('Sketch focus')}
        </button>
      </div>
      <button onClick={onToggleDimensions}>{t(showDimensions ? 'Hide dimensions' : 'Show dimensions')}</button>
      <div className="view-mode-toggle" role="group" aria-label={t('Grid background')}>
        <button
          className={gridBackgroundMode === 'light' ? 'active' : ''}
          onClick={onSetGridBackgroundLight}
          title={t('Set grid background to white')}
        >
          {t('Grid: white')}
        </button>
        <button
          className={gridBackgroundMode === 'dark' ? 'active' : ''}
          onClick={onSetGridBackgroundDark}
          title={t('Set grid background to black')}
        >
          {t('Grid: black')}
        </button>
      </div>
      {isMobileLayout && (
        <ThemeModeToggle
          themeMode={themeMode}
          onSetThemeMode={onSetThemeMode}
          className="mobile-theme-toggle"
        />
      )}
    </div>
  )
}

export function TransformSection({
  selectedShapeCount,
  onAlignSelectionLeft,
  onAlignSelectionRight,
  onAlignSelectionTop,
  onAlignSelectionBottom,
  onAlignSelectionMiddleH,
  onAlignSelectionMiddleV,
  onFlipSelectionHorizontally,
  onFlipSelectionVertically,
  onReverseSelectedPaths,
  onSpecifyRotationAngle,
  onSpecifyScaleRatio,
  onSpecifyScaleRatioVertically,
  onSpecifyScaleRatioHorizontally,
  hasCustomRotationPivot,
  onClearRotationCenter,
  onSetAsRotationCenter,
  hasCustomSnapPoint,
  onClearSnapPoint,
  onSetAsSnapPoint,
  onMakeSelectedLineHorizontal,
  onMakeSelectedLineVertical,
  onCenterLineBetweenSelection,
  onEditSelectedLineAngle,
  onDeleteDuplicates,
  onSplitIntoN,
  onDrawBoundaryAroundSelection,
  onFilletSelectedCorner,
  onDistanceMarkSelectedPath,
  onConvertSelectionToPath,
  onConvertACopyToPath,
  onNotchSelectedShape,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group transform-controls ribbon-section" data-section="Transform">
      <button onClick={onAlignSelectionLeft} disabled={selectedShapeCount < 2}>{t('Align L')}</button>
      <button onClick={onAlignSelectionRight} disabled={selectedShapeCount < 2}>{t('Align R')}</button>
      <button onClick={onAlignSelectionTop} disabled={selectedShapeCount < 2}>{t('Align T')}</button>
      <button onClick={onAlignSelectionBottom} disabled={selectedShapeCount < 2}>{t('Align B')}</button>
      <button onClick={onAlignSelectionMiddleH} disabled={selectedShapeCount < 2}>{t('Center H')}</button>
      <button onClick={onAlignSelectionMiddleV} disabled={selectedShapeCount < 2}>{t('Center V')}</button>
      <button onClick={onFlipSelectionHorizontally} disabled={selectedShapeCount === 0}>{t('Flip H')}</button>
      <button onClick={onFlipSelectionVertically} disabled={selectedShapeCount === 0}>{t('Flip V')}</button>
      <button onClick={onReverseSelectedPaths} disabled={selectedShapeCount === 0}>{t('Reverse path')}</button>
      <button onClick={onSpecifyRotationAngle} disabled={selectedShapeCount === 0}>{t('Rotate…')}</button>
      <button onClick={onSpecifyScaleRatio} disabled={selectedShapeCount === 0}>{t('Scale…')}</button>
      <button onClick={onSpecifyScaleRatioHorizontally} disabled={selectedShapeCount === 0}>{t('Scale X…')}</button>
      <button onClick={onSpecifyScaleRatioVertically} disabled={selectedShapeCount === 0}>{t('Scale Y…')}</button>
      <button
        onClick={hasCustomRotationPivot ? onClearRotationCenter : onSetAsRotationCenter}
        disabled={selectedShapeCount === 0 && !hasCustomRotationPivot}
        title={t(hasCustomRotationPivot ? 'Custom rotation pivot active — click to clear' : 'Set selection center as rotation pivot')}
      >
        {t(hasCustomRotationPivot ? 'Clear pivot' : 'Set pivot')}
      </button>
      <button
        onClick={hasCustomSnapPoint ? onClearSnapPoint : onSetAsSnapPoint}
        disabled={selectedShapeCount === 0 && !hasCustomSnapPoint}
        title={t(hasCustomSnapPoint ? 'Custom snap anchor active — click to clear' : 'Set selection center as snap anchor')}
      >
        {t(hasCustomSnapPoint ? 'Clear snap pt' : 'Set snap pt')}
      </button>
      <button onClick={onMakeSelectedLineHorizontal} disabled={selectedShapeCount === 0}>{t('Make horiz')}</button>
      <button onClick={onMakeSelectedLineVertical} disabled={selectedShapeCount === 0}>{t('Make vert')}</button>
      <button onClick={onCenterLineBetweenSelection} disabled={selectedShapeCount !== 2}>{t('Center line')}</button>
      <button onClick={onEditSelectedLineAngle} disabled={selectedShapeCount === 0}>{t('Edit angle…')}</button>
      <button onClick={onDeleteDuplicates}>{t('Dedupe')}</button>
      <button onClick={onSplitIntoN} disabled={selectedShapeCount === 0}>{t('Split N…')}</button>
      <button onClick={onDrawBoundaryAroundSelection} disabled={selectedShapeCount === 0}>{t('Boundary')}</button>
      <button onClick={onFilletSelectedCorner} disabled={selectedShapeCount !== 2}>{t('Fillet…')}</button>
      <button onClick={onDistanceMarkSelectedPath} disabled={selectedShapeCount !== 1}>
        {t('Distance marks…')}
      </button>
      <button onClick={onConvertSelectionToPath} disabled={selectedShapeCount === 0}>
        {t('→ Path')}
      </button>
      <button onClick={onConvertACopyToPath} disabled={selectedShapeCount === 0}>
        {t('Copy → path')}
      </button>
      <button onClick={onNotchSelectedShape} disabled={selectedShapeCount !== 1}>
        {t('Notch (Kama)…')}
      </button>
    </div>
  )
}

export function LineTypeSection({
  activeLineType,
  lineTypes,
  onSetActiveLineTypeId,
  onToggleActiveLineTypeVisibility,
  onOpenLineTypePalette,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group line-type-controls ribbon-section" data-section="Line types">
      <span className="line-type-label">{t('Line type')}</span>
      <select
        className="line-type-select"
        value={activeLineType?.id ?? ''}
        onChange={(event) => onSetActiveLineTypeId(event.target.value)}
      >
        {lineTypes.map((lineType) => (
          <option key={lineType.id} value={lineType.id}>
            {lineType.name}
            {` [${t(lineType.role)}]`}
            {t(lineType.visible ? '' : ' (hidden)')}
          </option>
        ))}
      </select>
      <button onClick={onToggleActiveLineTypeVisibility} disabled={!activeLineType}>
        {t(activeLineType?.visible ? 'Hide type' : 'Show type')}
      </button>
      <button onClick={onOpenLineTypePalette}>{t('Palette')}</button>
    </div>
  )
}

export function StitchSection({
  stitchHoleDefaults,
  onUpdateStitchHoleDefaults,
  displayUnit,
  stitchPitchMm,
  onSetStitchPitchMm,
  stitchVariablePitchStartMm,
  stitchVariablePitchEndMm,
  onSetStitchVariablePitchStartMm,
  onSetStitchVariablePitchEndMm,
  stitchAutoPitchSettings,
  onUpdateStitchAutoPitchSettings,
  onAutoPlacePreferredPitchStitchHoles,
  onAutoPlaceFixedPitchStitchHoles,
  onAutoPlaceVariablePitchStitchHoles,
  onAutoPlaceEvenlySpacedStitchHoles,
  onResequenceSelectedStitchHoles,
  onReverseSelectedStitchHoles,
  onSelectNextStitchHole,
  onFixStitchHoleOrderFromSelected,
  onFixReverseStitchHoleOrderFromSelected,
  showStitchSequenceLabels,
  onToggleStitchSequenceLabels,
  onCountStitchHolesOnSelectedShapes,
  onDeleteStitchHolesOnSelectedShapes,
  onChangeStitchHoleShapeOnSelectedShapes,
  onClearAllStitchHoles,
  selectedShapeCount,
  selectedHoleCount,
  stitchHoleCount,
  hasSelectedStitchHole,
}: EditorTopbarProps) {
  return (
    <div className="ribbon-section ribbon-stitch" data-section="Stitching">
      <StitchHolePanel
        holeDefaults={stitchHoleDefaults}
        onUpdateHoleDefaults={onUpdateStitchHoleDefaults}
        displayUnit={displayUnit}
        pitchMm={stitchPitchMm}
        onChangePitchMm={(nextPitch) => onSetStitchPitchMm(clamp(nextPitch || 0, 0.2, 100))}
        variablePitchStartMm={stitchVariablePitchStartMm}
        variablePitchEndMm={stitchVariablePitchEndMm}
        onChangeVariablePitchStartMm={(nextPitch) => onSetStitchVariablePitchStartMm(clamp(nextPitch || 0, 0.2, 100))}
        onChangeVariablePitchEndMm={(nextPitch) => onSetStitchVariablePitchEndMm(clamp(nextPitch || 0, 0.2, 100))}
        autoPitchSettings={stitchAutoPitchSettings}
        onUpdateAutoPitchSettings={onUpdateStitchAutoPitchSettings}
        onAutoPlacePreferredPitch={onAutoPlacePreferredPitchStitchHoles}
        onAutoPlaceFixedPitch={onAutoPlaceFixedPitchStitchHoles}
        onAutoPlaceVariablePitch={onAutoPlaceVariablePitchStitchHoles}
        onAutoPlaceEvenlySpaced={onAutoPlaceEvenlySpacedStitchHoles}
        onResequenceSelected={onResequenceSelectedStitchHoles}
        onReverseSelected={onReverseSelectedStitchHoles}
        onSelectNextHole={onSelectNextStitchHole}
        onFixOrderFromSelected={onFixStitchHoleOrderFromSelected}
        onFixReverseOrderFromSelected={onFixReverseStitchHoleOrderFromSelected}
        showSequenceLabels={showStitchSequenceLabels}
        onToggleSequenceLabels={onToggleStitchSequenceLabels}
        onCountSelected={onCountStitchHolesOnSelectedShapes}
        onDeleteOnSelected={onDeleteStitchHolesOnSelectedShapes}
        onChangeShapeOnSelected={onChangeStitchHoleShapeOnSelectedShapes}
        onClearAll={onClearAllStitchHoles}
        selectedShapeCount={selectedShapeCount}
        selectedHoleCount={selectedHoleCount}
        totalHoleCount={stitchHoleCount}
        hasSelectedHole={hasSelectedStitchHole}
      />
    </div>
  )
}

export function LayerSection({
  isMobileLayout,
  activeLayer,
  layers,
  layerStackLevels,
  onSetActiveLayerId,
  onClearDraft,
  mobileLayerAction,
  onSetMobileLayerAction,
  onRunMobileLayerAction,
  onAddLayer,
  onRenameActiveLayer,
  onToggleLayerVisibility,
  onToggleLayerLock,
  onMoveLayerUp,
  onMoveLayerDown,
  onDeleteLayer,
  onShowAllLayers,
  onHideOtherLayers,
  onMergeActiveLayerIntoBelow,
  onFlattenAllLayers,
  onOpenLayerColorModal,
  selectedShapeCount,
  onActivateLayerOfSelectedShape,
  onHighlightShapesOnCurrentLayer,
  onMoveSelectionToAnotherLayer,
  onMoveSelectionToLayerBelow,
  onDuplicateSelectionOnLayerBelow,
  onToggleLayerIgnored,
  onToggleIndependentLayer,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group layer-controls ribbon-section" data-section="Layers">
      <span className="layer-label">{t('Layer')}</span>
      <select
        className="layer-select"
        value={activeLayer?.id ?? ''}
        onChange={(event) => {
          onSetActiveLayerId(event.target.value)
          onClearDraft()
        }}
      >
        {layers.map((layer, index) => (
          <option key={layer.id} value={layer.id}>
            {index + 1}. {layer.name}
            {` [z${layerStackLevels[layer.id] ?? index}]`}
            {t(layer.visible ? '' : ' (hidden)')}
            {t(layer.locked ? ' (locked)' : '')}
          </option>
        ))}
      </select>
      {isMobileLayout ? (
        <div className="group mobile-action-row">
          <select
            className="action-select"
            value={mobileLayerAction}
            onChange={(event) => onSetMobileLayerAction(event.target.value as MobileLayerAction)}
          >
            <option value="add">{t('Add layer')}</option>
            <option value="rename">{t('Rename layer')}</option>
            <option value="toggle-visibility">{t(activeLayer?.visible ? 'Hide layer' : 'Show layer')}</option>
            <option value="toggle-lock">{t(activeLayer?.locked ? 'Unlock layer' : 'Lock layer')}</option>
            <option value="move-up">{t('Move layer up')}</option>
            <option value="move-down">{t('Move layer down')}</option>
            <option value="delete">{t('Delete layer')}</option>
            <option value="show-all">{t('Show all layers')}</option>
            <option value="hide-others">{t('Hide other layers')}</option>
            <option value="merge-below">{t('Merge into below')}</option>
            <option value="flatten-all">{t('Flatten all layers')}</option>
            <option value="colors">{t('Layer colors')}</option>
          </select>
          <button onClick={onRunMobileLayerAction} disabled={layers.length === 0}>
            {t('Apply')}
          </button>
        </div>
      ) : (
        <>
          <button onClick={onAddLayer}>{t('+ Layer')}</button>
          <button onClick={onRenameActiveLayer} disabled={!activeLayer}>
            {t('Rename')}
          </button>
          <button onClick={onToggleLayerVisibility} disabled={!activeLayer}>
            {t(activeLayer?.visible ? 'Hide' : 'Show')}
          </button>
          <button onClick={onToggleLayerLock} disabled={!activeLayer}>
            {t(activeLayer?.locked ? 'Unlock' : 'Lock')}
          </button>
          <button onClick={onMoveLayerUp} disabled={!activeLayer || layers.length < 2}>
            {t('Up')}
          </button>
          <button onClick={onMoveLayerDown} disabled={!activeLayer || layers.length < 2}>
            {t('Down')}
          </button>
          <button onClick={onDeleteLayer} disabled={!activeLayer || layers.length < 2}>
            {t('Delete')}
          </button>
          <button
            onClick={onShowAllLayers}
            disabled={layers.length === 0}
            title={t('Show every layer')}
          >
            {t('Show all')}
          </button>
          <button
            onClick={onHideOtherLayers}
            disabled={!activeLayer || layers.length < 2}
            title={t('Hide every layer except the active layer')}
          >
            {t('Hide others')}
          </button>
          <button
            onClick={onMergeActiveLayerIntoBelow}
            disabled={!activeLayer || layers.length < 2}
            title={t('Merge the active layer into the layer directly below it')}
          >
            {t('Merge below')}
          </button>
          <button
            onClick={onFlattenAllLayers}
            disabled={layers.length < 2}
            title={t('Move all layer contents onto the active layer and remove the other layers')}
          >
            {t('Flatten all')}
          </button>
          <button onClick={onOpenLayerColorModal} disabled={layers.length === 0}>
            {t('Colors')}
          </button>
          <button
            onClick={onActivateLayerOfSelectedShape}
            disabled={selectedShapeCount === 0}
            title={t('Activate the layer containing the selected shape')}
          >
            {t('Activate selected')}
          </button>
          <button
            onClick={onHighlightShapesOnCurrentLayer}
            disabled={!activeLayer}
            title={t('Select all shapes on the active layer')}
          >
            {t('Highlight layer')}
          </button>
          <button
            onClick={onMoveSelectionToAnotherLayer}
            disabled={selectedShapeCount === 0 || layers.length < 2}
            title={t('Move selection to another layer by name')}
          >
            {t('Move to layer…')}
          </button>
          <button
            onClick={onMoveSelectionToLayerBelow}
            disabled={selectedShapeCount === 0 || layers.length < 2}
            title={t('Move selection to the layer directly below the active one')}
          >
            {t('Move to below')}
          </button>
          <button
            onClick={onDuplicateSelectionOnLayerBelow}
            disabled={selectedShapeCount === 0 || layers.length < 2}
            title={t('Duplicate selection onto the layer directly below the active one')}
          >
            {t('Duplicate to below')}
          </button>
          <button
            onClick={onToggleLayerIgnored}
            disabled={!activeLayer}
            title={t('Toggle whether the active layer is ignored by operations')}
          >
            {t(activeLayer?.ignored ? 'Unignore' : 'Ignore')}
          </button>
          <button
            onClick={onToggleIndependentLayer}
            disabled={!activeLayer}
            title={t('Toggle whether the active layer is independent of linked-group transforms')}
          >
            {t(activeLayer?.independent ? 'Make linked' : 'Make independent')}
          </button>
        </>
      )}
    </div>
  )
}

export function LeatherCatalogSection({
  catalogRepository,
  selectedCatalogShopId,
  onSelectCatalogShop,
  onOpenTemplateRepositoryModal,
}: Pick<EditorTopbarProps, 'catalogRepository' | 'selectedCatalogShopId' | 'onSelectCatalogShop' | 'onOpenTemplateRepositoryModal'>) {
  const t = useTranslate()
  const [groupId, setGroupId] = useState<string | null>(null)
  const [itemId, setItemId] = useState<string | null>(null)
  const selectedShop = catalogRepository.find((shop) => shop.id === selectedCatalogShopId) ?? null
  const groups = selectedShop?.groups ?? []
  const selectedGroup = groups.find((group) => group.id === groupId) ?? groups[0] ?? null
  const items = selectedGroup?.items ?? []
  const selectedItem = items.find((item) => item.id === itemId) ?? items[0] ?? null
  return (
    <div className="group leather-catalog-controls ribbon-section" data-section="Leather">
      <label className="field-row">
        <span>{t('Shop')}</span>
        <select
          className="action-select"
          value={selectedCatalogShopId ?? ''}
          onChange={(event) => {
            const id = event.target.value || null
            onSelectCatalogShop(id ?? '')
            setGroupId(null)
            setItemId(null)
          }}
        >
          <option value="">{t('— pick a shop —')}</option>
          {catalogRepository.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {shop.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field-row">
        <span>{t('Brand')}</span>
        <select
          className="action-select"
          value={selectedGroup?.id ?? ''}
          disabled={groups.length === 0}
          onChange={(event) => {
            setGroupId(event.target.value || null)
            setItemId(null)
          }}
        >
          <option value="">{t('— pick a brand —')}</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
      </label>
      <label className="field-row">
        <span>{t('Item')}</span>
        <select
          className="action-select"
          value={selectedItem?.id ?? ''}
          disabled={items.length === 0}
          onChange={(event) => setItemId(event.target.value || null)}
        >
          <option value="">{t('— pick an item —')}</option>
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={!selectedItem}
        onClick={() => {
          if (selectedShop) onSelectCatalogShop(selectedShop.id)
          onOpenTemplateRepositoryModal()
        }}
        title={t('Open this item in the Template Repository → Catalog tab')}
      >
        {t('Open in repository…')}
      </button>
    </div>
  )
}

export function FileSection({
  isMobileLayout,
  mobileFileAction,
  onSetMobileFileAction,
  onRunMobileFileAction,
  onOpenLoadJson,
  onOpenImportSvg,
  onOpenTracingImport,
  onOpenPatternPdfImport,
  showThreePreview,
  onOpenInNewTab,
  onOpenExportModal,
  onOpenPatternToolsModal,
  onOpenLocalProjectsModal,
  onOpenTemplateRepositoryModal,
  onOpenTracingModal,
  hasTracingOverlays,
  onResetDocument,
  onCloseProject,
  onAddBackdrop,
  onOpenFontListModal,
  onOpenSecretFeatures,
  onOpenOptionsModal,
  onImportTranslation,
  onStampSimulator,
  selectedShapeCount,
  onClearAll,
  onSelectConnectedChain,
  onOpenLengthAdjustModal,
}: EditorTopbarProps) {
  const t = useTranslate()
  return (
    <div className="group file-controls ribbon-section" data-section="Output">
      {isMobileLayout ? (
        <div className="group mobile-action-row">
          <select
            className="action-select"
            value={mobileFileAction}
            onChange={(event) => onSetMobileFileAction(event.target.value as MobileFileAction)}
          >
            <optgroup label={t('Inputs')}>
              <option value="load-json">{t('Load JSON / LCC')}</option>
              <option value="import-svg">{t('Import SVG')}</option>
              <option value="pattern-library">{t('Pattern library')}</option>
              <option value="wallet-studio">{t('Wallet studio')}</option>
              <option value="import-tracing">{t('Import image / PDF tracing')}</option>
              <option value="photo-trace">{t('Photo to lines')}</option>
              <option value="import-pattern-pdf">{t('Import pattern PDF')}</option>
            </optgroup>
            <optgroup label={t('Exports')}>
              <option value="save-json">{t('Save JSON')}</option>
              <option value="save-lcc">{t('Save LCC')}</option>
              <option value="export-svg">{t('Export SVG')}</option>
              <option value="export-pdf">{t('Export PDF')}</option>
              <option value="export-dxf">{t('Export DXF')}</option>
              <option value="export-options">{t('Export options')}</option>
              <option value="print-preview">{t('Print preview')}</option>
              <option value="cutting-list">{t('Cutting list')}</option>
              <option value="instructions">{t('Making instructions')}</option>
              <option value="closure-library">{t('Magnet library')}</option>
            </optgroup>
            <optgroup label={t('Tools')}>
              <option value="file-tools">{t('File tools')}</option>
              <option value="local-projects">{t('Local projects')}</option>
              <option value="template-repository">{t('Template repository')}</option>
              <option value="pattern-tools">{t('Pattern tools')}</option>
              <option value="pattern-generators">{t('Pattern generators')}</option>
            </optgroup>
            <optgroup label={t('Edit')}>
              <option value="undo">{t('Undo')}</option>
              <option value="redo">{t('Redo')}</option>
              <option value="copy">{t('Copy selection')}</option>
              <option value="paste">{t('Paste')}</option>
              <option value="delete">{t('Delete selection')}</option>
            </optgroup>
            <optgroup label={t('View / reset')}>
              <option value="toggle-3d">{t(showThreePreview ? 'Hide 3D panel' : 'Show 3D panel')}</option>
              <option value="clear">{t('Clear document')}</option>
            </optgroup>
          </select>
          <button onClick={onRunMobileFileAction}>{t('Apply')}</button>
        </div>
      ) : (
        <>
          <div className="file-action-cluster" role="group" aria-label={t('Input actions')}>
            <span className="file-action-cluster-label">{t('Inputs')}</span>
            <div className="file-action-row">
              <button onClick={onOpenLoadJson}>{t('Load JSON / LCC')}</button>
              <button onClick={onOpenImportSvg}>{t('Import SVG')}</button>
              <button onClick={() => showPatternLibrary(true)}>{t('Pattern library')}</button>
              <button onClick={() => showWalletStudio()}>{t('Wallet studio')}</button>
              <button onClick={onOpenTracingImport}>{t('Import tracing (image / PDF)')}</button>
              <button onClick={onOpenPatternPdfImport}>{t('Import pattern PDF')}</button>
            </div>
          </div>
          <div className="file-action-cluster" role="group" aria-label={t('Export actions')}>
            <span className="file-action-cluster-label">{t('Exports')}</span>
            <div className="file-action-row">
              <button onClick={onOpenInNewTab}>{t('Open in new tab')}</button>
              <button onClick={onOpenLocalProjectsModal}>{t('Projects')}</button>
              <button onClick={onOpenExportModal}>{t('Open export center')}</button>
            </div>
          </div>
          <div className="file-action-cluster" role="group" aria-label={t('Output tools')}>
            <span className="file-action-cluster-label">{t('Tools')}</span>
            <div className="file-action-row">
              <button onClick={onOpenPatternToolsModal}>{t('Pattern tools')}</button>
              <button onClick={onOpenTemplateRepositoryModal}>{t('Templates')}</button>
              <button onClick={onOpenTracingModal} disabled={!hasTracingOverlays}>
                {t('Tracing controls')}
              </button>
              <button onClick={onResetDocument}>{t('Clear')}</button>
              <button onClick={onCloseProject}>{t('Close project…')}</button>
              <button onClick={onAddBackdrop}>{t('Add backdrop')}</button>
              <button onClick={onOpenFontListModal}>{t('Fonts…')}</button>
              <button onClick={onOpenSecretFeatures}>{t('Bonus features…')}</button>
              <button onClick={onOpenOptionsModal}>{t('Options…')}</button>
              <button onClick={onImportTranslation}>{t('Load translation…')}</button>
              <button onClick={onStampSimulator} disabled={selectedShapeCount === 0}>
                {t('Stamp simulator…')}
              </button>
              <button onClick={onClearAll}>{t('Clear all')}</button>
              <button onClick={onSelectConnectedChain} disabled={selectedShapeCount !== 1}>
                {t('Select chain')}
              </button>
              <button onClick={onOpenLengthAdjustModal} disabled={selectedShapeCount === 0}>
                {t('Length adjust…')}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

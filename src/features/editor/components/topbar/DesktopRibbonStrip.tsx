import { DESKTOP_RIBBON_TABS } from '../../editor-constants'
import type { EditorTopbarProps } from './EditorTopbar.types'
import { ThemeModeToggle } from './ThemeModeToggle'
import { TopbarSettingsDropdown } from './TopbarSettingsDropdown'
import { useTranslate } from '../../hooks/useTranslate'
import { fillText } from '../../ops/fill-text'

type DesktopRibbonStripProps = Pick<
  EditorTopbarProps,
  | 'desktopRibbonTab'
  | 'onDesktopRibbonTabChange'
  | 'selectedShapeCount'
  | 'selectedStitchHoleCount'
  | 'showThreePreview'
  | 'onToggleThreePreview'
  | 'onOpenPrecisionModal'
  | 'onOpenProjectMemoModal'
  | 'onOpenTemplateRepositoryModal'
  | 'themeMode'
  | 'onSetThemeMode'
  | 'displayUnit'
  | 'onSetDisplayUnit'
  | 'showCanvasRuler'
  | 'onToggleCanvasRuler'
  | 'onOpenHelpModal'
>

export function DesktopRibbonStrip({
  desktopRibbonTab,
  onDesktopRibbonTabChange,
  selectedShapeCount,
  selectedStitchHoleCount,
  showThreePreview,
  onToggleThreePreview,
  onOpenPrecisionModal,
  onOpenProjectMemoModal,
  onOpenTemplateRepositoryModal,
  themeMode,
  onSetThemeMode,
  displayUnit,
  onSetDisplayUnit,
  showCanvasRuler,
  onToggleCanvasRuler,
  onOpenHelpModal,
}: DesktopRibbonStripProps) {
  const t = useTranslate()
  return (
    <div className="desktop-ribbon-strip">
      <div className="desktop-ribbon-brand">
        <span className="desktop-ribbon-app">LeatherCAD</span>
        <span className="desktop-ribbon-mode">{t('Desktop builder')}</span>
      </div>
      <nav className="desktop-ribbon-tabs" aria-label={t('Desktop ribbon tabs')}>
        {DESKTOP_RIBBON_TABS.map((tab) => (
          <button
            key={tab.value}
            className={desktopRibbonTab === tab.value ? 'active' : ''}
            onClick={() => onDesktopRibbonTabChange(tab.value)}
          >
            {t(tab.label)}
          </button>
        ))}
      </nav>
      <div className="desktop-ribbon-strip-meta">
        <span>{fillText(t('{count} selected'), { count: selectedShapeCount })}</span>
        <span>{fillText(t('{count} selected holes'), { count: selectedStitchHoleCount })}</span>
        <button onClick={onToggleThreePreview}>{t(showThreePreview ? 'Hide panel' : 'Show panel')}</button>
        <button onClick={onOpenPrecisionModal}>{t('Precision')}</button>
        <button onClick={onOpenProjectMemoModal}>{t('Project memo')}</button>
        <button onClick={onOpenTemplateRepositoryModal}>{t('Catalog')}</button>
        <ThemeModeToggle
          themeMode={themeMode}
          onSetThemeMode={onSetThemeMode}
          className="desktop-theme-toggle"
        />
        <TopbarSettingsDropdown
          displayUnit={displayUnit}
          onSetDisplayUnit={onSetDisplayUnit}
          showCanvasRuler={showCanvasRuler}
          onToggleCanvasRuler={onToggleCanvasRuler}
          onOpenHelpModal={onOpenHelpModal}
        />
      </div>
    </div>
  )
}

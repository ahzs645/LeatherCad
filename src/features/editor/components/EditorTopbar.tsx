import { EditCommandButtons } from './topbar/EditCommandButtons'
import type { EditorTopbarProps } from './topbar/EditorTopbar.types'
import { DesktopRibbonStrip } from './topbar/DesktopRibbonStrip'
import {
  FileSection,
  LayerSection,
  LeatherCatalogSection,
  LineTypeSection,
  MobileOptionsTabs,
  MobilePiecesSection,
  MobileQuickActions,
  StitchSection,
  TransformSection,
  WorkspaceViewSection,
} from './topbar/EditorTopbarSections'
import { TopbarCommandGroup } from './topbar/TopbarCommandGroup'
import { TopbarToolSection } from './topbar/TopbarToolSection'
import { buildTopbarEditSection } from '../modules/topbar/buildTopbarEditSection'

export function EditorTopbar(props: EditorTopbarProps) {
  const editSection = buildTopbarEditSection(props)
  const {
    topbarClassName,
    isMobileLayout,
    showToolSection,
    showMobileMenu,
    showZoomSection,
    showEditSection,
    showLineTypeSection,
    showStitchSection,
    showLayerSection,
    showFileSection,
  } = props

  return (
    <header className={topbarClassName}>
      {!isMobileLayout && <DesktopRibbonStrip {...props} />}

      <div className={`topbar-body ${isMobileLayout ? 'topbar-body-mobile' : 'desktop-ribbon-panel'}`}>
        {showToolSection && <TopbarToolSection {...props} />}

        {isMobileLayout && showMobileMenu && (
          <>
            <MobileQuickActions {...props} />
            <MobileOptionsTabs {...props} />
            {props.mobileOptionsTab === 'pieces' && <MobilePiecesSection {...props} />}
          </>
        )}

        {showZoomSection && <WorkspaceViewSection {...props} />}

        {showEditSection && (
          <TopbarCommandGroup section={editSection} className="group edit-controls ribbon-section" />
        )}

        {showEditSection && <EditCommandButtons />}
        {showEditSection && <TransformSection {...props} />}

        {showLineTypeSection && <LineTypeSection {...props} />}

        {showStitchSection && <StitchSection {...props} />}

        {showLayerSection && <LayerSection {...props} />}

        {showFileSection && props.catalogRepository.length > 0 ? (
          <LeatherCatalogSection {...props} />
        ) : null}

        {showFileSection && <FileSection {...props} />}
      </div>
    </header>
  )
}

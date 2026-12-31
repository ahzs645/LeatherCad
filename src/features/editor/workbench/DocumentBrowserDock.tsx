import { useTranslate, type Translator } from '../hooks/useTranslate'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { CanvasContextMenu } from '../components/CanvasContextMenu'
import { buildLayerMenu, buildMergeMenu, type LayerCommands } from './layer-menu'
import { useInterfacePreferences } from '../ops/interface-preferences'
import { WorkbenchIcon } from './workbench-icons'
import type { DocumentBrowserNode } from './workbench-types'

type DocumentBrowserDockProps = {
  nodes: DocumentBrowserNode[]
  onActivateNode: (node: DocumentBrowserNode, multi: boolean) => void
  onToggleLayerVisibility: (layerId: string) => void
  onToggleLayerGroupVisibility: (layerIds: string[]) => void
  onToggleLayerLock: (layerId: string) => void
  layerCommands?: LayerCommands
  onToggleTracingVisibility: (overlayId: string) => void
  onToggleTracingLock: (overlayId: string) => void
}

function activeLayerId(section: DocumentBrowserNode): string | null {
  const layers = (section.children ?? []).flatMap((child) => (child.kind === 'layer' ? [child] : child.children ?? []))
  return layers.find((layer) => layer.selected)?.id.split(':')[1] ?? null
}

function LayerToolbar({ commands, onRename, onMenu }: { commands: LayerCommands; onRename: () => void; onMenu: (x: number, y: number) => void }) {
  const t = useTranslate()
  const count = commands.layers.length
  const activeIndex = commands.layers.findIndex((layer) => layer.id === commands.activeLayerId)
  return (
    <div className="workbench-layer-toolbar" role="toolbar" aria-label={t('Layer commands')}>
      <button type="button" data-testid="layer-add" onClick={commands.add}>{t('Add')}</button>
      <button type="button" data-testid="layer-rename" onClick={onRename} disabled={activeIndex < 0}>{t('Rename')}</button>
      <button type="button" data-testid="layer-up" onClick={() => commands.move(-1)} disabled={activeIndex <= 0} aria-label={t('Move layer up')} title={t('Move layer up')}>↑</button>
      <button type="button" data-testid="layer-down" onClick={() => commands.move(1)} disabled={activeIndex < 0 || activeIndex >= count - 1} aria-label={t('Move layer down')} title={t('Move layer down')}>↓</button>
      <button type="button" data-testid="layer-delete" onClick={commands.remove} disabled={count < 2} aria-label={t('Delete')} title={t('Delete the active layer; its shapes move to the next one')}><WorkbenchIcon name="delete" /></button>
      <button
        type="button"
        data-testid="layer-more"
        disabled={activeIndex < 0}
        aria-haspopup="menu"
        aria-label={t('More layer commands')}
        title={t('More layer commands (right-click a layer for the same list)')}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          onMenu(box.left, box.bottom + 4)
        }}
      >⋯</button>
    </div>
  )
}

type LayerUi = { colorsShown: boolean; layerId: string | null; start: (layerId: string | null) => void; openMenu: (layerId: string, x: number, y: number) => void }

function LayerNameField({ name, onDone }: { name: string; onDone: (name: string | null) => void }) {
  const t = useTranslate()
  const cancelled = useRef(false)
  return (
    <input
      className="workbench-layer-name"
      data-testid="layer-name"
      aria-label={t('Layer name')}
      defaultValue={name}
      autoFocus
      onFocus={(event) => event.currentTarget.select()}
      onBlur={(event) => onDone(cancelled.current ? null : event.currentTarget.value)}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') cancelled.current = true
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
      }}
    />
  )
}

/** One change when the picker closes, not one for every colour passed over. */
function LayerSwatch({ name, color, onChange }: { name: string; color: string; onChange: (color: string) => void }) {
  const t = useTranslate()
  const inputRef = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.value = color
    const commit = () => onChange(input.value)
    input.addEventListener('change', commit)
    return () => input.removeEventListener('change', commit)
  }, [color, onChange])
  return <input ref={inputRef} type="color" className="workbench-layer-swatch" data-testid="layer-swatch" defaultValue={color} aria-label={`${t('Layer colour')}: ${name}`} title={t('Layer colour')} />
}

function renderNode(
  node: DocumentBrowserNode,
  props: DocumentBrowserDockProps,
  branchOpenState: Record<string, boolean>,
  onToggleBranch: (nodeId: string) => void,
  t: Translator,
  rename: LayerUi,
  depth = 0,
) {
  const isSection = node.kind === 'section'
  const isSketchBranch = node.kind === 'sketch' && Boolean(node.children?.length)
  const isBranch = node.kind === 'layer-group' || isSketchBranch
  const handleBranchKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const open = branchOpenState[node.id] ?? true
    const branch = event.currentTarget.closest('.workbench-tree-branch')
    if (event.key === 'ArrowRight') {
      if (isBranch && !open) onToggleBranch(node.id)
      else if (isBranch) branch?.querySelector<HTMLButtonElement>('.workbench-tree-children [data-testid^="browser-node-"]')?.focus()
    } else if (isBranch && open) onToggleBranch(node.id)
    else {
      const outer = event.currentTarget.closest('.workbench-tree-node, .workbench-tree-branch')?.parentElement?.closest('.workbench-tree-branch')
      outer?.querySelector<HTMLButtonElement>('.workbench-tree-branch-summary')?.focus()
    }
  }
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    props.onActivateNode(node, event.metaKey || event.ctrlKey)
  }

  const showLayerActions = node.kind === 'layer'
  const showLayerGroupActions = node.kind === 'layer-group'
  const showTracingActions = node.kind === 'tracing-overlay'
  const targetId = node.id.split(':')[1] ?? ''

  if (isSection) {
    return (
      <details key={node.id} className="workbench-tree-section" open>
        <summary>
          <span>{isSection ? t(node.label) : node.label}</span>
          {node.meta && <span className="workbench-tree-meta">{node.meta}</span>}
        </summary>
        <div className="workbench-tree-children">
          {(node.children ?? []).map((child) => renderNode(child, props, branchOpenState, onToggleBranch, t, rename, depth + 1))}
        </div>
        {node.id === 'section-layers' && props.layerCommands && (
          <LayerToolbar commands={props.layerCommands} onRename={() => rename.start(activeLayerId(node))} onMenu={(x, y) => rename.openMenu(props.layerCommands?.activeLayerId ?? '', x, y)} />
        )}
      </details>
    )
  }

  if (isBranch) {
    const childLayerIds = (node.children ?? [])
      .filter((child) => child.kind === 'layer')
      .map((child) => child.id.split(':')[1] ?? '')
      .filter((layerId) => layerId.length > 0)

    const isOpen = branchOpenState[node.id] ?? true

    return (
      <div
        key={node.id}
        className={`workbench-tree-branch depth-${depth}${node.selected ? ' selected' : ''}${node.dimmed ? ' dimmed' : ''}${isOpen ? ' open' : ' collapsed'}`}
        data-node-kind={node.kind}
        style={depth > 3 ? { marginInlineStart: 8 } : undefined}
      >
        <div className={`workbench-tree-branch-header${isSketchBranch ? ' workbench-sketch-branch-header' : ''}`}>
          {isSketchBranch && <button type="button" className="workbench-tree-disclosure" aria-label={`${t(isOpen ? 'Collapse group' : 'Expand group')}: ${node.label}`} aria-expanded={isOpen} aria-controls={`browser-children-${encodeURIComponent(node.id)}`} onClick={() => onToggleBranch(node.id)} onKeyDown={handleBranchKey}>▸</button>}
          <button
            type="button"
            className="workbench-tree-branch-summary"
            data-testid={`browser-node-${node.id}`}
            onClick={isSketchBranch ? handleClick : () => onToggleBranch(node.id)}
            onKeyDown={handleBranchKey}
            aria-expanded={isSketchBranch ? undefined : isOpen}
            aria-controls={isSketchBranch ? undefined : `browser-children-${encodeURIComponent(node.id)}`}
          >
            {!isSketchBranch && <span className="workbench-tree-branch-chevron" aria-hidden="true">
              ▸
            </span>}
            <span className="workbench-tree-branch-label">{node.label}</span>
            {node.locked && <span role="img" aria-label={t('Locked group')}>🔒</span>}
            {node.meta && <span className="workbench-tree-meta">{node.meta}</span>}
          </button>
          {showLayerGroupActions && (
            <span className="workbench-tree-actions workbench-tree-branch-actions">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  props.onToggleLayerGroupVisibility(childLayerIds)
                }}
                aria-pressed={!node.dimmed}
                aria-label={t('Toggle group visibility')}
                title={t('Toggle group visibility')}
              >
                <WorkbenchIcon name={node.dimmed ? 'eye-off' : 'eye'} />
              </button>
            </span>
          )}
        </div>
        <div className="workbench-tree-children" id={`browser-children-${encodeURIComponent(node.id)}`} hidden={!isOpen}>
          {(node.children ?? []).map((child) => renderNode(child, props, branchOpenState, onToggleBranch, t, rename, depth + 1))}
        </div>
      </div>
    )
  }

  return (
    <div
      key={node.id}
      className={`workbench-tree-node depth-${depth}${node.selected ? ' selected' : ''}${node.dimmed ? ' dimmed' : ''}`}
      data-node-kind={node.kind}
      style={depth > 3 ? { marginInlineStart: 8 } : undefined}
      onContextMenu={showLayerActions && props.layerCommands ? (event) => {
        event.preventDefault()
        rename.openMenu(targetId, event.clientX, event.clientY)
      } : undefined}
    >
      {showLayerActions && rename.layerId === targetId ? (
        <LayerNameField
          name={node.label}
          onDone={(name) => {
            if (name !== null) props.layerCommands?.rename(targetId, name)
            rename.start(null)
          }}
        />
      ) : (
        <button type="button" className="workbench-tree-node-button" data-testid={`browser-node-${node.id}`} onClick={handleClick} onDoubleClick={showLayerActions && props.layerCommands ? () => rename.start(targetId) : undefined} onKeyDown={node.kind === 'sketch' ? handleBranchKey : undefined}>
          <span>{isSection ? t(node.label) : node.label}</span>
          {node.locked && !showLayerActions && <span role="img" aria-label={t('Locked group')}>🔒</span>}
          {node.meta && <span className="workbench-tree-meta">{node.meta}</span>}
        </button>
      )}
      {showLayerActions && (
        <div className="workbench-tree-actions">
          {rename.colorsShown && props.layerCommands?.colors[targetId] && (
            <LayerSwatch name={node.label} color={props.layerCommands.colors[targetId]} onChange={(color) => props.layerCommands?.setColor(targetId, color)} />
          )}
          <button type="button" aria-pressed={!node.dimmed} onClick={() => props.onToggleLayerVisibility(targetId)} aria-label={`${t(node.dimmed ? 'Show layer' : 'Hide layer')}: ${node.label}`} title={t('Toggle layer visibility')}>
            <WorkbenchIcon name={node.dimmed ? 'eye-off' : 'eye'} />
          </button>
          <button type="button" aria-pressed={node.locked === true} onClick={() => props.onToggleLayerLock(targetId)} aria-label={`${t(node.locked ? 'Unlock layer' : 'Lock layer')}: ${node.label}`} title={t('Toggle layer lock')}>
            <WorkbenchIcon name={node.locked ? 'lock' : 'unlock'} />
          </button>
        </div>
      )}
      {showTracingActions && (
        <div className="workbench-tree-actions">
          <button type="button" onClick={() => props.onToggleTracingVisibility(targetId)} aria-pressed={!node.dimmed} aria-label={t('Toggle tracing visibility')} title={t('Toggle tracing visibility')}>
            <WorkbenchIcon name={node.dimmed ? 'eye-off' : 'eye'} />
          </button>
          <button type="button" onClick={() => props.onToggleTracingLock(targetId)} aria-pressed={node.locked === true} aria-label={t('Toggle tracing lock')} title={t('Toggle tracing lock')}>
            <WorkbenchIcon name={node.locked ? 'lock' : 'unlock'} />
          </button>
        </div>
      )}
      {node.children && node.children.length > 0 && (
        <div className="workbench-tree-children">
          {node.children.map((child) => renderNode(child, props, branchOpenState, onToggleBranch, t, rename, depth + 1))}
        </div>
      )}
    </div>
  )
}

export function DocumentBrowserDock(props: DocumentBrowserDockProps) {
  const t = useTranslate()
  const [branchOpenState, setBranchOpenState] = useState<Record<string, boolean>>({})

  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null)

  const [menu, setMenu] = useState<{ layerId: string; x: number; y: number; merging: boolean } | null>(null)
  const colorsShown = useInterfacePreferences().strokeColors === 'layer'
  const closeMenu = useCallback(() => setMenu(null), [])
  const menuLayer = props.layerCommands?.layers.find((layer) => layer.id === menu?.layerId)

  const handleToggleBranch = (nodeId: string) => {
    setBranchOpenState((previous) => ({
      ...previous,
      [nodeId]: !(previous[nodeId] ?? true),
    }))
  }

  return (
    <aside className="workbench-browser-dock" aria-label={t('Document browser')}>
      <div className="workbench-browser-header">
        <h2>{t('Document')}</h2>
        <p>{t('Pieces, layers, sketches, tracing, and 3D assets')}</p>
      </div>
      <div className="workbench-browser-tree">
        {props.nodes.map((node) => renderNode(node, props, branchOpenState, handleToggleBranch, t, { layerId: renamingLayerId, start: setRenamingLayerId, colorsShown, openMenu: (layerId, x, y) => setMenu({ layerId, x, y, merging: false }) }))}
      </div>
      {menu && menuLayer && props.layerCommands && (
        <CanvasContextMenu
          key={menu.merging ? 'merge' : 'layer'}
          open
          x={menu.x}
          y={menu.y}
          label={t(menu.merging ? 'Merge into' : 'Layer commands')}
          items={menu.merging
            ? buildMergeMenu(props.layerCommands, menuLayer)
            : buildLayerMenu({
                commands: props.layerCommands,
                layer: menuLayer,
                onRename: () => setRenamingLayerId(menuLayer.id),
                onChooseMerge: () => setMenu({ ...menu, merging: true }),
              })}
          onClose={closeMenu}
        />
      )}
    </aside>
  )
}

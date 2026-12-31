import { MORE_COMMANDS, moreCommandDisabled } from './more-commands'
import type { Shape, StitchHole, HardwareMarker, PatternPiece } from '../cad/cad-types'
import { faceJoinLetter, faceJoinName } from '../assembly/face-join-spots'
import { describeSeamConnection, resolveSeamSpans, seamsInSewOrder } from '../assembly/seam-spans'
import { buildGroupAccess, MAX_GROUP_DEPTH } from '../ops/shape-access'
import type {
  DocumentBrowserModelParams,
  DocumentBrowserNode,
  InspectorContext,
  RibbonCommandGroup,
  QuickAction,
  WorkbenchRibbonTab,
} from './workbench-types'
import { fillText, inEnglish, type Translate } from '../ops/fill-text'

const LCC_SEMANTIC_LAYER_NAMES = new Set([
  'Cut/Holes',
  'Fold/Crease',
  'Marking',
  'Stitching',
  'Dimensions',
])

function buildLayerChildren(
  layers: DocumentBrowserModelParams['layers'],
  activeLayerId: string,
) {
  return layers.map((layer, index) => ({
    id: `layer:${layer.id}`,
    kind: 'layer' as const,
    label: layer.name,
    meta: `z${layer.stackLevel ?? index}`,
    selected: activeLayerId === layer.id,
    dimmed: !layer.visible,
    locked: layer.locked,
  }))
}

function buildSketchTree(groups: DocumentBrowserModelParams['sketchGroups'], activeId: string | null): DocumentBrowserNode[] {
  const access = buildGroupAccess(groups)
  const byId = new Map(groups.map(group => [group.id, group]))
  const nodes = new Map<string, DocumentBrowserNode>(groups.map(group => [group.id, {
    id: `sketch:${group.id}`, kind: 'sketch', label: group.name, meta: group.linkMode ?? 'local',
    selected: activeId === group.id, dimmed: !access[group.id]?.visible, locked: access[group.id]?.locked,
    children: [],
  }]))
  const roots: DocumentBrowserNode[] = []
  for (const group of groups) {
    const node = nodes.get(group.id)!
    const seen = new Set([group.id])
    let parent = group.parentId, validParent = Boolean(parent)
    while (parent) {
      if (seen.has(parent) || seen.size >= MAX_GROUP_DEPTH || !byId.has(parent)) { validParent = false; break }
      seen.add(parent)
      parent = byId.get(parent)?.parentId
    }
    const parentNode = group.parentId && validParent ? nodes.get(group.parentId) : undefined
    if (parentNode) parentNode.children!.push(node)
    else roots.push(node)
  }
  return roots
}

export function buildDocumentBrowserModel(params: DocumentBrowserModelParams, t: Translate = inEnglish): DocumentBrowserNode[] {
  const {
    patternPieces,
    pieceLabels,
    seamAllowances,
    pieceNotches,
    piecePlacementLabels,
    seamConnections,
    faceJoins = [],
    selectedPieceIds,
    selectedSeamId,
    layers,
    activeLayerId,
    sketchGroups,
    activeSketchGroupId,
    tracingOverlays,
    activeTracingOverlayId,
    avatars,
    threeTextureSource,
  } = params

  const pieceNameById = new Map(patternPieces.map((piece) => [piece.id, piece.name]))

  const pieceSection: DocumentBrowserNode = {
    id: 'section-pieces',
    kind: 'section',
    label: t('Pieces'),
    meta: `${patternPieces.length}`,
    children: patternPieces.map((piece) => ({
      id: `piece:${piece.id}`,
      kind: 'piece',
      label: piece.name,
      meta: piece.code ?? `${piece.quantity}x`,
      selected: selectedPieceIds.includes(piece.id),
      dimmed: !piece.includeInLayout,
      children: [
        ...pieceLabels
          .filter((label) => label.pieceId === piece.id && label.kind === 'piece')
          .map((label) => ({
            id: `piece-label:${piece.id}:${label.id}`,
            kind: 'piece-label' as const,
            label: t('Piece label'),
            meta: t(label.visible ? 'visible' : 'hidden'),
            selected: selectedPieceIds.includes(piece.id),
          })),
        ...pieceLabels
          .filter((label) => label.pieceId === piece.id && label.kind === 'pattern')
          .map((label) => ({
            id: `pattern-label:${piece.id}:${label.id}`,
            kind: 'pattern-label' as const,
            label: t('Pattern label'),
            meta: t(label.visible ? 'visible' : 'hidden'),
            selected: selectedPieceIds.includes(piece.id),
          })),
        ...seamAllowances
          .filter((entry) => entry.pieceId === piece.id)
          .map((entry) => ({
            id: `seam-allowance:${piece.id}:${entry.id}`,
            kind: 'seam-allowance' as const,
            label: t('Seam allowance'),
            meta: entry.enabled ? `${entry.defaultOffsetMm}mm` : t('disabled'),
            selected: selectedPieceIds.includes(piece.id),
          })),
        ...pieceNotches
          .filter((entry) => entry.pieceId === piece.id)
          .map((entry, index) => ({
            id: `notch:${piece.id}:${entry.id}`,
            kind: 'notch' as const,
            label: fillText(t('Notch {number}'), { number: index + 1 }),
            meta: t(entry.style),
            selected: selectedPieceIds.includes(piece.id),
          })),
        ...piecePlacementLabels
          .filter((entry) => entry.pieceId === piece.id)
          .map((entry) => ({
            id: `placement-label:${piece.id}:${entry.id}`,
            kind: 'placement-label' as const,
            label: entry.name,
            meta: t(entry.kind),
            selected: selectedPieceIds.includes(piece.id),
          })),
        // Sew order here too, so a seam sits in the same relative place whether
        // you find it under a piece or in the Seams section.
        ...seamsInSewOrder(seamConnections)
          .filter((entry) =>
            [...resolveSeamSpans(entry, 'from'), ...resolveSeamSpans(entry, 'to')].some(
              (span) => span.pieceId === piece.id,
            ),
          )
          .map((entry) => ({
            id: `seam-connection:${piece.id}:${entry.id}`,
            kind: 'seam-connection' as const,
            label: entry.name ?? describeSeamConnection(entry, pieceNameById),
            meta: t(entry.kind),
            selected: selectedSeamId === entry.id,
          })),
      ],
    })),
  }

  // Seams get their own section as well as appearing under each piece they
  // touch. Nested-only meant a seam had no home of its own — you could only
  // reach it through whichever piece happened to be selected, and a seam
  // joining two pieces appeared twice with no indication it was one seam.
  const seamSection: DocumentBrowserNode = {
    id: 'section-seams',
    kind: 'section',
    label: t('Seams'),
    meta: `${seamConnections.length}`,
    children: seamsInSewOrder(seamConnections).map((entry, index) => {
      const spans = [...resolveSeamSpans(entry, 'from'), ...resolveSeamSpans(entry, 'to')]
      const edgeCount = spans.length
      return {
        id: `seam:${entry.id}`,
        kind: 'seam-connection' as const,
        label: `${index + 1}. ${describeSeamConnection(entry, pieceNameById)}`,
        meta: edgeCount > 2 ? `${t(entry.kind)} · ${fillText(t('{count} edges'), { count: edgeCount })}` : t(entry.kind),
        selected: selectedSeamId === entry.id,
      }
    }),
  }

  const faceJoinSection: DocumentBrowserNode = {
    id: 'section-face-joins',
    kind: 'section',
    label: t('Face joins'),
    meta: `${faceJoins.length}`,
    children: faceJoins.map((join, index) => ({
      id: `seam:${join.id}`,
      kind: 'seam-connection' as const,
      label: `${faceJoinLetter(index)}. ${faceJoinName(join, (id) => pieceNameById.get(id) ?? id)}`,
      meta: t(join.kind),
      selected: selectedSeamId === join.id,
    })),
  }

  const layerChildren = buildLayerChildren(layers, activeLayerId)
  const isFlatLccSemanticLayerStack =
    layers.length > 0 && layers.every((layer) => LCC_SEMANTIC_LAYER_NAMES.has(layer.name))

  const layerSection: DocumentBrowserNode = {
    id: 'section-layers',
    kind: 'section',
    label: t('Layers'),
    meta: isFlatLccSemanticLayerStack ? '1' : `${layers.length}`,
    children: isFlatLccSemanticLayerStack
      ? [{
          id: 'layer-group:lcc-material-1',
          kind: 'layer-group',
          label: t('Material Layer 1'),
          meta: fillText(t('{count} sublayers'), { count: layers.length }),
          selected: layerChildren.some((child) => child.selected),
          dimmed: layerChildren.every((child) => child.dimmed),
          children: layerChildren,
        }]
      : layerChildren,
  }

  const sketchSection: DocumentBrowserNode = {
    id: 'section-sketches',
    kind: 'section',
    label: t('Sketches'),
    meta: `${sketchGroups.length}`,
    children: buildSketchTree(sketchGroups, activeSketchGroupId),
  }

  const tracingSection: DocumentBrowserNode = {
    id: 'section-tracing',
    kind: 'section',
    label: t('Tracing'),
    meta: `${tracingOverlays.length}`,
    children: tracingOverlays.map((overlay) => ({
      id: `tracing:${overlay.id}`,
      kind: 'tracing-overlay',
      label: overlay.name,
      meta: overlay.kind,
      selected: activeTracingOverlayId === overlay.id,
      dimmed: !overlay.visible,
    })),
  }

  const assetChildren: DocumentBrowserNode[] = [
    {
      id: 'preview-settings',
      kind: 'preview-settings',
      label: t('Preview settings'),
      meta: t('global'),
    },
    {
      id: 'texture-source',
      kind: 'texture-source',
      label: t('Texture source'),
      meta: t(threeTextureSource?.sourceUrl ? 'configured' : 'default'),
    },
    ...avatars.map((avatar) => ({
      id: `avatar:${avatar.id}`,
      kind: 'avatar' as const,
      label: avatar.name,
      meta: avatar.id,
    })),
  ]

  return [
    pieceSection,
    seamSection,
    // Only a pattern that has them: most have not, and the tools are on the Piece tab.
    ...(faceJoins.length > 0 ? [faceJoinSection] : []),
    layerSection,
    sketchSection,
    tracingSection,
    {
      id: 'section-assets',
      kind: 'section',
      label: t('3D assets'),
      meta: `${assetChildren.length}`,
      children: assetChildren,
    },
  ]
}

export function buildInspectorContext(params: {
  selectedShapes: Shape[]
  selectedPatternPiece: PatternPiece | null
  selectedStitchHole: StitchHole | null
  selectedHardwareMarker: HardwareMarker | null
}, t: Translate = inEnglish): InspectorContext {
  const { selectedShapes, selectedPatternPiece, selectedStitchHole, selectedHardwareMarker } = params

  if (selectedHardwareMarker) {
    return {
      kind: 'hardware',
      title: selectedHardwareMarker.label || t('Hardware marker'),
      description: fillText(t('{kind} on layer'), { kind: t(selectedHardwareMarker.kind) }),
      hardwareMarker: selectedHardwareMarker,
    }
  }

  if (selectedStitchHole) {
    return {
      kind: 'stitch-hole',
      title: fillText(t('Stitch hole {number}'), { number: selectedStitchHole.sequence }),
      description: t(selectedStitchHole.holeType),
      stitchHole: selectedStitchHole,
    }
  }

  if (selectedPatternPiece) {
    return {
      kind: 'piece',
      title: selectedPatternPiece.name,
      description: fillText(t('Pattern piece on layer {layer}'), { layer: selectedPatternPiece.layerId }),
      piece: selectedPatternPiece,
    }
  }

  if (selectedShapes.length === 1) {
    return {
      kind: 'shape',
      title: fillText(t('{type} shape'), { type: t(`${selectedShapes[0].type.charAt(0).toUpperCase()}${selectedShapes[0].type.slice(1)}`) }),
      description: `ID ${selectedShapes[0].id.slice(0, 8)}`,
      shape: selectedShapes[0],
    }
  }

  if (selectedShapes.length > 1) {
    return {
      kind: 'shape-multi',
      title: fillText(t('{count} shapes selected'), { count: selectedShapes.length }),
      description: t('Multi-selection'),
      shapes: selectedShapes,
    }
  }

  return {
    kind: 'empty',
    title: t('Nothing selected'),
    description: t('Use the browser, tool rail, or canvas to focus a working context.'),
  }
}

export function buildRibbonModel(params: {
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
  const {
    activeTab,
    canUndo,
    canRedo,
    canPaste,
    selectedShapeCount,
    selectedPatternPiece,
    selectedStitchHole,
    gridSnapEnabled = false,
    objectSnapEnabled = false,
    guideSnapEnabled = false,
  } = params

  const groupsByTab: Record<WorkbenchRibbonTab, RibbonCommandGroup[]> = {
    draft: [
      {
        id: 'draft-start', title: 'Start',
        items: [
          { id: 'pattern-library', label: 'Patterns', icon: 'templates' },
          { id: 'wallet-studio', label: 'Wallet studio', icon: 'tracing' },
        ],
      },
      {
        id: 'draft-cad-aids',
        title: 'CAD aids',
        items: [
          { id: 'toggle-grid-snap', label: gridSnapEnabled ? 'Grid on' : 'Grid off', icon: 'grid' },
          { id: 'toggle-object-snap', label: objectSnapEnabled ? 'Snap on' : 'Snap off', icon: 'snap' },
          { id: 'toggle-guide-snap', label: guideSnapEnabled ? 'Guides on' : 'Guides off', icon: 'ruler' },
        ],
      },
      {
        id: 'draft-view',
        title: 'View',
        items: [
          { id: 'fit-view', label: 'Fit', icon: 'fit' },
          { id: 'reset-view', label: 'Reset', icon: 'reset' },
          { id: 'toggle-ruler', label: 'Ruler', icon: 'ruler' },
          { id: 'toggle-dimensions', label: 'Dims', icon: 'dimensions' },
          { id: 'toggle-annotations', label: 'Notes', icon: 'notes' },
        ],
      },
      { id: 'draft-dimensions', title: 'Dimensions', items: [{ id: 'tool-dimension', label: 'Dimension', icon: 'dimensions' }, { id: 'edit-dimensions', label: 'Edit dimensions', icon: 'settings' }] },
      { id: 'draft-curves', title: 'Curves', items: [{ id: 'tool-cubic', label: 'Cubic curve', icon: 'cubic' }, { id: 'tool-ellipse', label: 'Ellipse', icon: 'convert' }] },
      {
        id: 'draft-wizards',
        title: 'Wizards',
        items: [
          { id: 'pattern-wizard', label: 'Wizard', icon: 'wizard' },
          { id: 'mandala', label: 'Mandala', icon: 'mandala' },
          { id: 'letter-stamp', label: 'Stamp', icon: 'stamp' },
          { id: 'font-list', label: 'Fonts', icon: 'text' },
        ],
      },
    ],
    modify: [
      {
        id: 'modify-history',
        title: 'History',
        items: [
          { id: 'undo', label: 'Undo', icon: 'undo', disabled: !canUndo },
          { id: 'redo', label: 'Redo', icon: 'redo', disabled: !canRedo },
        ],
      },
      {
        id: 'modify-clipboard',
        title: 'Clipboard',
        items: [
          { id: 'copy', label: 'Copy', icon: 'copy', disabled: selectedShapeCount === 0 },
          { id: 'paste', label: 'Paste', icon: 'paste', disabled: !canPaste },
          { id: 'delete', label: 'Delete', icon: 'delete', disabled: selectedShapeCount === 0 },
        ],
      },
      {
        id: 'modify-transform',
        title: 'Transform',
        items: [
          { id: 'move-distance', label: 'Move', icon: 'move', disabled: selectedShapeCount === 0 },
          { id: 'specify-rotation', label: 'Rotate...', icon: 'rotate', disabled: selectedShapeCount === 0 },
          { id: 'specify-scale', label: 'Scale...', icon: 'scale', disabled: selectedShapeCount === 0 },
          { id: 'resize-shape', label: 'Resize', icon: 'resize', disabled: selectedShapeCount === 0 },
          { id: 'cad-mirror', label: 'Flip', icon: 'mirror', disabled: selectedShapeCount === 0 },
        ],
      },
      {
        id: 'modify-geometry',
        title: 'Geometry',
        items: [
          { id: 'cad-offset', label: 'Offset', icon: 'offset' },
          { id: 'cad-corner', label: 'Corner', icon: 'corner' },
          { id: 'cad-trim', label: 'Trim', icon: 'trim' },
          { id: 'cad-extend', label: 'Extend', icon: 'trim' },
          { id: 'mirror-line', label: 'Mirror', icon: 'mirror' },
          { id: 'tangent', label: 'Tangent', icon: 'tangent' },
          { id: 'drawing-check', label: 'Check', icon: 'inspect' },
        ],
        menu: [
          ...MORE_COMMANDS.map(({ id, label, selection }) => ({ id, label, group: 'shape', disabled: moreCommandDisabled(selection, selectedShapeCount) })),
          { id: 'extend-trim', label: 'Join two lines', disabled: selectedShapeCount < 2 },
          { id: 'arc-to-bezier', label: 'Arc→Bez', disabled: selectedShapeCount === 0 },
          { id: 'bezier-cp-symmetric', label: 'Symm CP', disabled: selectedShapeCount < 2 },
          { id: 'toggle-bezier-lines', label: 'Bezier guides' },
          { id: 'rotate-ccw-5', label: 'Rot -5', disabled: selectedShapeCount === 0 },
          { id: 'rotate-ccw-1', label: 'Rot -1', disabled: selectedShapeCount === 0 },
          { id: 'rotate-cw-1', label: 'Rot +1', disabled: selectedShapeCount === 0 },
          { id: 'rotate-cw-5', label: 'Rot +5', disabled: selectedShapeCount === 0 },
          { id: 'scale-down-5', label: 'Scale -5%', disabled: selectedShapeCount === 0 },
          { id: 'scale-down-1', label: 'Scale -1%', disabled: selectedShapeCount === 0 },
          { id: 'scale-up-1', label: 'Scale +1%', disabled: selectedShapeCount === 0 },
          { id: 'scale-up-5', label: 'Scale +5%', disabled: selectedShapeCount === 0 },
          { id: 'specify-scale-x', label: 'Scale X...', disabled: selectedShapeCount === 0 },
          { id: 'specify-scale-y', label: 'Scale Y...', disabled: selectedShapeCount === 0 },
          { id: 'set-rotation-pivot', label: 'Set pivot', disabled: selectedShapeCount === 0 },
          { id: 'clear-rotation-pivot', label: 'Clear pivot' },
          { id: 'set-snap-point', label: 'Set snap', disabled: selectedShapeCount === 0 },
          { id: 'clear-snap-point', label: 'Clear snap' },
        ],
      },
    ],
    piece: [
      {
        id: 'piece-main',
        title: 'Piece',
        items: [
          { id: 'create-piece', label: 'Create', icon: 'piece', disabled: selectedShapeCount === 0 },
          { id: 'open-piece', label: 'Inspect', icon: 'inspect', disabled: !selectedPatternPiece },
          { id: 'apply-seam-allowance', label: 'Allowance', icon: 'offset', disabled: selectedShapeCount === 0 },
        ],
      },
      {
        id: 'piece-shape',
        title: 'Shape',
        items: [
          { id: 'spread', label: 'Spread', icon: 'spread' },
          { id: 'dart', label: 'Darts', icon: 'dart' },
          ],
        },
        {
        id: 'piece-join',
        title: 'Join faces',
        items: [
          { id: 'tool-face-fixing', label: 'Rivet', icon: 'face-fixing' },
          { id: 'tool-face-sew', label: 'Sew onto', icon: 'stitch' },
          { id: 'find-face-joins', label: 'By holes', icon: 'inspect' },
          { id: 'tool-hardware', label: 'Hardware', icon: 'hardware' },
          { id: 'closure-library', label: 'Magnets', icon: 'hardware' },
        ],
      },
      {
        id: 'piece-layout',
        title: 'Layout',
        items: [
          { id: 'open-nesting', label: 'Nest', icon: 'nest' },
          { id: 'piece-tab', label: 'Piece tab', icon: 'inspect', disabled: !selectedPatternPiece },
        ],
      },
    ],
    stitch: [
      {
        id: 'stitch-main',
        title: 'Stitch',
        items: [
          { id: 'stitch-line', label: 'Stitch line', icon: 'stitch' },
          { id: 'place-fixed-stitch', label: 'Fixed', icon: 'stitch' },
          { id: 'place-variable-stitch', label: 'Var', icon: 'stitch-var' },
          { id: 'count-stitches', label: 'Count', icon: 'dimensions', disabled: selectedShapeCount === 0 },
        ],
      },
      {
        id: 'stitch-order',
        title: 'Order',
        items: [
          { id: 'resequence-stitches', label: 'Reseq', icon: 'resequence', disabled: !selectedStitchHole },
          { id: 'next-stitch', label: 'Next', icon: 'next', disabled: !selectedStitchHole },
          { id: 'clear-stitches', label: 'Clear', icon: 'clear' },
        ],
      },
      {
        id: 'stitch-tools',
        title: 'Tools',
        items: [
          { id: 'stitch-simulator', label: 'Simulate', icon: 'simulator' },
          { id: 'box-stitch', label: 'Box stitch', icon: 'box-stitch' },
        ],
      },
    ],
    output: [
      {
        id: 'output-file',
        title: 'File',
        items: [
          { id: 'new-drawing', label: 'New', icon: 'piece' },
          { id: 'save-json', label: 'Save', icon: 'save' },
          { id: 'local-projects', label: 'Projects', icon: 'open' },
          { id: 'load-json', label: 'Open', icon: 'open' },
          { id: 'import-svg', label: 'SVG in', icon: 'import' },
          { id: 'import-dxf', label: 'DXF in', icon: 'import' },
          { id: 'import-pattern-pdf', label: 'Pattern PDF', icon: 'import' },
          { id: 'photo-trace', label: 'Photo in', icon: 'tracing' },
        ],
      },
      {
        id: 'output-export',
        title: 'Export',
        items: [
          { id: 'export-center', label: 'Export center', icon: 'export' },
          { id: 'export-options', label: 'Options', icon: 'export-options' },
          { id: 'export-svg', label: 'SVG', icon: 'svg' },
          { id: 'export-pdf', label: 'PDF', icon: 'pdf' },
          { id: 'export-dxf', label: 'DXF', icon: 'dxf' },
          { id: 'save-lcad', label: 'Save LCAD', icon: 'save' },
          { id: 'export-stl', label: 'STL / jig', icon: 'export' },
          { id: 'print-preview', label: 'Print', icon: 'print' },
          { id: 'cutting-list', label: 'Cutting list', icon: 'notes' },
          { id: 'instructions', label: 'Making instructions', icon: 'notes' },
        ],
      },
      {
        id: 'output-tools',
        title: 'Tools',
        items: [
          { id: 'file-tools', label: 'File tools', icon: 'import' },
          { id: 'cloud-community', label: 'Cloud', icon: 'open' },
          { id: 'options', label: 'Options', icon: 'settings' },
          { id: 'template-repository', label: 'Templates', icon: 'templates' },
          { id: 'tracing', label: 'Tracing', icon: 'tracing' },
          { id: 'ai-builder', label: 'AI', icon: 'ai' },
        ],
      },
    ],
  }

  return groupsByTab[activeTab]
}

export function buildQuickActions(params: {
  canUndo: boolean
  canRedo: boolean
}): QuickAction[] {
  return [
    { id: 'save-json', label: 'Save', icon: 'save' },
    { id: 'undo', label: 'Undo', icon: 'undo', disabled: !params.canUndo },
    { id: 'redo', label: 'Redo', icon: 'redo', disabled: !params.canRedo },
    { id: 'options', label: 'Options', icon: 'settings' },
    { id: 'help', label: 'Help', icon: 'help' },
  ]
}

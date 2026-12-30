import type { EditorTopbarProps } from '../components/topbar/EditorTopbar.types'

/** Topbar handlers that take no arguments, so a menu entry can run them. */
type PlainHandler = { [K in keyof EditorTopbarProps]-?: EditorTopbarProps[K] extends () => void ? K : never }[keyof EditorTopbarProps]

export type MoreCommand = {
  id: string
  label: string
  /** How many selected shapes it works on. */
  selection: 'none' | 'some' | 'one' | 'two'
  handler: PlainHandler
}

/**
 * Commands that used to be reachable only from the phone layout. The desktop
 * ribbon lists them under More, and a test keeps the two in step.
 */
export const MORE_COMMANDS: readonly MoreCommand[] = [
  { id: 'more-select-chain', label: 'Select joined shapes', selection: 'one', handler: 'onSelectConnectedChain' },
  { id: 'more-split', label: 'Split into equal parts…', selection: 'some', handler: 'onSplitIntoN' },
  { id: 'more-dedupe', label: 'Remove duplicate lines', selection: 'none', handler: 'onDeleteDuplicates' },
  { id: 'more-center-line', label: 'Centre line between two', selection: 'two', handler: 'onCenterLineBetweenSelection' },
  { id: 'more-distance-marks', label: 'Distance marks…', selection: 'one', handler: 'onDistanceMarkSelectedPath' },
  { id: 'more-notch', label: 'Cut a notch…', selection: 'one', handler: 'onNotchSelectedShape' },
  { id: 'more-boundary', label: 'Draw a border around', selection: 'some', handler: 'onDrawBoundaryAroundSelection' },
  { id: 'more-line-angle', label: 'Set line angle…', selection: 'some', handler: 'onEditSelectedLineAngle' },
  { id: 'more-horizontal', label: 'Make horizontal', selection: 'some', handler: 'onMakeSelectedLineHorizontal' },
  { id: 'more-vertical', label: 'Make vertical', selection: 'some', handler: 'onMakeSelectedLineVertical' },
  { id: 'more-reverse', label: 'Reverse direction', selection: 'some', handler: 'onReverseSelectedPaths' },
  { id: 'more-to-path', label: 'Convert to curves', selection: 'some', handler: 'onConvertSelectionToPath' },
  { id: 'more-copy-to-path', label: 'Copy as curves', selection: 'some', handler: 'onConvertACopyToPath' },
  { id: 'more-length', label: 'Adjust length…', selection: 'some', handler: 'onOpenLengthAdjustModal' },
  { id: 'more-align-left', label: 'Align left edges', selection: 'some', handler: 'onAlignSelectionLeft' },
  { id: 'more-align-right', label: 'Align right edges', selection: 'some', handler: 'onAlignSelectionRight' },
  { id: 'more-align-top', label: 'Align top edges', selection: 'some', handler: 'onAlignSelectionTop' },
  { id: 'more-align-bottom', label: 'Align bottom edges', selection: 'some', handler: 'onAlignSelectionBottom' },
  { id: 'more-center-h', label: 'Centre horizontally', selection: 'some', handler: 'onAlignSelectionMiddleH' },
  { id: 'more-center-v', label: 'Centre vertically', selection: 'some', handler: 'onAlignSelectionMiddleV' },
  { id: 'more-flip-v', label: 'Flip top to bottom', selection: 'some', handler: 'onFlipSelectionVertically' },
  { id: 'more-pattern-tools', label: 'Pattern tools…', selection: 'none', handler: 'onOpenPatternToolsModal' },
]

export function moreCommandDisabled(selection: MoreCommand['selection'], selectedShapeCount: number): boolean {
  if (selection === 'none') return false
  if (selection === 'one') return selectedShapeCount !== 1
  if (selection === 'two') return selectedShapeCount !== 2
  return selectedShapeCount === 0
}

/** Run a More command, or hand anything else to the ribbon's own handler. */
export function withMoreCommands(topbar: EditorTopbarProps, invoke: (commandId: string) => void) {
  return (commandId: string) => {
    if (commandId === 'new-drawing') return topbar.onCloseProject()
    const command = MORE_COMMANDS.find((entry) => entry.id === commandId)
    if (command) topbar[command.handler]()
    else invoke(commandId)
  }
}

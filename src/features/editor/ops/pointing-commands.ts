import type { DimensionLine, FoldLine, Point, Shape, StitchHole, StitchHoleDefaults } from '../cad/cad-types'
import { aimDart } from './dart-command'
import type { InterfacePreferences } from './interface-preferences'
import { aimMirror } from './mirror-command'
import type { PieceWorkspace } from './piece-change'
import type { PieceDocument } from './piece-outline'
import { aimSpread } from './spread-command'
import { aimTangent } from './tangent-command'

/**
 * Commands that take one or more picks on the drawing. Each is a plain function of
 * where the pointer is and what was picked before, so what is shown under the
 * pointer and what the click does cannot differ. To add one: write its aim
 * function, list it here, and give it a label and hint in tool-shortcuts.ts.
 */
export const POINTING_COMMANDS = { mirror: aimMirror, tangent: aimTangent, spread: aimSpread, dart: aimDart }

export type PointingCommand = keyof typeof POINTING_COMMANDS

export type PointingPick = { point: Point; shapeId: string | null }

export type PointingContext = {
  /** Everything on screen, and the part of it that is not locked. */
  shapes: Shape[]
  editable: Shape[]
  foldLines: FoldLine[]
  stitchHoles: StitchHole[]
  /** All of the drawing with its pieces and seams, for commands that change a piece. */
  workspace: PieceWorkspace | null
  selectedShapeIds: string[]
  picks: PointingPick[]
  /** The pointer, and where it lands with snapping. Null while it is off the drawing. */
  point: Point | null
  snapped: Point | null
  /** How far from the pointer a line still counts as pointed at. */
  reachMm: number
  layerId: string
  lineTypeId: string
  /** Kind and size of new stitch holes. */
  holeDefaults: StitchHoleDefaults
  preferences: InterfacePreferences
}

export type DocumentChange = {
  shapes?: (previous: Shape[]) => Shape[]
  stitchHoles?: (previous: StitchHole[]) => StitchHole[]
  dimensionLines?: (previous: DimensionLine[]) => DimensionLine[]
  /** Any other list of a piece's document, given as the whole document before and after. */
  document?: { before: PieceDocument; after: PieceDocument }
}

export type PointingAim = {
  /** What a click does here, or what is still needed. */
  message: string
  preview?: Shape[]
  previewHoles?: StitchHole[]
  /** Lines the command is working with, drawn over the drawing. */
  marked?: Shape[]
  /** At most one of these happens on a click. */
  select?: string[]
  pick?: PointingPick
  change?: DocumentChange
  /** What the status line says after the change. */
  done?: string
  /** Keep the picks after the change, so the same picks can give another result. */
  keepPicks?: boolean
}

export function isPointingCommand(mode: string | null): mode is PointingCommand {
  return mode !== null && Object.hasOwn(POINTING_COMMANDS, mode)
}

import type { Point, Shape } from '../../cad/cad-types'

export type PanState = {
  startX: number
  startY: number
  originX: number
  originY: number
  /** Screen displacement and wheel scale can be ahead of the React commit. */
  dx?: number
  dy?: number
  wheelScale?: number
  didMove?: boolean
  pointerId: number
}

export type ShapeDragState = {
  pointerId: number
  start: Point
  /** Screen position of the press: a drag starts once the pointer leaves it. */
  startClient: Point
  /** Point of the dragged shapes that lands on grid and object snaps. */
  anchor: Point
  shapeIds: string[]
  initialShapesById: Map<string, Shape>
  didMove: boolean
}

export type HandlePointKey = 'start' | 'mid' | 'control' | 'control1' | 'control2' | 'center' | 'end'

export type CanvasInteractionPreview =
  | {
      kind: 'move'
      shapeIds: string[]
      deltaX: number
      deltaY: number
    }
  | {
      kind: 'handle'
      shapeId: string
      pointKey: HandlePointKey
      point: Point
      followControl?: boolean
    }
  | {
      kind: 'selection-box'
      start: Point
      end: Point
      mode: 'crossing' | 'contained'
    }

export type HandleDragState = {
  pointerId: number
  startClient: Point
  didMove: boolean
  shapeId: string
  pointKey: HandlePointKey
}

import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { ContextMenuItem } from '../components/CanvasContextMenu'
import { dragThresholdPx } from '../ops/shape-picking'

type Menu = { x: number; y: number; items: ContextMenuItem[] }
type Press = { x: number; y: number; id: number; moved: boolean }

/** Browsers dispatch contextmenu on either press or release. Let a stationary
 * right release own the menu, and leave keyboard and long-press events intact. */
export function useCanvasMenu(build?: () => ContextMenuItem[]) {
  const [contextMenu, setContextMenu] = useState<Menu | null>(null)
  const press = useRef<Press | null>(null)
  const released = useRef(-Infinity)
  const show = (x: number, y: number) => {
    const items = build?.()
    if (items?.length) setContextMenu({ x, y, items })
  }
  const begin = (event: PointerEvent) => {
    released.current = -Infinity
    press.current = event.button === 2 && event.pointerType !== 'touch'
      ? { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false }
      : null
  }
  const waiting = (event: PointerEvent) => {
    const start = press.current
    if (!start || event.pointerId !== start.id) return false
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= dragThresholdPx(event.pointerType)) start.moved = true
    return !start.moved
  }
  const finish = (event: PointerEvent) => {
    if (press.current?.id !== event.pointerId) return
    if (event.type === 'pointerup' && waiting(event)) show(event.clientX, event.clientY)
    press.current = null
    released.current = event.timeStamp
  }
  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    if (event.button === 2 && (press.current || event.timeStamp - released.current < 500)) return
    show(event.clientX, event.clientY)
  }
  return { contextMenu, close: () => setContextMenu(null), begin, waiting, finish, onContextMenu }
}

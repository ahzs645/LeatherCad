import { useEffect, useRef, useState } from 'react'
import { useTranslate } from '../hooks/useTranslate'
import { GridOptions } from './GridOptions'
import './GridOptionsButton.css'

const POPOVER_WIDTH_PX = 340

/** Status-bar button that opens the grid options above it. */
export function GridOptionsButton() {
  const t = useTranslate()
  // Placed on the screen itself: the status bar hides whatever sticks out of it.
  const [place, setPlace] = useState<{ left: number; bottom: number } | null>(null)
  const open = place !== null
  const rootRef = useRef<HTMLSpanElement | null>(null)
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setPlace(null)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopImmediatePropagation()
      setPlace(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [open])
  return (
    <span className="grid-options-anchor" ref={rootRef}>
      <button type="button" data-testid="grid-options-button" aria-haspopup="dialog" aria-expanded={open} title={t('Grid and snapping options')} onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          setPlace(open ? null : { left: Math.max(8, Math.min(box.left, window.innerWidth - POPOVER_WIDTH_PX - 8)), bottom: window.innerHeight - box.top + 8 })
        }}>
        {t('Grid…')}
      </button>
      {place && (
        <div className="grid-options-popover" style={{ ...place, width: POPOVER_WIDTH_PX }} role="dialog" aria-label={t('Grid and snapping options')}>
          <strong>{t('Grid and snapping')}</strong>
          <GridOptions />
        </div>
      )}
    </span>
  )
}

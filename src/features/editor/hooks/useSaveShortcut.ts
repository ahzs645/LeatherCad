import { useEffect, useLayoutEffect, useRef } from 'react'

/** Ctrl/Cmd+S saves the drawing instead of the web page. An open window keeps the keys to itself. */
export function useSaveShortcut(save: () => void) {
  const latest = useRef(save)
  useLayoutEffect(() => { latest.current = save })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 's') return
      event.preventDefault()
      if (!event.repeat && !document.querySelector('[aria-modal="true"]')) latest.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

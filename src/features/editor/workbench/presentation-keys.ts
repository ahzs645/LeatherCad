import type { KeyboardEvent } from 'react'
import type { Presentation } from '../hooks/usePresentation'

/** Arrows turn the slides and the space bar plays them, except in a control that needs the key itself. */
export function presentationKeys({ go, play }: Pick<Presentation, 'go' | 'play'>) {
  return (event: KeyboardEvent<HTMLElement>) => {
    // Nothing behind the presentation may answer to a key.
    event.stopPropagation()
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowRight' || event.key === 'PageDown') go(1)
    else if (event.key === 'ArrowLeft' || event.key === 'PageUp') go(-1)
    else if (event.key === ' ' && !(event.target as HTMLElement).closest('button')) play()
    else return
    event.preventDefault()
  }
}

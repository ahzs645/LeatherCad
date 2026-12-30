import type { useOpening } from '../hooks/useOpening'
import { describeOpening } from './opening-text'

/** Opens and closes the finished piece at the folds nothing sewn holds shut. */
export function OpenCloseBar({ openClose }: { openClose: ReturnType<typeof useOpening> }) {
  const { opening, closed, setClosed, isPlaying, play } = openClose
  if (!opening) {
    return null
  }
  return (
    <div className="open-close-bar" role="group" aria-label="Open and close">
      <button type="button" onClick={play}>{isPlaying ? 'Stop' : closed >= 1 ? 'Open' : 'Close'}</button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={closed}
        aria-label="How far closed"
        aria-valuetext={describeOpening(opening.steps, closed)}
        onChange={(event) => setClosed(Number(event.target.value))}
      />
      <output>{describeOpening(opening.steps, closed)}</output>
    </div>
  )
}

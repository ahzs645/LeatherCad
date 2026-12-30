import { useOpeningPosition, type OpenClose } from '../hooks/useOpening'

/** Opens and closes the finished piece at the folds nothing sewn holds shut. */
export function OpenCloseBar({ openClose }: { openClose: OpenClose }) {
  const { opening, player } = openClose
  const { closed, isPlaying } = useOpeningPosition(openClose)
  if (!opening) {
    return null
  }
  const state = closed <= 0 ? 'Open' : closed >= 1 ? 'Closed' : `${Math.round(closed * 100)}% closed`
  return (
    <div className="open-close-bar" role="group" aria-label="Open and close">
      <button type="button" onClick={() => player.play(opening.steps.length)}>{isPlaying ? 'Stop' : closed >= 1 ? 'Open' : 'Close'}</button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={closed}
        aria-label="How far closed"
        aria-valuetext={state}
        onChange={(event) => player.setClosed(Number(event.target.value))}
      />
      <output>{state}</output>
    </div>
  )
}

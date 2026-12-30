import { useOpeningPosition, type OpenClose } from '../hooks/useOpening'
import type { OpeningFilm } from '../hooks/useOpeningFilm'

/** Opens and closes the finished piece at the folds nothing sewn holds shut. */
export function OpenCloseBar({ openClose, film, why }: { openClose: OpenClose; film: OpeningFilm; why: string | null }) {
  const { opening, player } = openClose
  const { closed, isPlaying, reach } = useOpeningPosition(openClose)
  if (!opening) {
    return null
  }
  if (film.share !== null) {
    return (
      <div className="open-close-bar" role="group" aria-label="Making a video">
        <button type="button" onClick={film.stop}>Stop</button>
        <progress max={1} value={film.share} aria-label="Video made so far" />
        <output>{Math.round(film.share * 100)}% filmed</output>
      </div>
    )
  }
  const isStopped = reach < 1 && closed >= reach
  const state = isStopped ? `Stops at ${Math.round(reach * 100)}%` : closed <= 0 ? 'Open' : closed >= 1 ? 'Closed' : `${Math.round(closed * 100)}% closed`
  return (
    <div className="open-close-bar" role="group" aria-label="Open and close">
      <button type="button" onClick={() => player.play(opening.steps.length)}>{isPlaying ? 'Stop' : closed >= reach ? 'Open' : 'Close'}</button>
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
      {isStopped && why && <p role="status">{why}</p>}
    </div>
  )
}

import { useOpeningPosition, type OpenClose } from '../hooks/useOpening'
import type { OpeningFilm } from '../hooks/useOpeningFilm'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

/** Opens and closes the finished piece at the folds nothing sewn holds shut. */
export function OpenCloseBar({ openClose, film, why, onPresent }: { openClose: OpenClose; film: OpeningFilm; why: string | null; onPresent?: () => void }) {
  const t = useTranslate()
  const { opening, player } = openClose
  const { closed, isPlaying, reach } = useOpeningPosition(openClose)
  if (!opening) {
    return null
  }
  if (film.share !== null) {
    return (
      <div className="open-close-bar" role="group" aria-label={t('Making a video')}>
        <button type="button" onClick={film.stop}>{t('Stop')}</button>
        <progress max={1} value={film.share} aria-label={t('Video made so far')} />
        <output>{fillText(t('{percent}% filmed'), { percent: Math.round(film.share * 100) })}</output>
      </div>
    )
  }
  const isStopped = reach < 1 && closed >= reach
  const state = isStopped ? fillText(t('Stops at {percent}%'), { percent: Math.round(reach * 100) }) : closed <= 0 ? t('Open.state', 'Open') : closed >= 1 ? t('Closed.state', 'Closed') : fillText(t('{percent}% closed'), { percent: Math.round(closed * 100) })
  return (
    <div className="open-close-bar" role="group" aria-label={t('Open and close')}>
      <button type="button" onClick={() => player.play(opening.steps.length)}>{t(isPlaying ? 'Stop' : closed >= reach ? 'Open' : 'Close')}</button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={closed}
        aria-label={t('How far closed')}
        aria-valuetext={state}
        onChange={(event) => player.setClosed(Number(event.target.value))}
      />
      <output>{state}</output>
      {onPresent && <button type="button" onClick={onPresent}>{t('Present')}</button>}
      {isStopped && why && <p role="status">{why}</p>}
    </div>
  )
}

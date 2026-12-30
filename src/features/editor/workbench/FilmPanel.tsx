import { useState } from 'react'
import type { OpeningFilm } from '../hooks/useOpeningFilm'
import { FILM_LOOKS, FILM_SIZES, type FilmLook, type FilmShape } from '../three/opening-film'

/** A short video of the piece opening and shutting, for customers or a listing. */
export function FilmPanel({ film }: { film: OpeningFilm }) {
  const [shape, setShape] = useState<FilmShape>('square')
  const [look, setLook] = useState<FilmLook>('light')
  if (!film.canFilm) return null
  const isFilming = film.share !== null
  return (
    <details className="control-block inspector-disclosure film-panel">
      <summary><h3>Video of it opening</h3></summary>
      <p className="hint">Filmed from where you look at it now, with the leather, thread and contents you see.</p>
      <label className="field-row">
        <span>Picture</span>
        <select aria-label="Picture" value={shape} disabled={isFilming} onChange={(event) => setShape(event.target.value as FilmShape)}>
          {Object.entries(FILM_SIZES).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label className="field-row">
        <span>Background</span>
        <select aria-label="Background" value={look} disabled={isFilming} onChange={(event) => setLook(event.target.value as FilmLook)}>
          {Object.entries(FILM_LOOKS).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => (isFilming ? film.stop() : void film.make(shape, look))}>{isFilming ? 'Stop the video' : 'Make the video'}</button>
      {film.message && <p className="hint" role="status">{film.message}</p>}
    </details>
  )
}

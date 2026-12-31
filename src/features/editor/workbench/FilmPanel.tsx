import { useState } from 'react'
import { filmName, type OpeningFilm } from '../hooks/useOpeningFilm'
import { safeLocalStorageGet, safeLocalStorageSet } from '../ops/safe-storage'
import {
  DEFAULT_FILM, FILM_HOLD_S, FILM_LOOKS, FILM_MOVES, FILM_PACES, FILM_QUALITIES, FILM_RATES, FILM_SIZES, FILM_TURNS, FILM_VIEWS, readFilmSettings,
  type FilmSettings,
} from '../three/opening-film'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

/** Kept on this computer, for the next video of whatever drawing. */
const KEPT_AS = 'leathercad-video-settings'

function keptSettings() {
  try {
    return readFilmSettings(JSON.parse(safeLocalStorageGet(KEPT_AS) ?? 'null'))
  } catch {
    return DEFAULT_FILM
  }
}

const labelled = (choices: Record<string, string | { label: string }>) => Object.entries(choices).map(([value, choice]) => ({ value, label: typeof choice === 'string' ? choice : choice.label }))

const CHOICES = [
  { id: 'shape', name: 'Picture', options: labelled(FILM_SIZES) },
  { id: 'look', name: 'Background', options: labelled(FILM_LOOKS) },
  { id: 'moves', name: 'What it does', options: labelled(FILM_MOVES) },
  { id: 'pace', name: 'Speed', options: labelled(FILM_PACES) },
  { id: 'view', name: 'Seen from', options: labelled(FILM_VIEWS) },
  { id: 'turn', name: 'Camera turns', options: labelled(FILM_TURNS) },
  { id: 'fps', name: 'Pictures a second', options: FILM_RATES.map((rate) => ({ value: String(rate), label: String(rate) })) },
  { id: 'quality', name: 'Quality', options: labelled(FILM_QUALITIES) },
] as const

/** A short video of the piece opening and shutting, for customers or a listing. */
export function FilmPanel({ film }: { film: OpeningFilm }) {
  const t = useTranslate()
  const [settings, setSettings] = useState<FilmSettings>(keptSettings)
  const [name, setName] = useState('')
  if (!film.canFilm) return null
  const isFilming = film.share !== null
  const change = (patch: Partial<Record<keyof FilmSettings, unknown>>) => {
    const next = readFilmSettings({ ...settings, ...patch })
    setSettings(next)
    safeLocalStorageSet(KEPT_AS, JSON.stringify(next))
  }
  return (
    <details className="control-block inspector-disclosure film-panel">
      <summary><h3>{t('Video of it opening')}</h3></summary>
      <p className="hint">{t('Filmed with the leather, thread and contents you see. These settings are kept for next time.')}</p>
      {CHOICES.map(({ id, name: label, options }) => (
        <label key={id} className="field-row">
          <span>{t(label)}</span>
          <select aria-label={t(label)} value={String(settings[id])} disabled={isFilming} onChange={({ target: { value } }) => change({ [id]: id === 'fps' ? Number(value) : value })}>
            {options.map((option) => <option key={option.value} value={option.value}>{t(option.label)}</option>)}
          </select>
        </label>
      ))}
      <label className="field-row">
        <span>{fillText(t('Stays open {seconds} s'), { seconds: settings.holdS.toFixed(1) })}</span>
        <input type="range" aria-label={t('Seconds it stays open')} min={FILM_HOLD_S.min} max={FILM_HOLD_S.max} step={0.2} value={settings.holdS} disabled={isFilming}
          onChange={({ target: { value } }) => change({ holdS: Number(value) })} />
      </label>
      <label className="field-row">
        <span>{t('File name')}</span>
        <input type="text" aria-label={t('File name')} value={name} placeholder={filmName(settings.shape)} disabled={isFilming} onChange={({ target: { value } }) => setName(value)} />
      </label>
      <p className="hint">{fillText(t('About {seconds} seconds long.'), { seconds: Math.max(1, Math.round(film.secondsOf(settings))) })}</p>
      <div className="button-row">
        <button type="button" onClick={() => (isFilming ? film.stop() : void film.make(settings, name))}>{t(isFilming ? 'Stop the video' : 'Make the video')}</button>
        <button type="button" disabled={isFilming} onClick={() => change(DEFAULT_FILM)}>{t('Usual settings')}</button>
      </div>
      {film.message && <p className="hint" role="status">{t(film.message)}</p>}
    </details>
  )
}

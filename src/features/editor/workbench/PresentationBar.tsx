import { useEffect, type KeyboardEvent } from 'react'
import type { Presentation } from '../hooks/usePresentation'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'
import { saidText, sizeText } from '../preview/cutting-list-sheet'
import { useEditorUISelector } from '../state/providers/EditorUIStateProvider'
import { pieceColor } from '../three/presentation'

const MOST_DETAILS = 3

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

/** Above the model: what is shown, and the pieces to choose from, each in its colour. */
export function PresentationHead({ presentation: { pieces, focusId, focusOn, close, slide }, title }: { presentation: Presentation; title: string }) {
  const t = useTranslate()
  const isColored = slide?.colors === 'pieces'
  return (
    <header className="presentation-head">
      <h2>{title}</h2>
      <button type="button" onClick={close}>{t('Leave the presentation')}</button>
      <div className="presentation-pieces" role="group" aria-label={t('What is shown')}>
        <button type="button" aria-pressed={focusId === null} onClick={() => focusOn(null)}>{t('The whole piece')}</button>
        {pieces.map(({ id, name }, index) => (
          <button key={id} type="button" aria-pressed={focusId === id} onClick={() => focusOn(id)}>
            {isColored && <span className="presentation-swatch" style={{ background: pieceColor(index) }} aria-hidden="true" />}
            {name}
          </button>
        ))}
      </div>
    </header>
  )
}

/** Under the model: what is seen there, and the way through the slides. */
export function PresentationFoot({ presentation: { slides, index, slide, pieces, isPlaying, go, goTo, play } }: { presentation: Presentation }) {
  const t = useTranslate()
  const unit = useEditorUISelector((state) => state.displayUnit)
  const alone = pieces.find(({ id }) => id === slide?.aloneId)
  const details = alone ? [sizeText(alone, unit), ...(alone.cloth ? [t(alone.cloth)] : [])] : (slide?.details ?? []).slice(0, MOST_DETAILS).map((detail) => saidText(detail, t, unit))

  // Left alone it goes on by itself; a hidden page should not.
  useEffect(() => {
    if (!isPlaying) return
    const pause = () => { if (document.hidden) play() }
    document.addEventListener('visibilitychange', pause)
    return () => document.removeEventListener('visibilitychange', pause)
  }, [isPlaying, play])

  return (
    <footer className="presentation-foot">
      <div className="presentation-said" role="status">
        <h3>{slide ? saidText(slide.said, t, unit) : t('Reading the drawing…')}</h3>
        {details.length > 0 && <ul>{details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}
      </div>
      <div className="presentation-way">
        <button type="button" disabled={index === 0} onClick={() => go(-1)}>{t('Back.step', 'Back')}</button>
        <button type="button" className="button-primary" onClick={play}>{t(isPlaying ? 'Pause' : 'Play')}</button>
        <button type="button" disabled={index >= slides.length - 1} onClick={() => go(1)}>{t('Next')}</button>
        <input type="range" min={0} max={Math.max(0, slides.length - 1)} value={index} aria-label={t('Slide')} aria-valuetext={slide ? saidText(slide.said, t, unit) : undefined} onChange={(event) => goTo(Number(event.target.value))} />
        <output>{fillText(t('{step} of {count}'), { step: index + 1, count: slides.length })}</output>
      </div>
    </footer>
  )
}

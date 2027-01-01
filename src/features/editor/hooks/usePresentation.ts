import { useEffect, useMemo, useState, type RefObject } from 'react'
import { liftAt, looksOf, slidesOf, SLIDE_MS, type Presented, type Slide } from '../three/presentation'
import { viewAtStep, type ShownStep } from '../three/step-view'
import type { ThreeBridge } from '../three/three-bridge'
import type { ThreeBridgeDocument } from '../three/three-bridge-types'
import type { CuttingList } from '../ops/cutting-list'
import type { MakingSteps } from './useMakingSteps'
import type { OpenClose } from './useOpening'

const prefersStill = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Who is shown what, and at which slide. */
type Position = { focusId: string | null; index: number; isPlaying: boolean }
const START: Position = { focusId: null, index: 0, isPlaying: false }

export function usePresentationPosition() {
  const [position, setPosition] = useState<Position | null>(null)
  return { position, setPosition }
}

function shownAt(slide: Slide, { steps, study }: CuttingList, document: ThreeBridgeDocument, openedAt: OpenClose['openedAt']): ShownStep | null {
  if (slide.stepIndex === null) return null
  const shown = viewAtStep({ document, steps, index: slide.stepIndex, study, openedAt })
  const { aloneId } = slide
  if (!shown.view || !aloneId) return shown
  return { ...shown, view: { ...shown.view, pieceIds: new Set([aloneId]), lines: [], key: `alone:${aloneId}` } }
}

/** Shows the pattern to somebody, one slide after another. Only a way of looking: nothing of it goes into the document. */
export function usePresentation({ place: { position, setPosition }, making, openClose, document, selectedPieceIds }: {
  place: ReturnType<typeof usePresentationPosition>
  making: MakingSteps
  openClose: OpenClose
  document: ThreeBridgeDocument
  /** One that is picked is what the presentation begins with. */
  selectedPieceIds: ReadonlySet<string>
}) {
  const { list } = making
  const { opening, openedAt } = openClose
  const isOpen = position !== null
  const focusId = position?.focusId ?? null
  const slides = useMemo(() => (isOpen && list ? slidesOf(list, focusId, { opens: opening !== null }) : []), [focusId, isOpen, list, opening])
  const index = Math.min(position?.index ?? 0, Math.max(0, slides.length - 1))
  const slide = slides.at(index) ?? null
  const shown = useMemo(() => (slide && list ? shownAt(slide, list, document, openedAt) : null), [document, list, openedAt, slide])
  const presented = useMemo<Presented | null>(
    () => (slide && list ? { looks: looksOf(slide, list.pieces.map(({ id }) => id), focusId), openedAt } : null),
    [focusId, list, openedAt, slide],
  )

  const goTo = (to: number) => setPosition((now) => now && { ...now, index: Math.min(Math.max(to, 0), slides.length - 1) })
  return {
    isOpen, slides, index, slide, shown, presented, focusId,
    isPlaying: position?.isPlaying ?? false,
    pieces: list?.pieces ?? [],
    open: () => setPosition({ ...START, focusId: selectedPieceIds.size === 1 ? [...selectedPieceIds][0] : null }),
    close: () => setPosition(null),
    focusOn: (pieceId: string | null) => setPosition((now) => now && { ...now, focusId: pieceId, index: 0 }),
    goTo,
    go: (by: 1 | -1) => goTo(index + by),
    /** From the start once it has come to the end. */
    play: () => setPosition((now) => now && { ...now, isPlaying: !now.isPlaying, index: !now.isPlaying && index >= slides.length - 1 ? 0 : index }),
  }
}

export type Presentation = ReturnType<typeof usePresentation>

/** What moves on a slide, and the next one coming up by itself. */
export function usePresentationMotion({ bridgeRef, presentation: { isOpen, slide, slides, index, shown, isPlaying }, place: { setPosition }, openClose: { opening, player } }: {
  bridgeRef: RefObject<ThreeBridge | null>
  presentation: Presentation
  place: ReturnType<typeof usePresentationPosition>
  openClose: OpenClose
}) {
  const foldCount = opening?.steps.length ?? 0

  // Afterwards it stands as open as it did before.
  useEffect(() => {
    if (!isOpen) return
    const { closed } = player.position()
    return () => player.setClosed(closed)
  }, [isOpen, player])

  useEffect(() => {
    if (!slide?.closed) return
    const [from, to] = slide.closed
    player.setClosed(from)
    if (from === to) return
    const timer = setTimeout(() => player.play(foldCount), SLIDE_MS.read / 2)
    return () => { clearTimeout(timer); player.stop() }
  }, [foldCount, player, slide])

  const liftMm = shown?.view?.raised?.liftMm ?? 0
  useEffect(() => {
    if (!slide?.lowers || liftMm === 0 || prefersStill()) return
    const began = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      const lift = liftAt(now - began)
      bridgeRef.current?.setLift(liftMm * lift)
      if (lift > 0) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [bridgeRef, liftMm, slide])

  useEffect(() => {
    if (!isPlaying || !slide) return
    const moves = slide.closed && slide.closed[0] !== slide.closed[1]
    const isLast = index >= slides.length - 1
    const timer = setTimeout(() => {
      setPosition((now) => now && (isLast ? { ...now, isPlaying: false } : { ...now, index: index + 1 }))
    }, moves ? SLIDE_MS.read + foldCount * 1100 : slide.lowers ? SLIDE_MS.lowers : SLIDE_MS.still)
    return () => clearTimeout(timer)
  }, [foldCount, index, isPlaying, setPosition, slide, slides.length])
}

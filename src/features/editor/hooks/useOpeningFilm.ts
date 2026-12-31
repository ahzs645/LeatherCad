import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { encodeFilm } from '../three/film-encoder'
import { FILM_SIZES, filmFrames, filmSeconds, type FilmSettings } from '../three/opening-film'
import type { ThreeBridge } from '../three/three-bridge'
import type { OpenClose } from './useOpening'
import { sayNow, translateNow } from '../ops/fill-text'

export const filmName = (shape: string) => `leathercad-opening-${shape}`

export type FilmState = { share: number | null; message: string | null }

/** Makes a video of the finished piece opening and shutting, from where it is looked at now, and saves it. */
export function useOpeningFilm(bridgeRef: RefObject<ThreeBridge | null>, openClose: OpenClose, drawing: unknown) {
  const [{ share, message }, setState] = useState<FilmState>({ share: null, message: null })
  const running = useRef<AbortController | null>(null)
  const stop = useCallback(() => running.current?.abort(), [])
  // A film of one drawing must not go on with another, nor without a view to draw in.
  useEffect(() => stop, [drawing, stop])

  const { opening, player, opened, openedAt } = openClose
  const make = async (settings: FilmSettings, name: string) => {
    const { shape, fps, quality } = settings
    const bridge = bridgeRef.current
    if (!bridge || !opening || running.current) return
    const abort = new AbortController()
    running.current = abort
    player.setClosed(player.position().closed)
    setState({ share: 0, message: null })
    const { width, height } = FILM_SIZES[shape]
    const frames = filmFrames(opening.steps.length, settings)
    // Lets the notice be drawn first: placing the camera takes a moment.
    await new Promise((resolve) => setTimeout(resolve, 30))
    const film = bridge.startFilm({
      frames, width, height, settings,
      // What does not close all the way is not shown closed.
      openedAt: (closed) => openedAt(closed * player.position().reach),
    })
    let said: string | null = null
    try {
      if (!film) throw new Error('The 3D view is not ready')
      const { blob } = await encodeFilm({
        canvas: film.canvas, width, height, fps, quality, count: frames.length, draw: film.draw, signal: abort.signal,
        onProgress: (done) => setState({ share: done, message: null }),
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${name.trim().replace(/\.mp4$/i, '').replace(/[\\/:*?"<>|]+/g, '-') || filmName(shape)}.mp4`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      said = `Saved ${link.download}: ${Math.round(frames.length / fps)} seconds, ${width} × ${height}, ${(blob.size / 1e6).toFixed(1)} MB.`
    } catch (error) {
      said = abort.signal.aborted ? 'Stopped. No video was saved.' : sayNow('No video was saved. {reason}.', { reason: translateNow(error instanceof Error ? error.message : 'Something went wrong') })
    } finally {
      film?.end()
      bridge.setOpened(opened())
      running.current = null
      setState({ share: null, message: said })
    }
  }
  const secondsOf = (settings: FilmSettings) => filmSeconds(opening?.steps.length ?? 1, settings)
  return { canFilm: opening !== null, secondsOf, share, message, make, stop }
}

export type OpeningFilm = ReturnType<typeof useOpeningFilm>

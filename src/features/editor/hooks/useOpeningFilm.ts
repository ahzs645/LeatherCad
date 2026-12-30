import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { encodeFilm } from '../three/film-encoder'
import { FILM_FPS, FILM_SIZES, filmFrames, type FilmLook, type FilmShape } from '../three/opening-film'
import type { ThreeBridge } from '../three/three-bridge'
import type { OpenClose } from './useOpening'

export type FilmState = { share: number | null; message: string | null }

/** Makes a video of the finished piece opening and shutting, from where it is looked at now, and saves it. */
export function useOpeningFilm(bridgeRef: RefObject<ThreeBridge | null>, openClose: OpenClose, drawing: unknown) {
  const [{ share, message }, setState] = useState<FilmState>({ share: null, message: null })
  const running = useRef<AbortController | null>(null)
  const stop = useCallback(() => running.current?.abort(), [])
  // A film of one drawing must not go on with another, nor without a view to draw in.
  useEffect(() => stop, [drawing, stop])

  const { opening, player, opened } = openClose
  const make = async (shape: FilmShape, look: FilmLook) => {
    const bridge = bridgeRef.current
    if (!bridge || !opening || running.current) return
    const abort = new AbortController()
    running.current = abort
    player.setClosed(player.position().closed)
    setState({ share: 0, message: null })
    const { width, height } = FILM_SIZES[shape]
    const frames = filmFrames(opening.steps.length)
    // Lets the notice be drawn first: placing the camera takes a moment.
    await new Promise((resolve) => setTimeout(resolve, 30))
    const film = bridge.startFilm({
      frames, width, height, look,
      openedAt: (closed) => {
        if (closed >= 1) return null
        const { foldLines, placements } = opening.at(closed)
        return { foldLines, placements, releasedJoinIds: opening.releasedJoinIds }
      },
    })
    let said: string | null = null
    try {
      if (!film) throw new Error('The 3D view is not ready')
      const { blob } = await encodeFilm({
        canvas: film.canvas, width, height, fps: FILM_FPS, count: frames.length, draw: film.draw, signal: abort.signal,
        onProgress: (done) => setState({ share: done, message: null }),
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `leathercad-opening-${shape}.mp4`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      said = `Saved ${link.download}: ${Math.round(frames.length / FILM_FPS)} seconds, ${width} × ${height}, ${(blob.size / 1e6).toFixed(1)} MB.`
    } catch (error) {
      said = abort.signal.aborted ? 'Stopped. No video was saved.' : `No video was saved. ${error instanceof Error ? error.message : 'Something went wrong'}.`
    } finally {
      film?.end()
      bridge.setOpened(opened())
      running.current = null
      setState({ share: null, message: said })
    }
  }
  return { canFilm: opening !== null, share, message, make, stop }
}

export type OpeningFilm = ReturnType<typeof useOpeningFilm>

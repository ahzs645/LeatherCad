import { useEffect, useRef, useState } from 'react'
import { timeLabel } from './evidence'
import { scanVideo, type VideoChoice } from './video-overview'

type Props = { file: File; duration: number; seek: (time: number) => void; active: boolean }

export function VideoOverview({ file, duration, seek, active }: Props) {
  const [shots, setShots] = useState<VideoChoice[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const scan = useRef<AbortController | null>(null)

  useEffect(() => () => scan.current?.abort(), [active])

  async function run() {
    scan.current?.abort()
    const controller = new AbortController()
    const { signal } = controller
    scan.current = controller
    setBusy(true)
    setShots([])
    setError(false)
    try {
      await scanVideo(file, duration, signal, (entry) => setShots((rows) => [...rows, entry]))
    } catch {
      if (!signal.aborted) setError(true)
    } finally {
      if (scan.current === controller) setBusy(false)
    }
  }

  return <div className="wr-overview">
    <div className="wr-capture-hints">
      {busy
        ? <button type="button" onClick={() => { scan.current?.abort(); setBusy(false) }}>Stop scan</button>
        : <button type="button" onClick={() => void run()}>{shots.length ? 'Scan again' : 'Find clear frames'}</button>}
      <span role="status">{error ? 'The scan stopped. Use the timeline to choose a frame.'
        : busy ? 'Comparing local frames…'
        : shots.length ? 'Select a thumbnail, then choose Use frame. Check the angle and scale.'
        : 'Look for sharp edges at up to eight points in this video.'}</span>
    </div>
    {shots.length > 0 && <div className="wr-overview-strip" role="group" aria-label="Video frame suggestions">
      {shots.map(({ time, url }) => <button type="button" key={time} onClick={() => seek(time)}>
        <img alt="" src={url} />
        {timeLabel(time)}
      </button>)}
    </div>}
  </div>
}

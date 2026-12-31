import { useState } from 'react'
import type { WalletStill } from './capture-files'
import { studies, timeLabel, type StudyFrames } from './evidence'
import type { WalletDesign } from './spec'
import type { WalletInitialPose } from './WalletPreview'

export type Comparison = Pick<WalletStill, 'url' | 'name' | 'timeSec'> & { pose?: WalletInitialPose }

type RailProps = {
  design: WalletDesign
  frames: StudyFrames
  onChoose: (id: string) => void
}

/** Stills are optional context for a private build. Custom uploads never use the preset poses. */
export function FrameRail({ design, frames, onChoose }: RailProps) {
  const images = frames[design]
  if (!images) return null
  return (
    <div className="wr-film">
      <strong>Study frames</strong>
      <div>
        {studies[design].frames.map((item) => images[item.id] && (
          <button type="button" key={item.id} title={item.note} onClick={() => onChoose(item.id)}>
            <img src={images[item.id]} alt="" />
            <span>{item.title}<small>{timeLabel(item.time)}</small></span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function ComparePanel({ still, onClose, onMeasure }: {
  still: Comparison; onClose: () => void; onMeasure: () => void
}) {
  const [zoom, setZoom] = useState(false)
  return (
    <figure className="wr-compare">
      <figcaption>
        <span>{still.name}{still.timeSec !== undefined && ' · ' + timeLabel(still.timeSec)}</span>
        <button type="button" aria-label="Remove reference from 3D" onClick={onClose}>×</button>
      </figcaption>
      <button type="button" className="wr-zoom-still" aria-pressed={zoom} aria-label="Enlarge reference" onClick={() => setZoom(!zoom)}>
        <img src={still.url} alt={still.name} />
      </button>
      <button type="button" className="wr-link" onClick={onMeasure}>Back to measurements</button>
    </figure>
  )
}

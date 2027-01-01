/** Sample the whole clip, including its ends. At most 24 local seeks per overview. */
export function sampleWindows(duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) return []
  const count = Math.min(8, Math.max(1, Math.ceil(duration * 2)))
  return Array.from({ length: count }, (_, i) =>
    [1, 3, 5].map((n) => (i + n / 6) * duration / count))
}

/** A small central Laplacian score favours defined edges over motion blur.
 * This ranks nearby frames. It cannot identify an object or prove it is flat. */
export function edgeScore({ width, height, data }: Pick<ImageData, 'width' | 'height' | 'data'>) {
  const luma = new Uint8Array(width * height)
  for (let i = 0; i < luma.length; i++) {
    const k = i * 4
    luma[i] = (data[k] * 3 + data[k + 1] * 6 + data[k + 2]) / 10
  }
  const mx = Math.max(1, Math.floor(width * 0.1))
  const my = Math.max(1, Math.floor(height * 0.12))
  let total = 0
  for (let y = my; y < height - my; y++) {
    for (let x = mx; x < width - mx; x++) {
      const i = y * width + x
      const lap = 4 * luma[i] - luma[i - 1] - luma[i + 1] - luma[i - width] - luma[i + width]
      total += lap * lap
    }
  }
  return total
}

export type VideoChoice = { time: number; url: string }

function decode(video: HTMLVideoElement, event: 'loadeddata' | 'seeked', signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Error('Cancelled'))
    const finish = (success: boolean) => {
      clearTimeout(timer)
      video.removeEventListener(event, ready)
      video.removeEventListener('error', fail)
      signal.removeEventListener('abort', fail)
      if (success) resolve()
      else reject(new Error('Could not sample this frame.'))
    }
    const ready = () => finish(true)
    const fail = () => finish(false)
    const timer = window.setTimeout(fail, 5000)
    video.addEventListener(event, ready)
    video.addEventListener('error', fail)
    signal.addEventListener('abort', fail)
  })
}

/** Use an independent decoder so the user's playback position and current frame never move. */
export async function scanVideo(file: File, duration: number, signal: AbortSignal, add: (shot: VideoChoice) => void) {
  const video = document.createElement('video')
  video.preload = 'auto'
  video.muted = true
  video.playsInline = true
  const url = URL.createObjectURL(file)
  try {
    video.src = url
    await decode(video, 'loadeddata', signal)
    const canvas = document.createElement('canvas')
    const ratio = 192 / Math.max(1, video.videoWidth, video.videoHeight)
    canvas.width = Math.max(1, Math.round(video.videoWidth * ratio))
    canvas.height = Math.max(1, Math.round(video.videoHeight * ratio))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('No canvas available.')
    for (const times of sampleWindows(duration)) {
      let best: (VideoChoice & { score: number }) | undefined
      for (const time of times) {
        if (signal.aborted) return
        video.currentTime = time
        await decode(video, 'seeked', signal)
        if (signal.aborted) return
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const score = edgeScore(ctx.getImageData(0, 0, canvas.width, canvas.height))
        if (!best || score > best.score) best = { time, score, url: canvas.toDataURL('image/jpeg', 0.85) }
      }
      if (best) add({ time: best.time, url: best.url })
    }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}

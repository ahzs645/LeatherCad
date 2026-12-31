import { useEffect, useMemo, useRef, useState } from 'react'
import type { Point, TracingOverlay } from '../cad/cad-types'
import { KNOWN_SHEETS, orderCorners, photoOnFlat, sheetLiesWide, sizeProblem, type SizeProblem } from '../ops/photo-trace/photo-size'
import { createPhotoTraceClient, openPhoto } from '../ops/photo-trace/photo-trace-client'
import { photoFromFile, photoFromOverlay, pictureUrl, type PhotoSource } from '../ops/photo-trace/photo-trace-files'
import { DEFAULT_PHOTO_TRACE_SETTINGS, type FlatArea, type PhotoSize, type PhotoTraceFrame, type PhotoTraceSettings } from '../ops/photo-trace/photo-trace-types'
import { useLatestAnswer } from './useLatestAnswer'

export type SheetId = (typeof KNOWN_SHEETS)[number]['id'] | 'other'

export type SizeChoice = {
  kind: PhotoSize['kind']
  sheet: SheetId
  /** Sides of a sheet of another size. */
  acrossMm: number
  downMm: number
  /** Which way the sheet lies; worked out from the corners until it is set. */
  wide: 'auto' | boolean
  /** Null until they have been put somewhere. */
  corners: Point[] | null
  snap: boolean
  ends: [Point, Point] | null
  lengthMm: number
  mmPerPixel: number
}

const FIRST_CHOICE: SizeChoice = {
  kind: 'corners', sheet: 'a4', acrossMm: Number.NaN, downMm: Number.NaN, wide: 'auto', corners: null, snap: true,
  ends: null, lengthMm: 100, mmPerPixel: Number.NaN,
}

/** Keep clear of the edge of the sheet, which is a dark line in every photo. */
const SHEET_INSET_MM = 4
/** Pixels in the picture kept in the drawing. Every undo step holds a copy. */
export const KEPT_PICTURE_PIXELS = 1_500_000

/** Everything the photo dialog knows: the photo, its size, the part to trace and what came of it. */
export function usePhotoTrace(overlay: TracingOverlay | null, frame?: PhotoTraceFrame) {
  const [client] = useState(createPhotoTraceClient)
  const [source, setSource] = useState<PhotoSource | null>(null)
  const [opening, setOpening] = useState(overlay !== null || !!frame)
  const [openError, setOpenError] = useState(false)
  const [choice, setChoice] = useState<SizeChoice>(() => {
    if (!frame) return FIRST_CHOICE
    const { size } = frame
    return size.kind === 'distance'
      ? { ...FIRST_CHOICE, kind: size.kind, ends: [size.from, size.to], lengthMm: size.mm }
      : { ...FIRST_CHOICE, sheet: 'other', corners: size.corners, acrossMm: size.widthMm, downMm: size.heightMm, snap: false }
  })
  const [step, setStep] = useState<'size' | 'lines'>('size')
  const [crop, setCrop] = useState<{ key: string; area: FlatArea } | null>(null)
  const [settings, setSettings] = useState<PhotoTraceSettings>(DEFAULT_PHOTO_TRACE_SETTINGS)

  const alive = useRef(true)
  const opened = useRef(0)
  const open = async (load: () => Promise<PhotoSource>, keepChoice = false) => {
    opened.current += 1
    const turn = opened.current
    setOpening(true)
    setOpenError(false)
    try {
      const next = await load()
      if (!alive.current || turn !== opened.current) {
        URL.revokeObjectURL(next.url)
        return
      }
      setSource(next)
      setStep('size')
      if (!keepChoice) {
        setCrop(null)
        setChoice((previous) => ({
          ...previous,
          kind: next.mmPerPixel ? 'scale' : 'corners',
          mmPerPixel: next.mmPerPixel ?? Number.NaN,
          corners: null,
          ends: null,
          wide: 'auto',
        }))
      }
    } catch {
      if (alive.current && turn === opened.current) setOpenError(true)
    } finally {
      if (alive.current && turn === opened.current) setOpening(false)
    }
  }
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  })
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      client.dispose()
    }
  }, [client])
  const firstOverlay = useRef(overlay)
  const firstFrame = useRef(frame)
  useEffect(() => {
    const first = firstOverlay.current
    const still = firstFrame.current
    if (still) void openRef.current(() => photoFromFile(still.file), true)
    else if (first) void openRef.current(() => photoFromOverlay(first))
  }, [])
  useEffect(() => () => {
    if (source) URL.revokeObjectURL(source.url)
  }, [source])

  const photo = useLatestAnswer(source?.key ?? null, async () => ({ key: source!.key, loaded: await openPhoto(client, source!.file) }))
  const loaded = photo.fresh ? photo.value?.loaded ?? null : null

  // Handles start well inside the photo, where they can be seen and taken hold of.
  const corners = useMemo(() => {
    if (!loaded) return null
    const { width: w, height: h } = loaded
    return choice.corners ?? [{ x: w * 0.2, y: h * 0.2 }, { x: w * 0.8, y: h * 0.2 }, { x: w * 0.8, y: h * 0.8 }, { x: w * 0.2, y: h * 0.8 }]
  }, [choice.corners, loaded])
  const ends = useMemo((): [Point, Point] | null => {
    if (!loaded) return null
    return choice.ends ?? [{ x: loaded.width * 0.3, y: loaded.height * 0.5 }, { x: loaded.width * 0.7, y: loaded.height * 0.5 }]
  }, [choice.ends, loaded])

  const ordered = useMemo(() => corners && orderCorners(corners), [corners])
  const snapping = choice.kind === 'corners' && choice.snap && choice.corners !== null && loaded !== null
    && ordered !== null && sizeProblem({ kind: 'corners', corners: ordered, widthMm: 1, heightMm: 1 }) === null
  const snapped = useLatestAnswer(
    snapping ? `${source?.key} ${JSON.stringify(ordered)}` : null,
    () => client.ask({ ask: 'snap', corners: ordered! }),
  )
  const usedCorners = snapping ? (snapped.fresh ? snapped.value?.corners ?? ordered : null) : ordered

  const size = useMemo((): PhotoSize | null => {
    if (!loaded) return null
    if (choice.kind === 'scale') return { kind: 'scale', mmPerPixel: choice.mmPerPixel }
    if (choice.kind === 'distance') return ends && { kind: 'distance', from: ends[0], to: ends[1], mm: choice.lengthMm }
    if (!usedCorners) return null
    const sheet = KNOWN_SHEETS.find((entry) => entry.id === choice.sheet)
    if (!sheet) return { kind: 'corners', corners: usedCorners, widthMm: choice.acrossMm, heightMm: choice.downMm }
    const wide = choice.wide === 'auto' ? sheetLiesWide(usedCorners, loaded.width, loaded.height) : choice.wide
    return { kind: 'corners', corners: usedCorners, widthMm: wide ? sheet.longMm : sheet.shortMm, heightMm: wide ? sheet.shortMm : sheet.longMm }
  }, [choice, ends, loaded, usedCorners])

  const untouched = (choice.kind === 'corners' && !choice.corners) || (choice.kind === 'distance' && !choice.ends)
  const problem: SizeProblem | 'untouched' | null = !size ? null : untouched ? 'untouched' : sizeProblem(size)
  const ready = size !== null && problem === null
  const tracing = step === 'lines' && ready

  const sizeKey = ready ? `${source?.key} ${JSON.stringify(size)}` : null
  const viewUrl = useRef<string | null>(null)
  const view = useLatestAnswer(tracing ? sizeKey : null, async () => {
    const { area, picture } = await client.ask({ ask: 'view', size: size! })
    const photo = photoOnFlat(size!, loaded!.width, loaded!.height)
    const url = await pictureUrl(picture)
    if (viewUrl.current) URL.revokeObjectURL(viewUrl.current)
    viewUrl.current = url
    return { area, url, photo }
  })
  useEffect(() => () => {
    if (viewUrl.current) URL.revokeObjectURL(viewUrl.current)
  }, [])

  // A crop stays while the size is only being touched up, and goes when it is another kind of thing.
  const cropKey = size?.kind === 'corners' ? `${source?.key} ${size.widthMm} ${size.heightMm}` : `${source?.key} ${size?.kind}`
  const whole = view.fresh ? view.value?.area ?? null : null
  const sheetArea = useMemo((): FlatArea | null => (size?.kind === 'corners'
    ? { x: SHEET_INSET_MM, y: SHEET_INSET_MM, width: size.widthMm - 2 * SHEET_INSET_MM, height: size.heightMm - 2 * SHEET_INSET_MM }
    : null), [size])
  const area = useMemo((): FlatArea | null => {
    if (!whole) return null
    const onPaper = size?.kind === 'corners' && (choice.sheet === 'a4' || choice.sheet === 'letter')
    const wanted = crop?.key === cropKey ? crop.area : onPaper && sheetArea ? sheetArea : whole
    const x = Math.max(whole.x, wanted.x)
    const y = Math.max(whole.y, wanted.y)
    return {
      x,
      y,
      width: Math.max(1, Math.min(whole.x + whole.width, wanted.x + wanted.width) - x),
      height: Math.max(1, Math.min(whole.y + whole.height, wanted.y + wanted.height) - y),
    }
  }, [choice.sheet, crop, cropKey, sheetArea, size, whole])

  const request = tracing && area ? { size: size, area, settings } : null
  const traced = useLatestAnswer(
    request ? `${source?.key} ${JSON.stringify(request)}` : null,
    async () => ({ result: await client.ask({ ask: 'trace', request: request! }), key: source!.key }),
  )
  // While a slider moves the last result stays up; a result from another photo or size does not.
  const result = tracing && view.fresh && traced.value?.key === source?.key ? traced.value?.result ?? null : null

  // A file that will not decode is as good as none: the choice of photo comes back, with the reason.
  const unreadable = photo.fresh && photo.error !== null
  return {
    client, source: unreadable ? null : source, opening: opening || (source !== null && !photo.fresh),
    openError: openError || unreadable,
    loaded, choice, setChoice, corners, ends, usedCorners, snapping, snap: snapped, size, problem, ready,
    step, setStep, view: view.fresh ? view.value : null, viewError: view.fresh ? view.error : null,
    area, whole, sheetArea, setArea: (next: FlatArea) => setCrop({ key: cropKey, area: next }),
    settings, setSettings: (patch: Partial<PhotoTraceSettings>) => setSettings((previous) => ({ ...previous, ...patch })),
    result, working: tracing && !traced.fresh, traceError: traced.fresh ? traced.error : null,
    openFile: (file: File, page = 1, keepChoice = false) => open(() => photoFromFile(file, page), keepChoice),
    openOverlay: (next: TracingOverlay) => open(() => photoFromOverlay(next)),
  }
}

export type PhotoTraceModel = ReturnType<typeof usePhotoTrace>

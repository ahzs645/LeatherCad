import { useStatusText } from '../hooks/useStatusText'
import { useTranslate } from '../hooks/useTranslate'
import { fillText } from '../ops/fill-text'

type EditorStatusBarProps = {
  toolLabel: string
  status: string
  selectionInfo?: string | null
  displayUnit: 'mm' | 'in'
  zoomPercent: number
  visibleShapeCount: number
  shapeCount: number
  layerCount: number
  sketchGroupCount: number
  visibleLineTypeCount: number
  lineTypeCount: number
  foldLineCount: number
  stitchHoleCount: number
  seamAllowanceCount: number
  constraintCount: number
  hardwareMarkerCount: number
  tracingOverlayCount: number
  templateCount: number
}

export function EditorStatusBar({
  toolLabel,
  status,
  selectionInfo,
  displayUnit,
  zoomPercent,
  visibleShapeCount,
  shapeCount,
  layerCount,
  sketchGroupCount,
  visibleLineTypeCount,
  lineTypeCount,
  foldLineCount,
  stitchHoleCount,
  seamAllowanceCount,
  constraintCount,
  hardwareMarkerCount,
  tracingOverlayCount,
  templateCount,
}: EditorStatusBarProps) {
  const t = useTranslate()
  const say = useStatusText()
  const counts: Array<[text: string, count: number]> = [
    [t('{count} layers'), layerCount],
    [t('{count} sub-sketches'), sketchGroupCount],
    [fillText(t('{visible}/{count} line types'), { visible: visibleLineTypeCount }), lineTypeCount],
    [t('{count} bends'), foldLineCount],
    [t('{count} stitch holes'), stitchHoleCount],
    [t('{count} seam offsets'), seamAllowanceCount],
    [t('{count} constraints'), constraintCount],
    [t('{count} hardware markers'), hardwareMarkerCount],
    [t('{count} traces'), tracingOverlayCount],
    [t('{count} templates'), templateCount],
  ]
  return (
    <footer className="statusbar">
      <span>{fillText(t('Tool: {tool}'), { tool: t(toolLabel) })}</span>
      <span>{say(status)}</span>
      {selectionInfo ? <span className="statusbar-meta">{selectionInfo}</span> : null}
      <span className="statusbar-meta">{fillText(t('Units: {unit}'), { unit: displayUnit })}</span>
      <span className="statusbar-meta">{fillText(t('{percent}% zoom'), { percent: zoomPercent })}</span>
      <span className="statusbar-meta">{fillText(t('{visible}/{count} visible shapes'), { visible: visibleShapeCount, count: shapeCount })}</span>
      {counts.map(([text, count], index) => <span key={index} className="statusbar-meta">{fillText(text, { count })}</span>)}
    </footer>
  )
}

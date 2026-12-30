import { useEffect, useMemo } from 'react'
import { flushSync } from 'react-dom'
import type { GeneratedPattern } from '../ops/generated-patterns'
import type { GeneratorParams, WizardType } from '../ops/wizard-types'
import type { BoxStitchParams } from '../ops/box-stitch-ops'
import type { GoldenSpiralParams, MandalaSettings } from '../ops/mandala-ops'
import type { LetterStampParams } from '../ops/letter-stamp-ops'
import type { BoxStitchHelperSettings } from '../ops/box-stitch-settings'
import type { PatternPiece, Shape, SketchGroup, StitchHole, TextTransformMode } from '../cad/cad-types'
import { uid } from '../cad/cad-geometry'
import { isNativeCurve, transformNativeCurve } from '../cad/native-curve-ops'
import { getSelectionCenter } from '../ops/shape-selection-ops'
import {
  clearTerminalStitchHole,
  getTerminalStitchHoleIdForShape,
  setTerminalStitchHole,
} from '../ops/stitch-hole-ops'
import { simulateStitches, type StitchSimulatorSettings } from '../ops/stitch-simulator-ops'
import { saveBoxStitchHelperSettings } from '../ops/box-stitch-settings'

function rotateShapeWithSameId(shape: Shape, center: { x: number; y: number }, angleDeg: number): Shape {
  const rad = (angleDeg * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  if (isNativeCurve(shape)) return transformNativeCurve(shape, [cos, sin, -sin, cos, center.x - cos * center.x + sin * center.y, center.y - sin * center.x - cos * center.y])
  const rotate = (point: { x: number; y: number }) => {
    const dx = point.x - center.x
    const dy = point.y - center.y
    return {
      x: center.x + dx * cos - dy * sin,
      y: center.y + dx * sin + dy * cos,
    }
  }
  if (shape.type === 'line') {
    return { ...shape, start: rotate(shape.start), end: rotate(shape.end) }
  }
  if (shape.type === 'arc') {
    return { ...shape, start: rotate(shape.start), mid: rotate(shape.mid), end: rotate(shape.end) }
  }
  if (shape.type === 'bezier') {
    return { ...shape, start: rotate(shape.start), control: rotate(shape.control), end: rotate(shape.end) }
  }
  return { ...shape, start: rotate(shape.start), end: rotate(shape.end) }
}

type UseEditorCreationControllerParams = {
  shapes: Shape[]
  setShapes: React.Dispatch<React.SetStateAction<Shape[]>>
  stitchHoles: StitchHole[]
  setStitchHoles: React.Dispatch<React.SetStateAction<StitchHole[]>>
  setPatternPieces: React.Dispatch<React.SetStateAction<PatternPiece[]>>
  setSketchGroups: React.Dispatch<React.SetStateAction<SketchGroup[]>>
  setSelectedShapeIds: React.Dispatch<React.SetStateAction<string[]>>
  selectedShapeIdSet: Set<string>
  selectedStitchHole: StitchHole | null
  activeLayerId: string
  activeLineTypeId: string
  textDraftValue: string
  textFontFamily: string
  textFontSizeMm: number
  textTransformMode: TextTransformMode
  textRadiusMm: number
  textSweepDeg: number
  showStitchSimulatorModal: boolean
  stitchSimulatorSettings: StitchSimulatorSettings
  setStitchSimulatorSettings: React.Dispatch<React.SetStateAction<StitchSimulatorSettings>>
  setBoxStitchHelperSettings: React.Dispatch<React.SetStateAction<BoxStitchHelperSettings>>
  setShowBoxStitchModal: React.Dispatch<React.SetStateAction<boolean>>
  setShowBoxStitchHelperModal: React.Dispatch<React.SetStateAction<boolean>>
  setShowMandalaModal: React.Dispatch<React.SetStateAction<boolean>>
  setShowWizardModal: React.Dispatch<React.SetStateAction<boolean>>
  setShowLetterStampModal: React.Dispatch<React.SetStateAction<boolean>>
  setStatus: React.Dispatch<React.SetStateAction<string>>
  preloadBoxStitchGeneration: () => void
  applyBoxStitchToSelection: (settings: BoxStitchHelperSettings) => void
}

export function useEditorCreationController(params: UseEditorCreationControllerParams) {
  const {
    shapes,
    setShapes,
    stitchHoles,
    setStitchHoles,
    setPatternPieces,
    setSketchGroups,
    setSelectedShapeIds,
    selectedShapeIdSet,
    selectedStitchHole,
    activeLayerId,
    activeLineTypeId,
    textDraftValue,
    textFontFamily,
    textFontSizeMm,
    textTransformMode,
    textRadiusMm,
    textSweepDeg,
    showStitchSimulatorModal,
    stitchSimulatorSettings,
    setStitchSimulatorSettings,
    setBoxStitchHelperSettings,
    setShowBoxStitchModal,
    setShowBoxStitchHelperModal,
    setShowMandalaModal,
    setShowWizardModal,
    setShowLetterStampModal,
    setStatus,
    preloadBoxStitchGeneration,
    applyBoxStitchToSelection,
  } = params

  const stitchSimulatorResult = useMemo(() => {
    if (stitchHoles.length === 0) {
      return null
    }
    if (!showStitchSimulatorModal && !stitchSimulatorSettings.showSimulatorPattern) {
      return null
    }
    return simulateStitches(stitchHoles, stitchSimulatorSettings)
  }, [showStitchSimulatorModal, stitchHoles, stitchSimulatorSettings])

  useEffect(() => {
    const nextEndHoleId = selectedStitchHole
      ? getTerminalStitchHoleIdForShape(stitchHoles, selectedStitchHole.shapeId)
      : null
    setStitchSimulatorSettings((previous) =>
      previous.endHoleId === nextEndHoleId
        ? previous
        : {
            ...previous,
            endHoleId: nextEndHoleId,
          },
    )
  }, [selectedStitchHole, stitchHoles, setStitchSimulatorSettings])

  const handleMarkSelectedStitchHoleAsEnd = () => {
    if (!selectedStitchHole) {
      return
    }

    setStitchHoles((previous) => setTerminalStitchHole(previous, selectedStitchHole.id))
    setStitchSimulatorSettings((previous) => ({
      ...previous,
      endHoleId: selectedStitchHole.id,
    }))
    setStatus(`Marked hole ${selectedStitchHole.sequence + 1} as the stitch end`)
  }

  const handleClearSelectedStitchHoleEnd = () => {
    if (!selectedStitchHole) {
      return
    }

    setStitchHoles((previous) => clearTerminalStitchHole(previous, selectedStitchHole.id))
    setStitchSimulatorSettings((previous) => ({
      ...previous,
      endHoleId: null,
    }))
    setStatus(`Cleared stitch end on hole ${selectedStitchHole.sequence + 1}`)
  }

  const handleExtractSelectedBoxStitchSources = () => {
    void import('../ops/box-stitch-ops')
      .then(({ markSelectedShapesAsBoxStitchSource }) => {
        const result = markSelectedShapesAsBoxStitchSource(shapes, selectedShapeIdSet)
        if (result.updatedCount === 0) {
          setStatus('Select one or more lines, arcs, or beziers to extract as box stitch sources')
          return
        }
        setShapes(result.nextShapes)
        setStatus(`Marked ${result.updatedCount} shape${result.updatedCount === 1 ? '' : 's'} as box stitch sources`)
      })
      .catch(() => {
        setStatus('Box stitch tools failed to load')
      })
  }

  const handleClearSelectedBoxStitchSources = () => {
    void import('../ops/box-stitch-ops')
      .then(({ clearSelectedBoxStitchSources }) => {
        const result = clearSelectedBoxStitchSources(shapes, selectedShapeIdSet)
        if (result.updatedCount === 0) {
          setStatus('Selected shapes do not contain extracted box stitch sources')
          return
        }
        setShapes(result.nextShapes)
        setStatus(`Cleared box stitch sources on ${result.updatedCount} shape${result.updatedCount === 1 ? '' : 's'}`)
      })
      .catch(() => {
        setStatus('Box stitch tools failed to load')
      })
  }

  const handleApplyTextDefaultsToSelection = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more text shapes first')
      return
    }

    let updatedCount = 0
    setShapes((previous) =>
      previous.map((shape) => {
        if (!selectedShapeIdSet.has(shape.id) || shape.type !== 'text') {
          return shape
        }
        updatedCount += 1
        return {
          ...shape,
          text: textDraftValue.trim().length > 0 ? textDraftValue.trim() : shape.text,
          fontFamily: textFontFamily,
          fontSizeMm: Math.max(2, Math.min(120, textFontSizeMm)),
          transform: textTransformMode,
          radiusMm: Math.max(2, Math.min(2000, textRadiusMm)),
          sweepDeg: Math.max(-1080, Math.min(1080, textSweepDeg)),
        }
      }),
    )

    if (updatedCount === 0) {
      setStatus('Selected shapes do not include text')
      return
    }
    setStatus(`Updated ${updatedCount} text shape${updatedCount === 1 ? '' : 's'}`)
  }

  const handleGenerateBoxStitch = (params: BoxStitchParams) => {
    void import('../ops/box-stitch-ops')
      .then(({ generateBoxStitchPattern }) => {
        const result = generateBoxStitchPattern(params)
        setShapes((prev) => [...prev, ...result.guideLines])
        setStitchHoles((prev) => [...prev, ...result.stitchHoles])
        setShowBoxStitchModal(false)
        setStatus(`Generated box stitch: ${result.guideLines.length} guides, ${result.stitchHoles.length} holes`)
      })
      .catch(() => {
        setStatus('Box stitch generator failed to load')
      })
  }

  const handleOpenBoxStitchHelperModal = () => {
    if (selectedShapeIdSet.size === 0) {
      setStatus('Select one or more shapes to create a box stitch')
      return
    }
    preloadBoxStitchGeneration()
    setShowBoxStitchHelperModal(true)
  }

  const handleApplyBoxStitchHelper = (settings: BoxStitchHelperSettings) => {
    setBoxStitchHelperSettings(settings)
    saveBoxStitchHelperSettings(settings)
    applyBoxStitchToSelection(settings)
    setShowBoxStitchHelperModal(false)
  }

  const handleGenerateMandalaRadial = (settings: MandalaSettings) => {
    const selectedShapes = shapes.filter((shape) => selectedShapeIdSet.has(shape.id))
    if (selectedShapes.length === 0) {
      setStatus('Select shapes first for radial copy')
      return
    }
    void import('../ops/mandala-ops')
      .then(({ generateMandalaCircleTemplate, generateMandalaDivisionLines, generateRadialCopies }) => {
        const guideRadius = settings.radius * Math.max(0.01, settings.relativeDiameterPercent / 100)
        const rotationDeg = settings.rotationDeg ?? 0
        const guides = [
          ...(settings.includeCircleTemplate
            ? generateMandalaCircleTemplate(settings.center, guideRadius, activeLayerId, activeLineTypeId)
            : []),
          ...(settings.includeDivisionLines
            ? generateMandalaDivisionLines(settings.center, guideRadius, settings.segmentCount, activeLayerId, activeLineTypeId)
            : []),
        ].map((shape) => ({ ...shape, groupId: 'mandala-guide' }))
        const rotatedGuides =
          Math.abs(rotationDeg) > 1e-8
            ? guides.map((shape) => rotateShapeWithSameId(shape, settings.center, rotationDeg))
            : guides
        const copies = generateRadialCopies(selectedShapes, settings)
        setShapes((prev) => [...prev, ...rotatedGuides, ...copies])
        setShowMandalaModal(false)
        setStatus(`Generated ${copies.length} radial copies with ${rotatedGuides.length} guides`)
      })
      .catch(() => {
        setStatus('Mandala tools failed to load')
      })
  }

  const handleGenerateSpiral = (params: GoldenSpiralParams) => {
    void import('../ops/mandala-ops')
      .then(({ generateGoldenSpiral }) => {
        const arcs = generateGoldenSpiral(params)
        setShapes((prev) => [...prev, ...arcs])
        setShowMandalaModal(false)
        setStatus(`Generated golden spiral with ${arcs.length} arc segments`)
      })
      .catch(() => {
        setStatus('Spiral tools failed to load')
      })
  }

  const handleGenerateGoldenGuides = (center: { x: number; y: number }, size: number) => {
    void import('../ops/mandala-ops')
      .then(({ generateGoldenRatioGuides }) => {
        const guides = generateGoldenRatioGuides(center, size, activeLayerId, activeLineTypeId)
        setShapes((prev) => [...prev, ...guides])
        setShowMandalaModal(false)
        setStatus(`Generated ${guides.length} golden ratio guide lines`)
      })
      .catch(() => {
        setStatus('Golden ratio tools failed to load')
      })
  }

  const handleGenerateWhiteSilverGuides = (center: { x: number; y: number }, size: number) => {
    void import('../ops/mandala-ops')
      .then(({ generateWhiteSilverGuides }) => {
        const guides = generateWhiteSilverGuides(center, size, activeLayerId, activeLineTypeId)
        setShapes((prev) => [...prev, ...guides])
        setShowMandalaModal(false)
        setStatus(`Generated ${guides.length} white-silver (1:√2) guide lines`)
      })
      .catch(() => {
        setStatus('White-silver ratio tools failed to load')
      })
  }

  const handleUseSelectionAsMandalaCenter = () => {
    const center = getSelectionCenter(shapes, selectedShapeIdSet)
    if (!center) {
      setStatus('Select one or more shapes to set the mandala center')
      return null
    }
    setStatus(`Mandala center set to (${center.x.toFixed(2)}, ${center.y.toFixed(2)})mm`)
    return center
  }

  const handleGenerateMandalaIntersections = () => {
    void import('../ops/pattern-ops')
      .then(({ computeMandalaIntersectionCandidates }) => {
        const points = computeMandalaIntersectionCandidates(shapes)
        if (points.length === 0) {
          setStatus('No mandala intersections found')
          return
        }
        const size = 2
        const markerShapes = points.flatMap((point) => [
          {
            id: uid(),
            type: 'line' as const,
            layerId: activeLayerId,
            lineTypeId: activeLineTypeId,
            groupId: 'mandala-intersections',
            start: { x: point.x - size, y: point.y },
            end: { x: point.x + size, y: point.y },
          },
          {
            id: uid(),
            type: 'line' as const,
            layerId: activeLayerId,
            lineTypeId: activeLineTypeId,
            groupId: 'mandala-intersections',
            start: { x: point.x, y: point.y - size },
            end: { x: point.x, y: point.y + size },
          },
        ])
        setShapes((previous) => [...previous, ...markerShapes])
        setStatus(`Generated ${points.length} mandala intersection marker${points.length === 1 ? '' : 's'}`)
      })
      .catch(() => {
        setStatus('Mandala intersection tools failed to load')
      })
  }

  const handleClearMandalaIntersections = () => {
    setShapes((previous) => {
      const next = previous.filter((shape) => shape.groupId !== 'mandala-intersections')
      setStatus(
        next.length === previous.length
          ? 'No mandala intersection markers to clear'
          : `Cleared ${previous.length - next.length} mandala intersection marker shapes`,
      )
      return next
    })
  }

  /** With `replace`, the new shapes take the place of that generated pattern. */
  const handleGenerateWizardPattern = (type: WizardType, params: GeneratorParams, replace?: GeneratedPattern) => {
    void Promise.all([import('../ops/generator-fields'), import('../ops/generated-patterns')])
      .then(([{ cleanValues, generatePattern, generatorOf }, { updateGeneratedPattern }]) => {
        const { shapes: made, description } = generatePattern(type, params)
        const source = generatorOf(type)!
        const generator = { type, values: cleanValues(source, params) }
        // Drawn at once, as after a click: otherwise an undo right after it goes back one step too many.
        flushSync(() => {
          if (replace) {
            const next = updateGeneratedPattern(replace, made, shapes)
            const left = new Set(next.map((shape) => shape.id))
            setShapes(() => next)
            setStitchHoles((previous) => previous.filter((hole) => !replace.shapeIds.has(hole.shapeId)))
            setPatternPieces((previous) => previous.filter((piece) => left.has(piece.boundaryShapeId)))
            setSketchGroups((previous) => previous.map((group) => (group.id === replace.group.id ? { ...group, generator } : group)))
            setSelectedShapeIds(next.filter((shape) => shape.groupId === replace.group.id).map((shape) => shape.id))
          } else {
            const id = uid()
            setShapes((previous) => [...previous, ...made.map((shape) => ({ ...shape, groupId: id }))])
            setSketchGroups((previous) => {
              const taken = previous.filter((group) => group.generator?.type === type).length
              return [...previous, { id, name: taken > 0 ? `${source.label} ${taken + 1}` : source.label, layerId: params.layerId, visible: true, locked: false, generator }]
            })
            setSelectedShapeIds(made.map((shape) => shape.id))
          }
          setShowWizardModal(false)
          setStatus(description)
        })
      })
      .catch(() => {
        setShowWizardModal(false)
        setStatus('Pattern wizard tools failed to load')
      })
  }

  const handleGenerateLetterStamp = (params: LetterStampParams) => {
    void import('../ops/letter-stamp-ops')
      .then(({ generateLetterStampPreview }) => {
        const result = generateLetterStampPreview({ ...params, layerId: activeLayerId, lineTypeId: activeLineTypeId })
        setShapes((prev) => [...prev, ...result.textShapes, ...result.guideLines])
        setShowLetterStampModal(false)
        setStatus(`Generated letter stamp: ${result.placements.length} characters`)
      })
      .catch(() => {
        setStatus('Letter stamp tools failed to load')
      })
  }

  return {
    stitchSimulatorResult,
    handleMarkSelectedStitchHoleAsEnd,
    handleClearSelectedStitchHoleEnd,
    handleExtractSelectedBoxStitchSources,
    handleClearSelectedBoxStitchSources,
    handleApplyTextDefaultsToSelection,
    handleGenerateBoxStitch,
    handleOpenBoxStitchHelperModal,
    handleApplyBoxStitchHelper,
    handleGenerateMandalaRadial,
    handleGenerateSpiral,
    handleGenerateGoldenGuides,
    handleGenerateWhiteSilverGuides,
    handleUseSelectionAsMandalaCenter,
    handleGenerateMandalaIntersections,
    handleClearMandalaIntersections,
    handleGenerateWizardPattern,
    handleGenerateLetterStamp,
  }
}

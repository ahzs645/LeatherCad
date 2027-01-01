import type { PlacedHardware } from '../assembly/hardware-checks'
import { type BufferGeometry, Group, InstancedMesh, Material, Matrix4, Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Triangle, Vector2, Vector3, type Intersection } from 'three'
import { pointInPolygon, polygonArea } from '@atelier/geometry'
import { createSolveHost, createWorkerSteadySolverPlugin, type SolveHost } from '@atelier/sim'
import { createNedoReferenceJob } from '@atelier/sim/nedo-reference'
import type { NedoBrowserState, NedoTrialQuery } from '@atelier/sim-nedo'
import type {
  AvatarSpec,
  FoldLine,
  Layer,
  LineType,
  PatternPiece,
  PiecePlacement3D,
  Point,
  SeamConnection,
  Shape,
  StitchHole,
  TextureSource,
  ThreePreviewSettings,
} from '../cad/cad-types'
import { ThreeAvatarManager } from './avatar-manager'
import { clearGroup } from './bridge/scene-lifecycle'
import { ThreeFoldManager } from './fold-manager'
import { FINAL_PRODUCT_LEATHER_NAME, outlineLeatherKey, rebuildFinalProductModel } from './final-product-model-builder'
import type { FinalProductSolveResult, StitchPair } from './final-product-types'
import {
  buildModelLayout,
  rebuildAssembledModel,
  rebuildFoldModel,
  type ModelTransform,
} from './model-builder'
import { ThreeMaterialManager } from './material-manager'
import type { PieceMeshData } from './piece-mesh'
import { EngineRuntime, type CameraFitMode } from './engine-runtime'
import { panelFrame, panelOnTable, type Panel } from './panel-on-table'
import { FILM_LOOKS, FILM_VIEWS, filmViews, viewOf, type FilmFrame, type FilmSettings } from './opening-film'
import {
  ASSEMBLED_DRAPE_MESH_NAME,
  captureCoupledLeatherSurface,
  pieceFramePointWorld,
  type AssembledPieceModel,
} from './assembled-model-builder'
import { measureSeamGaps, type SeamGap } from '../assembly/seam-gaps'
import type { ResolvedFaceJoin } from '../assembly/face-join-spots'
import type { FaceJoinGap } from './face-join-placement'
import type { FilledPockets } from './contents-model'
import type { StepView } from './step-view'
import type { Presented } from './presentation'
import type { LaidLeather } from './joined-models'
import type { RollPlan } from './opening'
import { poseFromPlacement } from './piece-pose'
import { rollModel, type FlatLeather, type RolledModel } from './rolled-model'
import { unplaced } from './shaped-placement'
import { finalPanelAt, finalPanelPoint, outlineAt, pathSegments, selectionAt, selectionPaths } from './leather-selection'
import { LINKED_POINT_COLOR } from '../ops/linked-pointer'
import type { TickLadder } from '../ops/reference-grid'
import { createFoldDrapeStore, type FoldDrapeStore } from './fold-drape-store'
import { createFoldDrapeWorkerSolver } from './fold-drape-worker-solver'
import { renderCoupledLeatherTrial } from './coupled-leather-preview'
import {
  nearestBoundaryEdge,
  pieceIdForObject,
  pieceFrameForObject,
  worldPointToDocument,
  type PickedSeamEdge,
} from './seam-edge-picking'
import type {
  OpenedLeather,
  OutlinePolygon,
  ThreeBridgeDocument,
  ThreeBridgePresentationState,
} from './three-bridge-types'

export type { OutlinePolygon, ThreeBridgeDocument, ThreeBridgePresentationState, ThreeMaterialState } from './three-bridge-types'

/** Leather on the move is drawn folded, not draped: a drape lags behind the hand. */
const NO_DRAPE: FoldDrapeStore = { resolve: () => null, isSettling: () => false, dispose: () => {} }

/**
 * Settings a timeline scrubber drives. These change on every frame of a drag, so
 * refitting the camera for each one makes the model jump about while the maker
 * is trying to watch one thing move.
 */
const SCRUB_SETTING_KEYS = ['finalFoldProgress', 'sewnStitchCount', 'contents'] as const

function withoutScrubSettings(settings: ThreePreviewSettings) {
  const rest: Record<string, unknown> = {}
  // Sorted so the comparison does not depend on the order the caller happened to
  // build the object in.
  for (const key of Object.keys(settings).sort()) {
    if ((SCRUB_SETTING_KEYS as readonly string[]).includes(key)) {
      continue
    }
    rest[key] = (settings as unknown as Record<string, unknown>)[key]
  }
  return JSON.stringify(rest)
}

/**
 * The camera the preview frames a mode with.
 *
 * The stored setting is still called `finalFoldCamera` because Final Product
 * mode was the only one that offered it, but which way you look at a model is a
 * property of looking, not of the mode. Assembled mode needs it most of all: a
 * fold read from a three-quarter view is a shape, and read from the side it is
 * an angle you can compare against the one you typed. Fold mode drives its own
 * pivot camera and Avatar mode wants to orbit a figure, so both keep the orbit.
 */
export function cameraForMode(settings: ThreePreviewSettings): CameraFitMode {
  return settings.mode === 'final' || settings.mode === 'assembled' ? settings.finalFoldCamera : 'orbit'
}

export function isOnlyScrubChange(previous: ThreePreviewSettings, next: ThreePreviewSettings) {
  return (
    withoutScrubSettings(previous) === withoutScrubSettings(next) &&
    SCRUB_SETTING_KEYS.some((key) => previous[key] !== next[key])
  )
}

/** How near an edge, on screen, a click has to be to mean the edge rather than the piece. */
const SELECT_EDGE_PX = 8
const SELECTION_LINE = { color: '#0ea5e9', width: 3 }
const SELECTED_SEAM_LINE = { color: LINKED_POINT_COLOR, width: 5 }

/** Marker radius as a share of its distance to the camera, so it keeps its size on screen. */
const LINKED_MARKER_SIZE = 0.009

/** What helps while working on it and gets in the way of a picture. */
const WITHOUT_MARKS = { showSeams: false, showEdgeLabels: false, showPieceOutlines: false, showFoldStressOverlay: false, showFoldClashOverlay: false } as const

/** From the piece to the camera while it is presented: where whoever makes it sits. */
const PRESENTED_FROM = new Vector3(0.35, 1.1, 0.8).normalize()

/** How far it closes, counted over the flaps on the strip and the strip itself. */
const reachOf = ({ plan: { flapSteps, stepCount }, model }: { plan: RollPlan; model: RolledModel }) => (flapSteps + model.reach() * stepCount) / (flapSteps + stepCount)

export class ThreeBridge {
  private runtimeManager: EngineRuntime
  private avatarManager = new ThreeAvatarManager()
  private foldManager = new ThreeFoldManager()
  private modelRoot = new Group()
  private staticSideGroup = new Group()
  private foldingPivot = new Group()
  private foldingSideGroup = new Group()
  private foldGuideGroup = new Group()
  private assembledGroup = new Group()
  private coupledGroup: Group | null = null
  private coupledRequest: AbortController | null = null
  private coupledHost: SolveHost<NedoTrialQuery, NedoBrowserState, number> | null = null
  private avatarGroup = new Group()
  private finalProductGroup = new Group()
  private finalProductSolveResult: FinalProductSolveResult | null = null
  private preservedMaterials: Set<Material>
  private materialManager = new ThreeMaterialManager()
  private outlinePolygons: OutlinePolygon[] = []
  private assemblyDocumentRevision = 0
  private assemblyPresentationRevision = 0

  private layers: Layer[] = []
  private lineTypes: LineType[] = []
  private shapes: Shape[] = []
  private foldLines: FoldLine[] = []
  private stitchHoles: StitchHole[] = []
  private patternPieces: PatternPiece[] = []
  private piecePlacements3d: PiecePlacement3D[] = []
  private seamConnections: SeamConnection[] = []
  private faceJoins: ResolvedFaceJoin[] = []
  private faceJoinGaps: FaceJoinGap[] = []
  private hardware: PlacedHardware[] = []
  private opened: OpenedLeather | null = null
  private filled: FilledPockets | null = null
  private step: StepView | null = null
  private presented: Presented | null = null
  private isTurnedOver = false
  private readonly laidLeather: LaidLeather = new Map()
  private readonly openLeather: LaidLeather = new Map()
  private rolled: { plan: RollPlan; temper: number; isShut: boolean; flapsAt: number; model: RolledModel } | null = null
  /** How far open every seam is with exact folds, and what that was read from. */
  private exactGaps: SeamGap[] | null = null
  private measuredFrom: readonly unknown[] = []
  /** Placements as drawn, with what is joined to a face where that has gone. */
  private drawnPlacements: PiecePlacement3D[] = []
  private stitchPairs: StitchPair[] = []
  private avatars: AvatarSpec[] = []
  private threePreviewSettings: ThreePreviewSettings = {
    mode: 'fold',
    explodedFactor: 0,
    finalFoldProgress: 1,
    finalFoldCamera: 'orbit',
    thicknessMm: 1.8,
    showSeams: true,
    showEdgeLabels: false,
    showPieceOutlines: false,
    showStressOverlay: true,
    showFoldStressOverlay: false,
    showFoldClashOverlay: false,
    usePhysicsRelaxation: true,
  }
  private pieceMeshes: PieceMeshData[] = []
  /**
   * Fold drapes: cached, warm-started, and solved in a worker.
   *
   * A rebuild asks this for each folded piece instead of settling cloth on the
   * thread that has to draw the next frame. What comes back is the finished
   * solve when there is one and the previous drape when there is not, and the
   * solve that is running lands here — which is what `onSettled` redraws for.
   */
  private readonly foldDrape = createFoldDrapeStore({
    solver: createFoldDrapeWorkerSolver(),
    onSettled: () => this.redrawSettledDrape(),
    onGaveUp: () => this.reportGaps(),
  })
  private disposed = false
  private filming = false
  private readonly pieceRaycaster = new Raycaster()
  /** The pieces of the assembled model as last built, by piece id. */
  private assembledPieces = new Map<string, AssembledPieceModel>()
  private readonly linkedMarker = createLinkedMarker()
  private selection: { shapeIds: readonly string[]; seamId: string | null } = { shapeIds: [], seamId: null }
  private fitAfterRebuild = true
  private transform: ModelTransform = {
    scale: 1,
    centerX: 0,
    centerY: 0,
  }
  private presentationState: ThreeBridgePresentationState | null = null

  private get scene() {
    return this.runtimeManager.scene
  }

  private get texturedShapeIdSet() {
    return this.materialManager.texturedShapeIdSet
  }

  private set texturedShapeIdSet(value: Set<string>) {
    this.materialManager.texturedShapeIdSet = value
  }

  private get threadColor() {
    return this.materialManager.threadColor
  }

  private set threadColor(value: string) {
    this.materialManager.threadColor = value
  }

  private threadMm: number | undefined

  constructor(canvas: HTMLCanvasElement) {
    this.runtimeManager = new EngineRuntime(canvas)
    this.preservedMaterials = this.materialManager.preservedMaterials
    this.materialManager.onLeatherReady = () => this.rebuildInPlace()

    this.foldingPivot.add(this.foldingSideGroup)
    this.modelRoot.add(this.staticSideGroup)
    this.modelRoot.add(this.foldingPivot)
    this.modelRoot.add(this.foldGuideGroup)
    this.modelRoot.add(this.assembledGroup)
    this.modelRoot.add(this.avatarGroup)
    this.modelRoot.add(this.finalProductGroup)
    this.modelRoot.add(this.linkedMarker)
    this.modelRoot.position.set(0, -0.08, 0.1)
    // Not tilted. Every mode but `final` used to lean the whole model 40
    // degrees (-0.7 rad) so a flat pattern was not seen edge-on by a camera
    // that sat in a fixed spot. The camera frames itself now, and the lean cost
    // two things: the leather stopped lying in the plane of the floor grid it
    // is drawn on — which is the one thing a flat pattern is — and it left the
    // default three-quarter offset about a degree off the plate's own plane, so
    // a correctly placed layout framed itself as a hairline.
    this.scene.add(this.modelRoot)

    // Rebuilding the model places the ground and invalidates the viewport.
    // Camera damping and asynchronous materials request their own paints.
    this.rebuildModel()
  }

  private fitControlsToModel() {
    // What is presented is framed once it is all there, see `framePresented`.
    if (!this.fitAfterRebuild || this.presented) {
      return
    }
    this.runtimeManager.fitControlsToModel(this.modelRoot, this.step ? 'step' : cameraForMode(this.threePreviewSettings))
  }

  private async rebuildAvatarModel() {
    await this.avatarManager.rebuildAvatarModel({
      avatarGroup: this.avatarGroup,
      avatars: this.avatars,
      previewSettings: this.threePreviewSettings,
      transformScale: this.transform.scale,
      preservedMaterials: this.preservedMaterials,
      fitControlsToModel: () => this.fitControlsToModel(),
    })
    if (!this.disposed) this.placeGround()
  }

  /**
   * A deferred drape landed: draw the assembly again so the leather catches up
   * with the slider.
   *
   * Deliberately without a camera refit. A fold settling a moment after the
   * angle that asked for it is the normal case, and the model jumping to frame
   * itself mid-drag is not.
   */
  private redrawSettledDrape() {
    if (this.disposed || this.coupledGroup) {
      return
    }
    if (this.threePreviewSettings.mode !== 'assembled' && this.threePreviewSettings.mode !== 'avatar') {
      return
    }
    this.measuredFrom = []
    this.rebuildInPlace()
  }

  /** Draw the same model again without framing it: only its looks changed. */
  private rebuildInPlace() {
    const previous = this.fitAfterRebuild
    this.fitAfterRebuild = false
    try {
      this.rebuildModel()
    } finally {
      this.fitAfterRebuild = previous
    }
  }

  private clearAllGroups() {
    clearGroup(this.staticSideGroup, this.preservedMaterials)
    clearGroup(this.foldingSideGroup, this.preservedMaterials)
    clearGroup(this.foldGuideGroup, this.preservedMaterials)
    clearGroup(this.assembledGroup, this.preservedMaterials)
    clearGroup(this.avatarGroup, this.preservedMaterials)
    clearGroup(this.finalProductGroup, this.preservedMaterials)
    this.finalProductSolveResult = null
    this.assembledPieces.clear()
    this.linkedMarker.visible = false
  }

  /** Told the tick the ground grid is ruled with, whenever zooming changes it. */
  set onGridLadderChange(listener: ((ladder: TickLadder) => void) | null) {
    this.runtimeManager.onGridLadderChange = listener
    listener?.(this.runtimeManager.gridLadder)
  }

  /** Told how far open each seam is whenever the assembly is drawn, or null outside it and while the folds still settle. */
  onSeamGapsChange: ((gaps: SeamGap[] | null, isSettling: boolean) => void) | null = null

  /** Told how far the finished piece closes with what is in it, whenever it is built: 1 for all the way, null where only folds say. */
  onReachChange: ((reach: number | null) => void) | null = null

  private rebuildModel() {
    this.buildModeModel()
    this.placeGround()
    this.markSelection()
    this.reportGaps()
    // Last, because the model may be moved to where it stops right away.
    this.onReachChange?.(this.rolled ? reachOf(this.rolled) : null)
  }

  private reportGaps() {
    // What is not sewn yet is not wrong.
    if (this.step || !this.onSeamGapsChange) return
    const isSettling = this.assembledPieces.size > 0 && this.seamConnections.length + this.faceJoins.length > 0 && this.foldDrape.isSettling()
    this.onSeamGapsChange(isSettling ? null : this.rolled ? this.exactGaps : this.measureSeamGaps(), isSettling)
  }

  /** Outline what is selected in the document on the leather it belongs to. */
  setSelection(shapeIds: readonly string[], seamId: string | null) {
    this.selection = { shapeIds, seamId }
    this.markSelection()
  }

  private markSelection() {
    const { shapes, seam } = selectionPaths({
      shapes: this.shapes,
      outlines: this.outlinePolygons,
      patternPieces: this.patternPieces,
      pieceMeshes: this.pieceMeshes,
      seamConnections: this.seamConnections,
      faceJoins: this.faceJoins,
      // A step marks what it is about itself.
      selectedShapeIds: this.step || this.presented ? [] : this.selection.shapeIds,
      selectedSeamId: this.step || this.presented ? null : this.selection.seamId,
    })
    this.modelRoot.updateMatrixWorld(true)
    this.runtimeManager.setMarkedLines('selected-shapes', pathSegments(shapes, this.placeOnLeather), SELECTION_LINE)
    this.runtimeManager.setMarkedLines('selected-seam', pathSegments(seam, this.placeOnLeather), SELECTED_SEAM_LINE)
  }

  /**
   * Where a flat document point is on the leather as drawn, in world space, or
   * null in a mode that draws none there. `side` 1 is the front face, -1 the back.
   */
  private readonly placeOnLeather = (
    point: Point,
    on: { pieceId?: string; layerId?: string } = {},
    side: -1 | 0 | 1 = 0,
  ): { at: Vector3; part: string } | null => {
    if (this.finalProductSolveResult) {
      const panel = finalPanelAt(this.finalProductSolveResult.panels, point, on.layerId)
      const height = (side * this.threePreviewSettings.thicknessMm * this.transform.scale) / 2
      return panel && {
        at: this.finalProductGroup.localToWorld(finalPanelPoint(panel, point, this.transform, height)),
        part: panel.id,
      }
    }
    const model = this.assembledGroup.visible
      ? (on.pieceId ? this.assembledPieces.get(on.pieceId) : null) ?? pieceModelAt(this.assembledPieces.values(), point)
      : null
    if (!model) return null
    const at = pieceFramePointWorld(point, model.frames, model.pieceMesh, model.group, this.transform, model.drape, side * model.halfThickness)
    return {
      at: this.rolled ? this.assembledGroup.localToWorld(this.rolled.model.carry(this.assembledGroup.worldToLocal(at))) : at,
      part: model.pieceMesh.pieceId,
    }
  }

  /** Read off the leather as drawn, folds and bends included, exploded view left out. */
  measureSeamGaps(): SeamGap[] | null {
    if (this.assembledPieces.size === 0) {
      return null
    }
    this.modelRoot.updateMatrixWorld(true)
    const { scale } = this.transform
    const seams = measureSeamGaps({
      pieceMeshes: this.pieceMeshes,
      seamConnections: this.seamConnections,
      thicknessMm: this.threePreviewSettings.thicknessMm,
      place: (pieceId, point) => {
        const model = this.assembledPieces.get(pieceId)
        return model
          ? pieceFramePointWorld(point, model.frames, model.pieceMesh, model.group, this.transform, model.drape)
              .sub(model.exploded)
              .divideScalar(scale)
          : null
      },
    })
    return [...seams, ...this.faceJoinGaps.map(({ joinId, name, gapMm, closed, postRotationDeg, meets, landsAt }) =>
      ({ seamId: joinId, name, gapMm, swappedGapMm: gapMm, closed, onFace: true, ...(postRotationDeg === undefined ? {} : { postRotationDeg }), ...(meets ? { meets } : {}), ...(landsAt ? { landsAt } : {}) }))]
  }

  private placeGround() {
    const { scale, centerX, centerY } = this.transform
    this.runtimeManager.placeGround(this.modelRoot, {
      zeroX: this.modelRoot.position.x - centerX * scale,
      zeroZ: this.modelRoot.position.z - centerY * scale,
      worldPerMm: scale,
    })
  }

  private buildModeModel() {
    // The groups behind these are about to be disposed. The mark goes with them
    // and comes back with the next pointer move.
    this.assembledPieces.clear()
    this.rolled = null
    this.linkedMarker.visible = false

    const { pieceMeshes, transform, documentBounds } = buildModelLayout({
      patternPieces: this.patternPieces,
      outlinePolygons: this.outlinePolygons,
      shapes: this.shapes,
      foldLines: this.foldLines,
    })

    this.pieceMeshes = pieceMeshes
    this.transform = transform
    this.placeLeather()

    if (this.threePreviewSettings.mode === 'final') {
      this.finalProductSolveResult = rebuildFinalProductModel({
        layers: this.layers,
        lineTypes: this.lineTypes,
        shapes: this.shapes,
        foldLines: this.foldLines,
        stitchHoles: this.stitchHoles,
        outlinePolygons: this.outlinePolygons,
        patternPieces: this.patternPieces,
        piecePlacements3d: this.piecePlacements3d,
        seamConnections: this.seamConnections,
        stitchPairs: this.stitchPairs,
        previewSettings: this.threePreviewSettings,
        pieceMeshes: this.pieceMeshes,
        transform: this.transform,
        documentBounds,
        threadColor: this.threadColor,
      threadMm: this.threadMm,
        texturedShapeIdSet: this.texturedShapeIdSet,
        hasActiveTexture: this.materialManager.currentAlbedo !== null,
        materials: {
          shared: this.materialManager.shared,
          leftMaterial: this.materialManager.leftMaterial,
          rightMaterial: this.materialManager.rightMaterial,
          leftTextureMaterial: this.materialManager.leftTextureMaterial,
          rightTextureMaterial: this.materialManager.rightTextureMaterial,
          assembledFrontMaterial: this.materialManager.assembledFrontMaterial,
          assembledBackMaterial: this.materialManager.assembledBackMaterial,
          assembledSideMaterial: this.materialManager.assembledSideMaterial,
          leather: this.materialManager.leather,
          stamps: this.materialManager.stamps,
        },
        preservedMaterials: this.preservedMaterials,
        fitControlsToModel: () => this.fitControlsToModel(),
        finalProductGroup: this.finalProductGroup,
        staticSideGroup: this.staticSideGroup,
        foldingSideGroup: this.foldingSideGroup,
        foldGuideGroup: this.foldGuideGroup,
        assembledGroup: this.assembledGroup,
        avatarGroup: this.avatarGroup,
      })
      return
    }

    this.finalProductSolveResult = null

    if (this.threePreviewSettings.mode === 'assembled' || this.threePreviewSettings.mode === 'avatar') {
      const roll = this.opened?.roll
      const drawn = [this.layers, this.patternPieces, this.foldLines, this.piecePlacements3d, this.seamConnections, this.faceJoins, this.threePreviewSettings.thicknessMm]
      if (roll && !drawn.every((value, index) => value === this.measuredFrom[index])) {
        // Whether everything meets is read off the exact folds, never off leather that gives.
        this.buildAssembled(documentBounds, null, () => {})
        this.exactGaps = this.measureSeamGaps()
        this.measuredFrom = drawn
      }
      this.buildAssembled(documentBounds, this.opened, roll ? () => {} : () => this.fitControlsToModel())
      if (roll) {
        this.roll(roll)
        this.fitControlsToModel()
      }
      return
    }

    rebuildFoldModel({
      layers: this.layers,
      lineTypes: this.lineTypes,
      shapes: this.shapes,
      foldLines: this.foldLines,
      stitchHoles: this.stitchHoles,
      outlinePolygons: this.outlinePolygons,
      patternPieces: this.patternPieces,
      piecePlacements3d: this.piecePlacements3d,
      seamConnections: this.seamConnections,
      previewSettings: this.threePreviewSettings,
      pieceMeshes: this.pieceMeshes,
      transform: this.transform,
      documentBounds,
      threadColor: this.threadColor,
      threadMm: this.threadMm,
      texturedShapeIdSet: this.texturedShapeIdSet,
      hasActiveTexture: this.materialManager.currentAlbedo !== null,
      materials: {
        shared: this.materialManager.shared,
        leftMaterial: this.materialManager.leftMaterial,
        rightMaterial: this.materialManager.rightMaterial,
        leftTextureMaterial: this.materialManager.leftTextureMaterial,
        rightTextureMaterial: this.materialManager.rightTextureMaterial,
        assembledFrontMaterial: this.materialManager.assembledFrontMaterial,
        assembledBackMaterial: this.materialManager.assembledBackMaterial,
        assembledSideMaterial: this.materialManager.assembledSideMaterial,
          leather: this.materialManager.leather,
          stamps: this.materialManager.stamps,
      },
      preservedMaterials: this.preservedMaterials,
      fitControlsToModel: () => this.fitControlsToModel(),
      staticSideGroup: this.staticSideGroup,
      foldingSideGroup: this.foldingSideGroup,
      foldGuideGroup: this.foldGuideGroup,
      assembledGroup: this.assembledGroup,
      avatarGroup: this.avatarGroup,
      finalProductGroup: this.finalProductGroup,
      foldingPivot: this.foldingPivot,
      modelRoot: this.modelRoot,
      foldManager: this.foldManager,
    })
  }

  private buildAssembled(documentBounds: ReturnType<typeof buildModelLayout>['documentBounds'], opened: OpenedLeather | null, fit: () => void) {
    this.assembledPieces.clear()
    const assembled = rebuildAssembledModel({
      layers: this.layers,
      lineTypes: this.lineTypes,
      shapes: this.shapes,
      foldLines: opened?.foldLines ?? this.foldLines,
      stitchHoles: this.stitchHoles,
      outlinePolygons: this.outlinePolygons,
      patternPieces: this.patternPieces,
      piecePlacements3d: opened?.placements ?? this.piecePlacements3d,
      seamConnections: this.seamConnections,
      stitchPairs: this.stitchPairs,
      previewSettings: this.presented ? { ...this.threePreviewSettings, ...WITHOUT_MARKS, explodedFactor: 0 } : this.threePreviewSettings,
      pieceMeshes: this.pieceMeshes,
      transform: this.transform,
      documentBounds,
      threadColor: this.threadColor,
      threadMm: this.threadMm,
      texturedShapeIdSet: this.texturedShapeIdSet,
      hasActiveTexture: this.materialManager.currentAlbedo !== null,
      materials: {
        shared: this.materialManager.shared,
        leftMaterial: this.materialManager.leftMaterial,
        rightMaterial: this.materialManager.rightMaterial,
        leftTextureMaterial: this.materialManager.leftTextureMaterial,
        rightTextureMaterial: this.materialManager.rightTextureMaterial,
        assembledFrontMaterial: this.materialManager.assembledFrontMaterial,
        assembledBackMaterial: this.materialManager.assembledBackMaterial,
        assembledSideMaterial: this.materialManager.assembledSideMaterial,
        leather: this.materialManager.leather,
        stamps: this.materialManager.stamps,
      },
      preservedMaterials: this.preservedMaterials,
      fitControlsToModel: fit,
      assembledGroup: this.assembledGroup,
      finalProductGroup: this.finalProductGroup,
      staticSideGroup: this.staticSideGroup,
      foldingSideGroup: this.foldingSideGroup,
      foldGuideGroup: this.foldGuideGroup,
      avatarGroup: this.avatarGroup,
      rebuildAvatarModel: () => this.rebuildAvatarModel(),
      foldDrape: opened ? NO_DRAPE : this.foldDrape,
      faceJoins: this.faceJoins,
      releasedJoinIds: opened?.releasedJoinIds,
      // Cards and money in the way of a piece would hide it.
      filled: this.step || this.presented?.looks ? null : this.filled,
      step: this.step,
      looks: this.presented?.looks,
      latchedJoinIds: opened?.roll && opened.roll.closed >= 1 && !this.isOverfull() ? opened.releasedJoinIds : [],
      hardware: this.hardware,
      laidLeather: opened?.roll ? this.openLeather : this.step ? new Map() : this.laidLeather,
    })
    this.assembledPieces = assembled.pieces
    this.faceJoinGaps = assembled.faceJoinGaps
    this.drawnPlacements = assembled.placements
    this.turnUp()
  }

  /** Puts the face that is worked on on top. */
  private turnUp() {
    if (this.isTurnedOver) this.modelRoot.quaternion.identity()
    this.isTurnedOver = false
    const up = this.step?.up
    const mesh = up && this.pieceMeshes.find(({ pieceId }) => pieceId === up.pieceId)
    const model = up && this.assembledPieces.get(up.pieceId)
    if (!mesh || !model) return
    this.modelRoot.updateMatrixWorld(true)
    const at = (height: number) => pieceFramePointWorld(mesh.outer[0], model.frames, model.pieceMesh, model.group, this.transform, model.drape, height)
    if ((at(1).y - at(0).y) * (up.side === 'front' ? 1 : -1) >= 0) return
    this.modelRoot.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI)
    this.isTurnedOver = true
    this.fitControlsToModel()
  }

  /** With too much in it the two halves of a snap no longer meet. */
  private isOverfull() {
    return this.filled?.closing.verdict === 'open'
  }

  /** Bends what has just been built lying open. */
  private roll({ plan, closed, temper, flapsAt }: NonNullable<OpenedLeather['roll']>) {
    const mesh = this.pieceMeshes.find(({ pieceId }) => pieceId === plan.pieceId)
    if (!mesh) return
    this.modelRoot.updateMatrixWorld(true)
    const toGroup = this.assembledGroup.matrixWorld.clone().invert()
    const rolled = rollModel({
      group: this.assembledGroup, plan, temper, models: this.assembledPieces, faceJoins: this.faceJoins, transform: this.transform,
      pointOn: (model, point, height) =>
        pieceFramePointWorld(point, model.frames, model.pieceMesh, model.group, this.transform, model.drape, height).applyMatrix4(toGroup),
      matrix: poseFromPlacement(mesh, this.drawnPlacements.find(({ pieceId }) => pieceId === plan.pieceId) ?? unplaced(plan.pieceId)).matrix,
      thicknessMm: this.threePreviewSettings.thicknessMm, isOverfull: this.isOverfull(),
    })
    rolled.pose(closed)
    this.rolled = { plan, temper, flapsAt, isShut: closed >= 1, model: rolled }
  }

  /** Tells the leather laid on the pattern, and the letters pressed into it, which pieces this mode draws. */
  private placeLeather() {
    const { mode } = this.threePreviewSettings
    const pieces = mode === 'assembled' || mode === 'avatar'
    const bodies = pieces
      ? this.pieceMeshes.map((mesh) => ({ key: mesh.pieceId, polygon: mesh.outer, shapeIds: mesh.shapeSegments.map((segment) => segment.shapeId) }))
      : this.outlinePolygons.map((outline) => ({
          key: mode === 'final' ? outlineLeatherKey(outline) : outline.layerId,
          polygon: outline.polygon,
          shapeIds: outline.shapeIds,
        }))
    this.materialManager.leather.place(bodies)
    this.materialManager.stamps.place(bodies, this.shapes, this.lineTypes)
  }

  private textureSignature(texture: TextureSource | null) {
    if (!texture) {
      return ''
    }

    return JSON.stringify({
      sourceUrl: texture.sourceUrl ?? '',
      license: texture.license ?? '',
      albedoUrl: texture.albedoUrl ?? '',
      normalUrl: texture.normalUrl ?? '',
      roughnessUrl: texture.roughnessUrl ?? '',
    })
  }

  captureCoupledSurface() {
    return captureCoupledLeatherSurface({
      layers: this.layers,
      patternPieces: this.patternPieces,
      pieceMeshes: this.pieceMeshes,
      piecePlacements3d: this.faceJoins.length > 0 ? this.drawnPlacements : this.piecePlacements3d,
      seamConnections: this.seamConnections,
      foldLines: this.foldLines,
      previewSettings: this.threePreviewSettings,
      transform: this.transform,
      documentRevision: `${this.assemblyDocumentRevision}:${this.assemblyPresentationRevision}`,
    })
  }

  async runCoupledTrial(steps: number, execution: NedoTrialQuery['execution'] = 'webgpu', onProgress?: (step: number) => void) {
    this.closeCoupledTrial()
    if (this.disposed || this.threePreviewSettings.mode !== 'assembled') {
      throw new Error('Open Assembled mode to run the coupled trial.')
    }
    const surface = this.captureCoupledSurface()
    const job = createNedoReferenceJob(surface, { steps, gravityMPerS2: 0, dampingPerS: 8 })
    const controller = new AbortController()
    this.coupledRequest = controller
    try {
      if (!this.coupledHost) {
        const plugin = createWorkerSteadySolverPlugin<null, NedoTrialQuery, NedoBrowserState, number>({
          id: 'leathercad-coupled-trial',
          cancelMode: 'terminate',
          createWorker: () => new Worker(new URL('./coupled-leather.worker.ts', import.meta.url), { type: 'module' }),
        })
        // The first trial owns startup until the worker is ready. Closing
        // during that handshake must also let the next trial start afresh.
        const host = await createSolveHost(plugin, {
          input: null, context: { signal: controller.signal },
          cacheKey: query => JSON.stringify(query), maxCacheEntries: 1,
        })
        if (controller.signal.aborted) {
          host.dispose()
          controller.signal.throwIfAborted()
        }
        this.coupledHost = host
      }
      const result = await this.coupledHost.solve({ job, execution }, { signal: controller.signal, onProgress })
      controller.signal.throwIfAborted()
      this.coupledGroup = renderCoupledLeatherTrial(
        surface, result.positionsM, this.transform.scale, this.materialManager.assembledFrontMaterial,
        this.materialManager.assembledBackMaterial, this.materialManager.assembledSideMaterial,
      )
      this.assembledGroup.visible = false
      this.modelRoot.add(this.coupledGroup)
      this.runtimeManager.invalidate()
      return { engine: result.backend === 'nedo-cpu' ? 'CPU' : 'WebGPU', frame: result.frame, seamGapM: result.maxActiveSeamGapM, residualN: result.freeVertexGradientRmsN }
    } finally {
      if (this.coupledRequest === controller) {
        this.coupledRequest = null
      }
    }
  }

  closeCoupledTrial() {
    if (this.coupledRequest) {
      this.coupledRequest.abort()
    }
    this.coupledRequest = null
    if (!this.coupledGroup) return
    clearGroup(this.coupledGroup, this.preservedMaterials)
    this.coupledGroup.removeFromParent()
    this.coupledGroup = null
    this.assembledGroup.visible = true
    this.runtimeManager.invalidate()
  }

  /** Put things into the pockets, or take them out, without framing the model again. */
  setFilled(filled: FilledPockets | null) {
    if (this.disposed || this.filled === filled) return
    this.closeCoupledTrial()
    this.filled = filled
    this.rebuildInPlace()
  }

  /** Swing the leather open or shut without framing it again. Null leaves it as the document has it. */
  setOpened(opened: OpenedLeather | null) {
    if (this.disposed || this.opened === opened) return
    this.closeCoupledTrial()
    this.assemblyPresentationRevision += 1
    this.opened = opened
    const { rolled } = this
    if (rolled && opened?.roll && opened.roll.plan === rolled.plan && opened.roll.temper === rolled.temper && opened.roll.flapsAt === rolled.flapsAt && opened.roll.closed >= 1 === rolled.isShut) {
      rolled.model.pose(opened.roll.closed)
      this.linkedMarker.visible = false
      this.markSelection()
      return
    }
    this.rebuildInPlace()
  }

  /**
   * Readies the model for a film of it opening: no labels, marks or grid, and the camera
   * placed for every frame beforehand. `end` puts everything back but how far it is open.
   */
  startFilm({ frames, openedAt, width, height, settings: { look, view, fps, moves } }: {
    frames: readonly FilmFrame[]
    openedAt: (closed: number) => OpenedLeather | null
    width: number
    height: number
    settings: FilmSettings
  }) {
    if (this.disposed || this.filming) return null
    const [settings, selection] = [this.threePreviewSettings, this.selection]
    this.filming = true
    this.threePreviewSettings = { ...settings, ...WITHOUT_MARKS }
    this.linkedMarker.visible = false
    this.materialManager.shared.showOutlines(false)
    this.setSelection([], null)
    // What it lies on when shut stays on the table, so it opens towards whoever is looking.
    const stood = this.modelRoot.matrix.compose(this.modelRoot.position, this.modelRoot.quaternion, this.modelRoot.scale).clone()
    const stand = (matrix: Matrix4) => matrix.decompose(this.modelRoot.position, this.modelRoot.quaternion, this.modelRoot.scale)
    const place = (pieceId: string, point: Point) => this.placeOnLeather(point, { pieceId })?.at ?? null
    let table: { panel: Panel; frame: Matrix4 } | null = null
    let shown: number | null = null
    const show = (closed: number) => {
      if (shown === closed) return
      stand(stood)
      this.setOpened(openedAt(closed))
      shown = closed
      this.modelRoot.updateMatrixWorld(true)
      const now = table && panelFrame(table.panel, place)
      if (table && now) stand(table.frame.clone().multiply(now.invert()).multiply(stood))
    }
    show(1)
    const panel = panelOnTable([...this.assembledPieces].flatMap(([pieceId, { frames: parts }]) => parts.map(({ region: { polygon } }) => ({ pieceId, polygon }))), place)
    const frame = panel && panelFrame(panel, place)
    if (panel && frame) table = { panel, frame }
    const known = new Map<number, Vector3[]>()
    const cornersAt = (closed: number) => {
      const near = Math.round(closed * 16) / 16
      if (!known.has(near)) {
        show(near)
        known.set(near, this.runtimeManager.modelCorners(this.modelRoot))
      }
      return known.get(near)!
    }
    for (const { closed } of frames) cornersAt(closed)
    const film = this.runtimeManager.startFilm({
      width, height, mode: look, color: FILM_LOOKS[look].color, floorY: Math.min(...[...known.values()].flat().map(({ y }) => y)),
    })
    const { from } = FILM_VIEWS[view]
    const views = film && filmViews(frames, cornersAt, from ? new Vector3(...from).normalize() : film.toCamera, film.fovDeg, film.aspect, { fps, moves })
    const end = () => {
      if (!this.filming) return
      stand(stood)
      film?.end()
      this.materialManager.shared.showOutlines(true)
      this.filming = false
      this.threePreviewSettings = settings
      if (!this.disposed) this.setSelection(selection.shapeIds, selection.seamId)
    }
    if (!film || !views) {
      end()
      return null
    }
    return {
      canvas: film.canvas,
      draw: (index: number) => {
        show(frames[index].closed)
        film.shoot(views[index].position, views[index].center)
      },
      end,
    }
  }

  /** Shown to somebody: on a plain ground, without marks, and with the pieces coloured. Null goes back to work. */
  setPresented(presented: Presented | null) {
    if (this.disposed || this.presented === presented) return
    this.closeCoupledTrial()
    const isNew = (this.presented === null) !== (presented === null)
    this.presented = presented
    if (isNew) this.runtimeManager.setPlain(presented !== null)
    this.rebuildInPlace()
    if (!isNew) return
    if (presented) this.framePresented()
    else this.fitControlsToModel()
  }

  /** How far the piece that is put on hangs over its place: 1 as the step has it, 0 once it lies there. */
  setLift(liftMm: number) {
    const { step } = this
    if (this.disposed || !step?.raised || step.raised.liftMm === liftMm) return
    this.step = { ...step, raised: { ...step.raised, liftMm } }
    this.rebuildInPlace()
  }

  /** All that it takes up while it opens and shuts, so that nothing of it leaves the picture. */
  private framePresented() {
    const { presented, opened, runtimeManager } = this
    if (!presented) return
    const corners = this.step ? runtimeManager.modelCorners(this.modelRoot) : [0, 0.5, 1].flatMap((closed) => {
      this.setOpened(presented.openedAt(closed))
      return runtimeManager.modelCorners(this.modelRoot)
    })
    if (!this.step) this.setOpened(opened)
    if (corners.length > 0) runtimeManager.lookAtModel(PRESENTED_FROM, (fovDeg, aspect) => viewOf(corners, PRESENTED_FROM, fovDeg, aspect))
  }

  /** `step` shows it part of the way through being made. */
  updateDocument(document: ThreeBridgeDocument, opened: OpenedLeather | null = null, step: StepView | null = null) {
    this.opened = opened
    const isFramed = step !== null && this.step?.key === step.key
    this.step = step
    this.fitAfterRebuild = !isFramed
    this.hardware = document.hardware ?? []
    this.setDocument(
      document.layers,
      document.shapes,
      document.foldLines,
      document.lineTypes,
      document.stitchHoles,
      document.outlinePolygons,
      document.patternPieces,
      document.piecePlacements3d,
      document.seamConnections,
      this.threePreviewSettings,
      document.avatars,
      document.stitchPairs ?? [],
      document.faceJoins ?? [],
    )
    this.fitAfterRebuild = true
    if (!isFramed) this.framePresented()
  }

  async updatePresentation(presentation: ThreeBridgePresentationState) {
    const next: ThreeBridgePresentationState = {
      ...presentation,
      previewSettings: { ...presentation.previewSettings },
      textureShapeIds: [...presentation.textureShapeIds],
      material: {
        ...presentation.material,
      },
    }
    const previous = this.presentationState
    this.presentationState = next

    if (!previous || previous.displayUnit !== next.displayUnit) {
      this.runtimeManager.setGridUnit(next.displayUnit)
    }

    const previewChanged =
      !previous || JSON.stringify(previous.previewSettings) !== JSON.stringify(next.previewSettings)
    const threadChanged = !previous || previous.threadColor !== next.threadColor || previous.threadMm !== next.threadMm
    const themeChanged = !previous || previous.themeMode !== next.themeMode
    const textureChanged =
      !previous || this.textureSignature(previous.textureSource) !== this.textureSignature(next.textureSource)
    const textureAssignmentsChanged =
      !previous || JSON.stringify(previous.textureShapeIds) !== JSON.stringify(next.textureShapeIds)
    const presetChanged = !previous || previous.material.presetId !== next.material.presetId
    const leatherColorChanged = !previous || previous.material.leatherColor !== next.material.leatherColor
    const shadowChanged = !previous || previous.material.shadowsEnabled !== next.material.shadowsEnabled

    if (themeChanged) {
      this.setTheme(next.themeMode)
    }

    if (previewChanged) {
      this.assemblyPresentationRevision += 1
      this.closeCoupledTrial()
      this.fitAfterRebuild = !previous || !isOnlyScrubChange(previous.previewSettings, next.previewSettings)
      try {
        this.threePreviewSettings = { ...next.previewSettings }
        this.rebuildModel()
      } finally {
        this.fitAfterRebuild = true
      }
    }

    if (threadChanged) {
      this.threadMm = next.threadMm
      this.setThreadColor(next.threadColor)
    }

    if (presetChanged && next.material.presetId) {
      this.applyLeatherPreset(next.material.presetId)
    }

    if (leatherColorChanged && next.material.leatherColor) {
      this.setLeatherColor(next.material.leatherColor)
    }

    if (shadowChanged) {
      this.enableShadows(next.material.shadowsEnabled)
    }

    if (this.materialManager.leather.setCovers(next.leatherCovers)) {
      this.rebuildInPlace()
    }

    if (textureChanged) {
      if (next.textureSource?.albedoUrl?.trim()) {
        await this.setTexture(next.textureSource)
      } else {
        this.useDefaultTexture()
      }
      this.setTextureAssignments(next.textureShapeIds)
      return
    }

    if (textureAssignmentsChanged) {
      this.setTextureAssignments(next.textureShapeIds)
    }
  }

  setDocument(
    layers: Layer[],
    shapes: Shape[],
    foldLines: FoldLine[],
    lineTypes: LineType[] = [],
    stitchHoles: StitchHole[] = [],
    outlinePolygons: OutlinePolygon[] = [],
    patternPieces: PatternPiece[] = [],
    piecePlacements3d: PiecePlacement3D[] = [],
    seamConnections: SeamConnection[] = [],
    threePreviewSettings?: ThreePreviewSettings,
    avatars: AvatarSpec[] = [],
    stitchPairs: StitchPair[] = [],
    faceJoins: ResolvedFaceJoin[] = [],
  ) {
    this.closeCoupledTrial()
    this.assemblyDocumentRevision += 1
    this.layers = [...layers]
    this.lineTypes = [...lineTypes]
    this.shapes = [...shapes]
    this.foldLines = [...foldLines]
    this.stitchHoles = [...stitchHoles]
    this.outlinePolygons = outlinePolygons
    this.patternPieces = [...patternPieces]
    this.piecePlacements3d = [...piecePlacements3d]
    this.seamConnections = [...seamConnections]
    this.stitchPairs = [...stitchPairs]
    this.faceJoins = [...faceJoins]
    this.avatars = [...avatars]
    this.threePreviewSettings = threePreviewSettings ? { ...threePreviewSettings } : this.threePreviewSettings
    this.fitAfterRebuild = true
    const shapeIdSet = new Set(this.shapes.map((shape) => shape.id))
    this.texturedShapeIdSet = new Set(Array.from(this.texturedShapeIdSet).filter((shapeId) => shapeIdSet.has(shapeId)))
    this.foldManager.syncFoldLine(this.foldLines[0] ?? null)
    this.rebuildModel()
  }

  setLayers(layers: Layer[]) {
    this.closeCoupledTrial()
    this.assemblyDocumentRevision += 1
    this.layers = [...layers]
    this.rebuildModel()
  }

  setShapes(shapes: Shape[], outlinePolygons?: OutlinePolygon[]) {
    this.closeCoupledTrial()
    this.assemblyDocumentRevision += 1
    this.shapes = [...shapes]
    if (outlinePolygons) {
      this.outlinePolygons = outlinePolygons
    }
    const shapeIdSet = new Set(this.shapes.map((shape) => shape.id))
    this.texturedShapeIdSet = new Set(Array.from(this.texturedShapeIdSet).filter((shapeId) => shapeIdSet.has(shapeId)))
    this.rebuildModel()
  }

  setStitchHoles(stitchHoles: StitchHole[]) {
    this.stitchHoles = [...stitchHoles]
    this.rebuildModel()
  }

  setFoldLines(foldLines: FoldLine[]) {
    this.closeCoupledTrial()
    this.assemblyDocumentRevision += 1
    this.foldLines = [...foldLines]
    this.foldManager.syncFoldLine(this.foldLines[0] ?? null)
    this.rebuildModel()
  }

  setFoldAngle(angleDeg: number) {
    this.foldManager.setAngle(angleDeg)
    this.foldManager.updateRotation({
      staticSideGroup: this.staticSideGroup,
      foldingSideGroup: this.foldingSideGroup,
      modelRoot: this.modelRoot,
    })
    this.placeGround()
  }

  setTheme(themeMode: 'dark' | 'light') {
    this.runtimeManager.setTheme(themeMode)
  }

  async setTexture(texture: TextureSource) {
    await this.materialManager.setTexture(texture)
    this.rebuildInPlace()
  }

  useDefaultTexture() {
    this.materialManager.useDefaultTexture()
    this.rebuildInPlace()
  }

  setTextureAssignments(shapeIds: string[]) {
    this.materialManager.setTextureAssignments(shapeIds, this.shapes)
    this.rebuildInPlace()
  }

  setThreadColor(color: string) {
    if (typeof color !== 'string' || color.trim().length === 0) {
      return
    }
    this.threadColor = color
    this.rebuildInPlace()
  }

  applyLeatherPreset(presetId: string) {
    this.materialManager.applyLeatherPreset(presetId)
    this.rebuildInPlace()
  }

  setLeatherColor(color: string) {
    this.materialManager.setLeatherColor(color)
    // Final Product shades its panels from copies of the shared material, so
    // changing that one is not enough there.
    this.rebuildInPlace()
  }

  setLeatherTextureRotationDeg(angleDeg: number) {
    this.materialManager.setTextureRotationDeg(angleDeg)
    this.runtimeManager.invalidate()
  }

  getLeatherTextureRotationDeg(): number {
    return (this.materialManager.textureRotationRad * 180) / Math.PI
  }

  getFinalProductSolveResult() {
    return this.finalProductSolveResult
  }

  captureFinalProductReviewCollage() {
    return this.runtimeManager.captureModelReviewCollage(this.modelRoot)
  }

  enableShadows(enabled: boolean) {
    this.runtimeManager.enableShadows(enabled)
  }

  /** Capture a path-traced studio still of the current scene (Seamer Studio's beauty-shot pipeline). */
  async captureStudioStill(options?: {
    width?: number
    height?: number
    samples?: number
    signal?: AbortSignal
    onProgress?: (progress: { stage: string; progress: number }) => void
  }) {
    const { renderStill } = await import('@atelier/render')
    this.runtimeManager.stage.ensureCaptureLighting()
    const canvas = this.runtimeManager.renderer.domElement
    const width = options?.width ?? Math.max(canvas.width, 640)
    const height = options?.height ?? Math.max(canvas.height, 640)
    return renderStill(
      { scene: this.scene, camera: this.runtimeManager.camera },
      {
        width,
        height,
        // 128 progressive samples plus the denoiser is a good beauty-shot
        // baseline; machines without hardware GL can take minutes regardless.
        samples: options?.samples ?? 128,
        studio: true,
        autoFrame: true,
        denoise: true,
        signal: options?.signal,
        onProgress: options?.onProgress,
      },
    )
  }

  resize(width?: number, height?: number) {
    void width
    void height
    if (this.filming) return
    // The engine viewport measures its own container.
    this.runtimeManager.resize()
    if (!this.runtimeManager.needsReframe) return
    if (this.presented) this.framePresented()
    else this.runtimeManager.fitControlsToModel(this.modelRoot, this.step ? 'step' : cameraForMode(this.threePreviewSettings))
  }

  dispose() {
    this.disposed = true
    this.closeCoupledTrial()
    this.coupledHost?.dispose()
    this.coupledHost = null
    this.foldDrape.dispose()
    this.avatarManager.invalidate()
    this.clearAllGroups()
    this.linkedMarker.geometry.dispose()
    this.linkedMarker.material.dispose()
    this.materialManager.dispose()
    this.runtimeManager.dispose()
  }
  /**
   * Resolve a pointer position over the viewport to a boundary edge on the
   * assembled model, or null when the ray misses every piece.
   *
   * This is what lets a seam be started on the flat canvas and finished on the
   * model: both views feed the same seam-tool state machine.
   */
  pickSeamEdgeAt(clientX: number, clientY: number): PickedSeamEdge | null {
    const hit = this.pickLeatherAt(clientX, clientY)
    const outline = hit && outlineAt(this.outlinePolygons, hit.point, hit.layerId)
    const piece = this.patternPieces.find((entry) => outline?.shapeIds.includes(entry.boundaryShapeId))
    const pieceMesh = hit?.pieceMesh ?? this.pieceMeshes.find((mesh) => mesh.pieceId === piece?.id)
    return hit && pieceMesh ? nearestBoundaryEdge(pieceMesh, hit.point) : null
  }

  /** The flat document point under the pointer, or null when it is over no leather. */
  documentPointAt(clientX: number, clientY: number): Point | null {
    return this.pickLeatherAt(clientX, clientY)?.point ?? null
  }

  /** What a click on the model selects in the document, or null when it is on no leather. */
  selectionAt(clientX: number, clientY: number) {
    const hit = this.pickLeatherAt(clientX, clientY)
    return hit && selectionAt(
      { outlines: this.outlinePolygons, patternPieces: this.patternPieces, seamConnections: this.seamConnections },
      hit.point,
      hit.mmPerPixel * SELECT_EDGE_PX,
      hit.layerId,
    )
  }

  /**
   * Mark where a flat document point sits on the model, or clear the mark. It
   * shows through the leather, since the point may be on the far side.
   */
  setLinkedPoint(point: Point | null) {
    this.modelRoot.updateMatrixWorld(true)
    const [front, back] = ([1, -1] as const).map((side) => point && this.placeOnLeather(point, {}, side)?.at)
    if (!front || !back) {
      if (this.linkedMarker.visible) {
        this.linkedMarker.visible = false
        this.runtimeManager.invalidate()
      }
      return
    }
    const eye = this.runtimeManager.camera.position
    // The face turned to the camera is the one being looked at.
    const world = eye.distanceToSquared(front) <= eye.distanceToSquared(back) ? front : back
    this.linkedMarker.scale.setScalar(eye.distanceTo(world) * LINKED_MARKER_SIZE)
    this.linkedMarker.position.copy(this.modelRoot.worldToLocal(world.clone()))
    this.linkedMarker.visible = true
    this.runtimeManager.invalidate()
  }

  /** Where a spot on bent leather is while that lies flat, for the frames of the pieces to read. */
  private flatPoint({ point, face, object }: Intersection) {
    const { rolledFrom } = object.userData as FlatLeather
    if (!rolledFrom || !face || !(object instanceof Mesh)) return point
    const position = (object.geometry as BufferGeometry).getAttribute('position')
    const [corners, flat] = [
      [face.a, face.b, face.c].map((index) => object.localToWorld(new Vector3().fromBufferAttribute(position, index))),
      [face.a, face.b, face.c].map((index) => new Vector3().fromArray(rolledFrom, index * 3)),
    ]
    const share = Triangle.getBarycoord(point, corners[0], corners[1], corners[2], new Vector3())
    if (!share) return point
    return this.assembledGroup.localToWorld(flat[0].multiplyScalar(share.x).addScaledVector(flat[1], share.y).addScaledVector(flat[2], share.z))
  }

  private pickLeatherAt(
    clientX: number,
    clientY: number,
  ): { point: Point; pieceMesh?: PieceMeshData; layerId?: string; mmPerPixel: number } | null {
    const camera = this.runtimeManager.camera
    const canvas = this.runtimeManager.renderer.domElement
    const rect = canvas.getBoundingClientRect()
    const group = this.finalProductSolveResult ? this.finalProductGroup : this.assembledGroup
    if (!camera || !group.visible || rect.width <= 0 || rect.height <= 0) {
      return null
    }
    const pointer = new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )

    this.modelRoot.updateMatrixWorld(true)
    this.pieceRaycaster.setFromCamera(pointer, camera)
    for (const hit of this.pieceRaycaster.intersectObject(group, true)) {
      // Only the leather itself. A line counts as hit from a whole world unit
      // away, which is most of a piece, and thread stands clear of the surface.
      if (!(hit.object instanceof Mesh) || hit.object instanceof InstancedMesh) {
        continue
      }
      const mmPerPixel =
        (hit.distance * 2) / camera.projectionMatrix.elements[5] / rect.height / this.transform.scale
      // Leather that a fold has carried off says itself where on the pattern it
      // is: no frame matrix can undo a bend. It is in the second uv channel.
      const documentUv = hit.uv1 && { x: hit.uv1.x, y: hit.uv1.y }
      if (this.finalProductSolveResult) {
        if (documentUv && FINAL_PRODUCT_LEATHER_NAME.test(hit.object.name)) {
          const { layerId } = hit.object.userData as { layerId?: string }
          return { point: documentUv, layerId, mmPerPixel }
        }
        continue
      }
      const pieceId = pieceIdForObject(hit.object)
      const model = pieceId ? this.assembledPieces.get(pieceId) : undefined
      if (!model) {
        continue
      }
      return {
        pieceMesh: model.pieceMesh,
        layerId: this.patternPieces.find((piece) => piece.id === pieceId)?.layerId,
        mmPerPixel,
        point: hit.object.name === ASSEMBLED_DRAPE_MESH_NAME && documentUv
          ? documentUv
          : worldPointToDocument(
              this.flatPoint(hit),
              // The region group the hit landed in, so a click on a folded flap
              // maps back through the fold rather than the piece's flat pose.
              pieceFrameForObject(hit.object) ?? model.group,
              this.transform,
            ),
      }
    }
    return null
  }
}

/** The piece a document point lies on: the smallest, where one is drawn inside another. */
export function pieceModelAt(models: Iterable<AssembledPieceModel>, point: Point): AssembledPieceModel | null {
  let found: AssembledPieceModel | null = null
  let foundArea = Infinity
  for (const model of models) {
    const { outer, holes } = model.pieceMesh
    if (!pointInPolygon(point, outer) || holes.some((hole) => pointInPolygon(point, hole))) {
      continue
    }
    const area = Math.abs(polygonArea(outer))
    if (area < foundArea) {
      found = model
      foundArea = area
    }
  }
  return found
}

function createLinkedMarker() {
  const marker = new Mesh(
    new SphereGeometry(1, 20, 14),
    new MeshBasicMaterial({ color: LINKED_POINT_COLOR, depthTest: false, transparent: true }),
  )
  marker.renderOrder = 1000
  marker.visible = false
  return marker
}

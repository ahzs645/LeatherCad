/**
 * @atelier/viewport-backed runtime for the 3D preview — the engine that also
 * drives Seamer Studio's drape view. The engine owns the renderer, camera rig,
 * post pipeline (GTAO + SMAA), shadow lifecycle, and disposal; this file keeps
 * LeatherCad's bench-specific pieces: the camera fit modes for flat pattern
 * work, the four-view review collage, and the themed stage.
 *
 * Replaces the hand-rolled ThreeRuntimeManager.
 */

import { Box3, Group, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Vector3, WebGLRenderer, type WebGLRendererParameters } from 'three'
import { interactiveBudget, watchVisibility } from '@atelier/core'
import { Viewport } from '@atelier/viewport'
import { LeatherStage, type StageThemeMode } from './leather-stage'
import { shouldLoadRoomMap } from './room-map'
import type { GroundGridPlacement } from './ground-grid'
import type { TickLadder } from '../ops/reference-grid'
import type { DisplayUnit } from '../ops/unit-ops'

/** How far the floor sits under the lowest point of the model, in world units. */
const FLOOR_CLEARANCE = 0.006

/**
 * How square-on the camera has to sit to a plate's plane before framing it.
 * Below this the layout is close to edge-on and renders as a hairline.
 */
export const MIN_PLATE_VIEW_ALIGNMENT = 0.45

/** Direction of the default three-quarter view, as multiples of the radius. */
export const ORBIT_OFFSET_RATIOS = new Vector3(0.95, 1.15, 1.3)

/** How far from edge-on a camera direction is to a plate: 0 is in-plane, 1 face-on. */
export function plateViewAlignment(direction: Vector3, planeNormal: Vector3) {
  return direction.clone().normalize().dot(planeNormal.clone().normalize())
}

type Bounds3 = {
  minX: number
  minY: number
  minZ: number
  maxX: number
  maxY: number
  maxZ: number
}

/** What a model that is presented stands on. */
const PLAIN_GROUND = { mode: 'light', color: '#f3f1ed' } as const

export type CameraFitMode = 'orbit' | 'pattern' | 'top' | 'front' | 'side' | 'step'

const SLOW_FRAME_MS = 250

export class EngineRuntime {
  readonly viewport: Viewport
  readonly stage: LeatherStage
  private readonly visibility: ReturnType<typeof watchVisibility>
  private readonly canvas: HTMLCanvasElement
  private readonly container: HTMLElement
  /** Whether the view is still the one the model was framed with. */
  private viewIsFramed = false
  private framedAspect = 0
  /** Told whenever the grid is ruled with a different tick. */
  onGridLadderChange: ((ladder: TickLadder) => void) | null = null
  gridLadder: TickLadder = { tickMm: 0, smallEvery: 1, largeEvery: 1 }

  constructor(canvas: HTMLCanvasElement) {
    const container = canvas.parentElement
    if (!container) {
      throw new Error('EngineRuntime requires the preview canvas to be mounted before construction')
    }
    this.canvas = canvas
    this.container = container

    this.viewport = new Viewport({
      container,
      // Bind the engine to the canvas the React panel already owns instead of
      // letting it append a second one.
      rendererFactory: (parameters: WebGLRendererParameters) =>
        new WebGLRenderer({ ...parameters, canvas, alpha: false }),
    })

    // Keep the canvas at its native resolution. On constrained hardware a
    // moving camera can skip AO and anti-alias passes until the view settles.
    const gl = this.viewport.renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const device: (Navigator & { deviceMemory?: number }) | undefined = canvas.ownerDocument.defaultView?.navigator
    const rendererName: unknown = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null
    const budget = interactiveBudget({
      renderer: typeof rendererName === 'string' ? rendererName : null,
      cores: device?.hardwareConcurrency,
      deviceMemory: device?.deviceMemory,
    })
    this.viewport.motionPostPixels = budget.previewPixels

    this.visibility = watchVisibility({
      target: canvas,
      onChange: ({ active }) => this.viewport.setActive(active),
    })
    this.viewport.setActive(this.visibility.active)

    const controls = this.viewport.camera.controls
    controls.dampingFactor = 0.07
    controls.panSpeed = 0.65
    controls.rotateSpeed = 0.8
    controls.zoomSpeed = 0.9
    controls.minDistance = 0.7
    controls.maxDistance = 5.5
    controls.target.set(0, 0.22, 0)
    this.camera.position.set(0, 1.2, 2.4)
    this.camera.lookAt(0, 0, 0)
    controls.update()

    // Ambient occlusion is what makes stitch holes, skived edges, and layered
    // panels read as depth instead of decals.
    this.viewport.post.apply({
      ao: { enabled: true, intensity: 0.85, radius: 0.4 },
      smaa: true,
    })

    this.stage = new LeatherStage(this.viewport, shouldLoadRoomMap(budget.software, device))
    controls.addEventListener('change', this.updateGrid)
    controls.addEventListener('start', this.keepView)
    this.updateGrid()
  }

  private readonly keepView = () => {
    this.viewIsFramed = false
  }

  /** Whether the pane has changed shape under a view nobody has turned since it was framed. */
  get needsReframe() {
    const aspect = this.perspectiveCamera?.aspect ?? 0
    return this.viewIsFramed && Math.abs(aspect - this.framedAspect) > 0.01
  }

  /** Rule the grid for the current camera, the way zooming the flat canvas does. */
  private readonly updateGrid = () => {
    const camera = this.perspectiveCamera
    if (!camera) {
      return
    }
    const { target } = this.controls
    const distance = Math.max(camera.position.distanceTo(target), 1e-3)
    const height = this.canvas.clientHeight || this.container.clientHeight || 1
    const ladder = this.stage.grid.updateView({
      targetX: target.x,
      targetZ: target.z,
      distance,
      pixelsPerWorld: height / (2 * Math.tan((camera.fov * Math.PI) / 360) * distance),
    })
    if (ladder.tickMm !== this.gridLadder.tickMm) {
      this.gridLadder = ladder
      this.onGridLadderChange?.(ladder)
    }
  }

  setGridUnit(unit: DisplayUnit) {
    this.stage.grid.setUnit(unit)
    this.updateGrid()
    this.invalidate()
  }

  /** Put the floor under the model, with the grid's zero on the document's. */
  placeGround(modelRoot: Group, zero: Omit<GroundGridPlacement, 'y'>) {
    modelRoot.updateMatrixWorld(true)
    const bounds = this.buildModelBounds3(modelRoot)
    this.stage.placeGround({
      ...zero,
      y: (bounds?.minY ?? modelRoot.position.y) - FLOOR_CLEARANCE,
    })
    this.updateGrid()
    this.invalidate()
  }

  get scene() {
    return this.viewport.scene
  }

  get renderer() {
    return this.viewport.renderer
  }

  get camera() {
    return this.viewport.camera.camera
  }

  get controls() {
    return this.viewport.camera.controls
  }

  invalidate() {
    this.viewport.invalidate()
  }

  private buildModelBounds3(modelRoot: Group) {
    // Only what is drawn: a hidden pointer mark is no reason to stand further
    // back from the model or to put the floor under it.
    const box = new Box3()
    const objectBox = new Box3()
    modelRoot.traverseVisible((object) => {
      const { geometry } = object as Partial<Mesh>
      if (!geometry) {
        return
      }
      if (object instanceof InstancedMesh) {
        object.computeBoundingBox()
        objectBox.copy(object.boundingBox!)
      } else {
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        objectBox.copy(geometry.boundingBox!)
      }
      if (!objectBox.isEmpty()) box.union(objectBox.applyMatrix4(object.matrixWorld))
    })
    if (box.isEmpty()) {
      return null
    }
    return {
      minX: box.min.x,
      minY: box.min.y,
      minZ: box.min.z,
      maxX: box.max.x,
      maxY: box.max.y,
      maxZ: box.max.z,
    } satisfies Bounds3
  }

  private get perspectiveCamera(): PerspectiveCamera | null {
    const camera = this.camera
    return camera instanceof PerspectiveCamera ? camera : null
  }

  fitControlsToModel(modelRoot: Group, mode: CameraFitMode = 'orbit') {
    const camera = this.perspectiveCamera
    if (!camera) {
      return
    }
    const controls = this.controls
    modelRoot.updateMatrixWorld(true)
    const bounds = this.buildModelBounds3(modelRoot)
    if (!bounds) {
      controls.target.set(0, 0.18, 0)
      controls.update()
      this.invalidate()
      return
    }

    const center = new Vector3(
      (bounds.minX + bounds.maxX) / 2,
      (bounds.minY + bounds.maxY) / 2,
      (bounds.minZ + bounds.maxZ) / 2,
    )
    const size = new Vector3(
      bounds.maxX - bounds.minX,
      bounds.maxY - bounds.minY,
      bounds.maxZ - bounds.minZ,
    )
    const radius = Math.max(size.length() * 0.5, 0.6)

    controls.target.copy(center)
    controls.minDistance = Math.max(0.3, radius * 0.4)
    controls.maxDistance = Math.max(5.5, radius * 8)
    if (mode === 'pattern' || mode === 'top') {
      const aspect = Math.max(camera.aspect, 0.1)
      const verticalSpan = Math.max(size.z, 0.8)
      const horizontalSpan = Math.max(size.x / aspect, 0.8)
      const fitSpan = Math.max(verticalSpan, horizontalSpan)
      const distance = Math.max(1.2, (fitSpan * 0.62) / Math.tan((camera.fov * Math.PI) / 360))
      camera.up.set(0, 0, -1)
      camera.position.set(center.x, center.y + distance, center.z + 0.0001)
    } else if (mode === 'step') {
      // Flat on the table, close enough to see the holes, from where whoever makes it sits.
      const reach = size.length() / 2
      controls.minDistance = Math.max(0.1, reach * 0.4)
      camera.up.set(0, 1, 0)
      camera.position.set(0.35, 1.1, 0.8).setLength((reach * 1.2) / Math.sin((camera.fov * Math.PI) / 360)).add(center)
    } else if (mode === 'front') {
      camera.up.set(0, 1, 0)
      camera.position.set(center.x, center.y + radius * 0.15, center.z + radius * 2.2)
    } else if (mode === 'side') {
      camera.up.set(0, 1, 0)
      camera.position.set(center.x + radius * 2.2, center.y + radius * 0.15, center.z)
    } else {
      camera.up.set(0, 1, 0)
      const offset = ORBIT_OFFSET_RATIOS.clone().multiplyScalar(radius)
      // A layout lying in its own plane is invisible from a camera sitting in
      // that plane. With an untilted model root the default three-quarter
      // offset clears it comfortably, so this is a guard rather than a fix —
      // it still matters for a plate a placement has stood on its edge.
      const planeNormal = new Vector3(0, 1, 0)
        .applyMatrix4(new Matrix4().extractRotation(modelRoot.matrixWorld))
        .normalize()
      const direction = offset.clone().normalize()
      const alignment = plateViewAlignment(direction, planeNormal)
      if (Math.abs(alignment) < MIN_PLATE_VIEW_ALIGNMENT) {
        const side = alignment >= 0 ? 1 : -1
        direction
          .addScaledVector(planeNormal, side * (MIN_PLATE_VIEW_ALIGNMENT - Math.abs(alignment)) * 2)
          .normalize()
        offset.copy(direction).multiplyScalar(radius * 1.95)
      }
      camera.position.set(center.x + offset.x, center.y + offset.y, center.z + offset.z)
    }
    if (mode !== 'pattern' && mode !== 'top') {
      // Those distances suit a view wider than it is tall. A narrow one, as
      // beside the flat canvas, sees that much less across and stands back.
      const narrow = Math.max(1, 1 / Math.max(camera.aspect, 0.1))
      camera.position.sub(center).multiplyScalar(narrow).add(center)
    }
    camera.lookAt(center)
    controls.update()
    this.viewIsFramed = true
    this.framedAspect = camera.aspect
    this.invalidate()
  }

  /** Looks at the model from one side, as near as `viewFor` says all of it can be seen. */
  lookAtModel(toCamera: Vector3, viewFor: (fovDeg: number, aspect: number) => { center: Vector3; distance: number }) {
    const camera = this.perspectiveCamera
    if (!camera) return
    const { center, distance } = viewFor(camera.fov, Math.max(camera.aspect, 0.1))
    const { controls } = this
    controls.target.copy(center)
    controls.minDistance = Math.max(0.1, distance * 0.3)
    controls.maxDistance = Math.max(5.5, distance * 4)
    camera.up.set(0, 1, 0)
    camera.position.copy(center).addScaledVector(toCamera, distance)
    camera.lookAt(center)
    controls.update()
    this.viewIsFramed = true
    this.framedAspect = camera.aspect
    this.invalidate()
  }

  /** A plain ground instead of the ruled one. */
  setPlain(isPlain: boolean) {
    this.stage.setPlain(isPlain ? PLAIN_GROUND : null)
  }

  /** The corners of the box round all that is drawn of the model, in the scene. */
  modelCorners(modelRoot: Group): Vector3[] {
    modelRoot.updateMatrixWorld(true)
    const bounds = this.buildModelBounds3(modelRoot)
    if (!bounds) return []
    const { minX, minY, minZ, maxX, maxY, maxZ } = bounds
    return [minX, maxX].flatMap((x) => [minY, maxY].flatMap((y) => [minZ, maxZ].map((z) => new Vector3(x, y, z))))
  }

  /**
   * Takes over the canvas to draw frames of one size on a plain ground. The view it
   * had comes back at the end. Null when the view is not in perspective.
   */
  startFilm({ width, height, mode, color, floorY }: { width: number; height: number; mode: StageThemeMode; color: string; floorY: number }) {
    const camera = this.perspectiveCamera
    if (!camera) return null
    const { controls, canvas } = this
    const [position, up, fit] = [camera.position.clone(), camera.up.clone(), canvas.style.objectFit]
    const shadows = this.renderer.shadowMap.enabled
    // Drawn at twice the size it is kept in, which smooths the edges, unless that takes this computer too long.
    const isRoomy = this.renderer.capabilities.maxTextureSize >= 2 * Math.max(width, height)
    let frames = this.viewport.fixFrames(width * (isRoomy ? 2 : 1), height * (isRoomy ? 2 : 1))
    let isTimed = !isRoomy
    const picture = Object.assign(canvas.ownerDocument.createElement('canvas'), { width, height })
    const paper = picture.getContext('2d', { alpha: false })!
    paper.imageSmoothingQuality = 'high'
    canvas.style.objectFit = 'contain'
    this.stage.setPlain({ mode, color })
    this.viewport.lighting.setShadows(true)
    const toCamera = position.clone().sub(controls.target).normalize()
    return {
      canvas: picture, toCamera, fovDeg: camera.fov, aspect: width / height,
      shoot: (from: Vector3, at: Vector3) => {
        this.stage.setFloor(floorY - FLOOR_CLEARANCE)
        camera.up.set(0, 1, 0)
        camera.position.copy(from)
        camera.lookAt(at)
        const draw = () => {
          frames.render()
          paper.drawImage(canvas, 0, 0, width, height)
        }
        draw()
        if (isTimed) return
        isTimed = true
        // The first one also readies the shaders. Reading a dot back waits until the picture is there.
        paper.getImageData(0, 0, 1, 1)
        const began = performance.now()
        draw()
        paper.getImageData(0, 0, 1, 1)
        if (performance.now() - began < SLOW_FRAME_MS) return
        frames.end()
        frames = this.viewport.fixFrames(width, height)
        draw()
      },
      end: () => {
        camera.position.copy(position)
        camera.up.copy(up)
        camera.lookAt(controls.target)
        canvas.style.objectFit = fit
        this.stage.setPlain(null)
        this.viewport.lighting.setShadows(shadows)
        frames.end()
        controls.update()
        this.invalidate()
      },
    }
  }

  captureModelReviewCollage(modelRoot: Group) {
    this.stage.ensureCaptureLighting()
    const camera = this.perspectiveCamera
    const renderer = this.renderer
    const controls = this.controls
    if (!camera) {
      return renderer.domElement.toDataURL('image/png')
    }
    modelRoot.updateMatrixWorld(true)
    const bounds = this.buildModelBounds3(modelRoot)
    if (!bounds) {
      return renderer.domElement.toDataURL('image/png')
    }

    const center = new Vector3(
      (bounds.minX + bounds.maxX) / 2,
      (bounds.minY + bounds.maxY) / 2,
      (bounds.minZ + bounds.maxZ) / 2,
    )
    const size = new Vector3(
      bounds.maxX - bounds.minX,
      bounds.maxY - bounds.minY,
      bounds.maxZ - bounds.minZ,
    )
    const radius = Math.max(size.length() * 0.5, 0.6)
    const originalPosition = camera.position.clone()
    const originalUp = camera.up.clone()
    const originalTarget = controls.target.clone()
    const sourceCanvas = renderer.domElement
    const tileWidth = Math.max(sourceCanvas.width, 1)
    const tileHeight = Math.max(sourceCanvas.height, 1)
    const collage = document.createElement('canvas')
    collage.width = tileWidth * 2
    collage.height = tileHeight * 2
    const context = collage.getContext('2d')
    if (!context) {
      return sourceCanvas.toDataURL('image/png')
    }

    const views = [
      { label: 'ISO', position: new Vector3(center.x + radius * 1.2, center.y + radius * 1.1, center.z + radius * 1.35), up: new Vector3(0, 1, 0) },
      { label: 'TOP', position: new Vector3(center.x, center.y + radius * 2.2, center.z + 0.0001), up: new Vector3(0, 0, -1) },
      { label: 'FRONT', position: new Vector3(center.x, center.y + radius * 0.15, center.z + radius * 2.2), up: new Vector3(0, 1, 0) },
      { label: 'SIDE', position: new Vector3(center.x + radius * 2.2, center.y + radius * 0.15, center.z), up: new Vector3(0, 1, 0) },
    ]

    for (const [index, view] of views.entries()) {
      camera.up.copy(view.up)
      camera.position.copy(view.position)
      camera.lookAt(center)
      controls.target.copy(center)
      controls.update()
      renderer.render(this.scene, camera)
      const x = (index % 2) * tileWidth
      const y = Math.floor(index / 2) * tileHeight
      context.drawImage(sourceCanvas, x, y, tileWidth, tileHeight)
      context.fillStyle = 'rgba(15, 23, 42, 0.74)'
      context.fillRect(x + 16, y + 16, 88, 34)
      context.fillStyle = '#f8fafc'
      context.font = 'bold 20px sans-serif'
      context.fillText(view.label, x + 28, y + 39)
    }

    camera.position.copy(originalPosition)
    camera.up.copy(originalUp)
    controls.target.copy(originalTarget)
    camera.lookAt(originalTarget)
    controls.update()
    this.invalidate()
    return collage.toDataURL('image/png')
  }

  /** Lines of constant screen width over the model, seen through it. An empty set takes them away. */
  setMarkedLines(id: string, segments: Float32Array, style: { color: string; width: number }) {
    if (segments.length === 0) {
      this.viewport.overlays.remove(id)
    } else {
      this.viewport.overlays.addLines(id, segments, style, { depthTest: false, renderOrder: 900 })
    }
    this.invalidate()
  }

  setTheme(themeMode: StageThemeMode) {
    this.stage.setTheme(themeMode)
  }

  enableShadows(enabled: boolean) {
    this.viewport.lighting.setShadows(enabled)
    this.invalidate()
  }

  resize() {
    this.viewport.resize()
    this.updateGrid()
  }

  dispose() {
    this.visibility.dispose()
    this.controls.removeEventListener('change', this.updateGrid)
    this.controls.removeEventListener('start', this.keepView)
    this.stage.dispose()
    this.viewport.dispose()
    // Viewport.dispose() detaches its canvas from the container, but this
    // canvas belongs to React — put it back so the unmount can remove it.
    if (this.canvas.parentElement !== this.container) {
      this.container.appendChild(this.canvas)
    }
  }
}

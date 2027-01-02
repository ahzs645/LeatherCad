import { previewScale } from '@atelier/core'
import {
  ACESFilmicToneMapping, Box3, DirectionalLight, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap,
  Scene, Vector3, WebGLRenderer, type BufferGeometry,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { graphicsBudget, studioLight } from './preview-lighting'
import type { DocFile } from '../cad/cad-types'
import type { InsertView } from './preview-inserts'
import { createWalletModel } from './preview-model'
import { benchShadow } from './preview-shadow'
import type { WalletPose } from './preview-pose'
import type { Look } from './preview-tour'
import type { WalletSpec } from './spec'

type Model = ReturnType<typeof createWalletModel>

/** Frame the projected leather, including a tilted leaf. The missing corners of its bounding box can be large. */
function fit(model: Model, camera: OrthographicCamera, controls: OrbitControls, aspect: number) {
  const extent = new Box3()
  const vertex = new Vector3()
  const inverse = camera.quaternion.clone().invert()
  for (const piece of model.group.children) {
    const mesh = piece.children[0] as Mesh<BufferGeometry>
    const position = mesh.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      extent.expandByPoint(vertex.fromBufferAttribute(position, i).applyQuaternion(inverse))
    }
  }
  for (const item of model.examples?.children ?? []) {
    const position = (item as Mesh<BufferGeometry>).geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      extent.expandByPoint(vertex.fromBufferAttribute(position, i).applyMatrix4(item.matrixWorld).applyQuaternion(inverse))
    }
  }
  const size = extent.getSize(new Vector3())
  const halfHeight = Math.max(size.x / aspect, size.y) * 0.61
  camera.left = -(camera.right = halfHeight * aspect)
  camera.bottom = -(camera.top = halfHeight)
  controls.target.copy(extent.getCenter(vertex).applyQuaternion(camera.quaternion))
  camera.position.set(0, 0, 700).applyQuaternion(camera.quaternion).add(controls.target)
  camera.updateProjectionMatrix()
  controls.update()
}

export function createWalletStage(container: HTMLElement, fail: () => void, measure: (mm: string, shown: boolean) => void) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) throw new Error('WebGL 2 is unavailable.')
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const fullRatio = Math.min(2, window.devicePixelRatio || 1)
  renderer.setPixelRatio(fullRatio)
  renderer.toneMappingExposure = 0.83
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 1600)
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = 0.4
  controls.maxZoom = 9
  controls.zoomSpeed = 0.7

  const budget = graphicsBudget(context)
  let lighting: Awaited<ReturnType<typeof studioLight>>
  scene.environmentIntensity = 0.48

  const key = new DirectionalLight(0xfff7ec, 2.25)
  key.position.set(-50, 250, -340)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { top: 240, bottom: -240, left: -240, right: 240, near: 80, far: 1000 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.09
  key.shadow.bias = -0.00015
  key.shadow.radius = 4
  const rim = new DirectionalLight(0xe5f2ff, 0.86)
  rim.position.set(1, 0.28, 0.38)
  const ground = benchShadow()
  scene.add(key, rim, new HemisphereLight(0xfcf9f6, 0xeee6db, 0.46), ground.mesh)

  let model: Model | undefined
  let loaded: DocFile | undefined
  let inserted: InsertView = 'empty'
  let cardPouch = false
  let comparing = false
  let mirrored = false
  let look: Look | undefined
  let highlighted = ''
  let benchTop = 0
  let benchBottom = 0
  let frame = 0
  let pendingFit = true
  let pendingPose: WalletPose | undefined
  let width = 0
  let height = 0
  let active = true
  let drawing = false
  let customView = false
  let reverse = false
  let settle = 0
  let current: WalletPose | undefined

  function orient() {
    if (look) {
      camera.position.set(...look).normalize().multiplyScalar(700)
      controls.target.set(0, 0, 0)
      controls.update()
      return
    }
    const wrap = Math.min(1, (current?.open ?? 1) * 2)
    const portrait = comparing ? 1 : Math.min(1, Math.max(0, (1.08 - width / height) * 3.8))
    const elevation = 1.01 + portrait * (comparing ? 0.72 : 0.43) - (highlighted ? 0.73 : 0.55) * (current?.explode ?? 0)
    const side = 0.42 + wrap * 0.47
    const front = 0.96 - wrap * 0.52
    const tilt = comparing ? (0.31 - wrap * 0.52) : -0.14
    if (!reverse && cardPouch) {
      camera.position.set(-0.44, 1.78, 1.12)
    } else if (!reverse && (inserted === 'pouch' || inserted === 'id')) {
      camera.position.set(-0.56, 0.94, -1.36)
    } else camera.position.set(-side + portrait * (side + tilt), elevation, front + portrait * (0.82 - front))
    // The book opens along one long edge. Look at it from that side.
    if (mirrored && !comparing) camera.position.x *= -1
    camera.position.normalize().multiplyScalar(reverse ? -700 : 700)
    controls.target.set(0, 0, 0)
    controls.update()
  }

  function draw() {
    frame = 0
    if (!active || !width || !height || !model || !lighting) return
    drawing = true
    try {
      if (pendingPose) {
        current = pendingPose
        model.pose(pendingPose)
        pendingPose = undefined
        const box = new Box3().setFromObject(model.group)
        if (model.examples) box.expandByObject(model.examples, true)
        const mm = box.getSize(new Vector3())
        ground.place(box)
        benchTop = box.max.y + 0.3
        benchBottom = box.min.y - 0.3
        measure([mm.x, mm.z, mm.y].map((value) => (Math.round(value * 10) / 10).toString()).join(' × ') + ' mm', !!model.examples?.children.length)
      }
      if (pendingFit) {
        pendingFit = false
        if (!customView) orient()
        fit(model, camera, controls, width / height)
      }
      // Illuminate the inspected face even when the piece has been flipped over.
      const face = camera.position.y > controls.target.y ? 1 : -1
      // Seen edge on, the light comes round the side on its way over.
      const over = Math.max(-1, Math.min(1, (camera.position.y - controls.target.y) / 140))
      key.position.set(-50 * face, 250 * over, -340 * over)
      key.position.x += Math.sign(camera.position.x) * 380 * (1 - Math.abs(over))
      ground.mesh.position.y = face > 0 ? benchBottom : benchTop
      ground.mesh.rotation.x = -face * Math.PI / 2
      renderer.render(scene, camera)
    } catch {
      fail()
    } finally {
      drawing = false
    }
  }

  function render() {
    if (!frame && active && !drawing) frame = requestAnimationFrame(draw)
  }

  function moving() {
    clearTimeout(settle)
    const ratio = fullRatio * previewScale(width * fullRatio, height * fullRatio, budget.previewPixels)
    if (ratio < fullRatio && renderer.getPixelRatio() !== ratio) {
      renderer.setPixelRatio(ratio)
      render()
    }
  }

  function restore() {
    if (renderer.getPixelRatio() === fullRatio) return
    clearTimeout(settle)
    settle = window.setTimeout(() => {
      if (!active) return
      renderer.setPixelRatio(fullRatio)
      render()
    }, 120)
  }

  function reset(back = false) {
    camera.zoom = 1
    reverse = back
    customView = false
    look = undefined
    orient()
    pendingFit = true
    render()
  }

  function resize() {
    width = container.clientWidth
    height = container.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    pendingFit = true
    render()
  }

  function navigate(key: string) {
    const step = Math.PI / 12
    switch (key) {
      case 'ArrowLeft': controls.rotateLeft(step); break
      case 'ArrowRight': controls.rotateLeft(-step); break
      case 'ArrowUp': controls.rotateUp(step); break
      case 'ArrowDown': controls.rotateUp(-step); break
      case '+': case '=': camera.zoom = Math.min(controls.maxZoom, camera.zoom * 1.25); break
      case '-': camera.zoom = Math.max(controls.minZoom, camera.zoom / 1.25); break
      case 'Home': reset(); return true
      default: return false
    }
    customView = true
    camera.updateProjectionMatrix()
    controls.update()
    render()
    return true
  }

  void studioLight(renderer, budget.software, () => active).then((room) => {
    if (!active || !room) {
      room?.dispose()
      return
    }
    lighting = room
    scene.environment = room.texture
    render()
  }, () => { if (active) fail() })
  controls.addEventListener('change', render)
  controls.addEventListener('start', () => {
    customView = true
    moving()
  })
  controls.addEventListener('end', restore)
  window.addEventListener('pointerup', restore)
  window.addEventListener('pointercancel', restore)
  window.addEventListener('blur', restore)
  canvas.addEventListener('webglcontextlost', fail)
  container.append(canvas)
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()
  reset()
  return {
    show(doc: DocFile, spec: WalletSpec, pose: WalletPose, view: InsertView, compare: boolean, highlight: readonly string[], from?: Look) {
      comparing = compare
      mirrored = spec.design === 'book' && spec.hand === 'right'
      // A new direction takes over from a view that was turned by hand.
      if (from !== look && from?.some((value, i) => value !== look?.[i])) customView = false
      look = from
      cardPouch = view === 'pouch' && spec.design === 'trifold'
      const key = highlight.join(',')
      if (loaded !== doc || inserted !== view || highlighted !== key) {
        const next = createWalletModel(doc, spec, true, view, highlight)
        highlighted = key
        if (model) {
          scene.remove(model.group)
          if (model.examples) scene.remove(model.examples)
          model.dispose()
        }
        model = next
        scene.add(model.group)
        if (model.examples) scene.add(model.examples)
        loaded = doc
        inserted = view
      }
      pendingPose = pose
      pendingFit = true
      render()
    },
    reset,
    navigate,
    moving,
    dispose() {
      active = false
      clearTimeout(settle)
      window.removeEventListener('pointerup', restore)
      window.removeEventListener('pointercancel', restore)
      window.removeEventListener('blur', restore)
      observer.disconnect()
      controls.dispose()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', fail)
      model?.dispose()
      key.shadow.dispose()
      ground.dispose()
      lighting?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

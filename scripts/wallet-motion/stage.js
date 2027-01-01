import * as T from 'three'
import { exportWalletAssembly } from '../../src/features/editor/wallet-reference/preview-glb'
import { studioLight } from '../../src/features/editor/wallet-reference/preview-lighting'
import { makeWallet, palette } from './rig.js'
import { at } from './tracks.js'
import { rad } from './surface.js'

// The command-line renderer reuses its stage. Wallet studio creates a stage
// only while Motion is open so the offline bundle never needs WebGL at startup.
let batch
export function frame(...args) {
  batch ??= createMotionStage()
  return batch.frame(...args)
}

export function createMotionStage() {
  let disposed = false
  const canvas = document.createElement('canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
  const scene = new T.Scene()
  renderer.setClearColor(0, 0)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.82
  scene.environmentIntensity = 0.36
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.PerspectiveCamera((2 * Math.atan(320 / 920)) / rad, 360 / 640, 1, 5000)
  camera.position.z = 920
  const colors = { t: palette('t'), b: palette('b') }
  const light = new T.DirectionalLight(0xfff4e9, 1.9)
  light.position.set(-240, 350, 185)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -310, right: 310, top: 310, bottom: -310, near: 10, far: 1000 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.normalBias = 0.14
  light.shadow.bias = -0.00017
  light.shadow.radius = 3
  const rim = new T.DirectionalLight(0xf5f7ff, 0.74)
  rim.position.set(140, 130, 115)
  scene.add(light, rim, new T.HemisphereLight(0xfffdf8, 0xe2d1c1, 0.38))
  const ready = studioLight(renderer, true, () => !disposed).then((env) => {
    if (!disposed) scene.environment = env.texture
    return env
  })
  let model
  async function frame(id, n, res = 1, extra = {}, save = false, motion = false) {
    await ready
    if (disposed) return null
    if (canvas.width !== 360 * res) renderer.setSize(360 * res, 640 * res)
    const raw = at(id, n)
    if (!raw) return null
    const pose = { ...raw, ...extra }
    if (save) {
      // Export a separate instance so moving the slider cannot dispose the
      // geometry or alter the normal convention during an asynchronous export.
      const standalone = palette(id)
      const copy = makeWallet(id, pose, standalone)
      let bytes
      try {
        bytes = await exportWalletAssembly(copy)
      } finally {
        copy.traverse((o) => o.geometry?.dispose())
        disposePalette(standalone)
      }

      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(reader.error)
        reader.onload = () => resolve(reader.result)
        reader.readAsDataURL(new Blob([bytes]))
      })
    }
    if (model) {
      model.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
      })
      scene.remove(model)
    }
    model = makeWallet(id, pose, colors[id])
    scene.add(model)
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    model.position.set(pose.x - 180, 320 - pose.y, 0)
    model.rotation.set(pose.pitch * rad, pose.yaw * rad, -pose.roll * rad, 'ZXY')
    if (extra.orbit) {
      const [x, y] = extra.orbit
      model.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(y * rad, x * rad, 0)))
      // Re-centre only the free orbit view. A bounding sphere keeps zoom stable.
      model.position.set(0, 0, 0)
      model.updateMatrixWorld(true)
      const b = new T.Box3().setFromObject(model, true)
      const c = b.getCenter(new T.Vector3())
      const size = b.getSize(new T.Vector3())
      pose.scale = Math.min(300 / size.x, 520 / size.y, 3.6)
      model.position.copy(c).multiplyScalar(-pose.scale)
    }
    model.scale.setScalar(pose.scale)
    renderer.render(scene, camera)
    if (!motion) return canvas.toDataURL('image/png')
    const photo = canvas.toDataURL('image/webp', 0.92)
    const lines = contour(model)
    return { photo, lines }
  }
  // A second visibility pass tags whole panels, so texture, stitch dashes and
  // highlights do not become false seams. IDs group the two sides of a patch.
  const groups = [
    [
      'One-piece outside wrap',
      'Inner lining',
      'Blind press stud facing',
      'Outer flap',
      'Short edge tab',
      'Side slip',
      'Side slip outer',
    ],
    ['Return facing', 'Stepped outer return'],
    ['Flexible note divider'],
    ['Coin pocket', 'Front slip', 'Reinforcement'],
    ['Independent pocket lid', 'Lid reverse'],
    ['Lower card lip', 'Quick access pocket'],
    ['Coin tray floor', 'Fold-in side gusset'],
    ['Paper insert', 'Watermark', 'Margin', 'Cash insert'],
    ['Front card', 'Side card', 'Turning card', 'Card in front slip', 'Transit card', 'Inner card', 'Rose card'],
    ['Stud', 'Socket'],
    ['Coin', 'Coin rim'],
  ]
  const masks = groups.map(
    (_, i) =>
      new T.MeshBasicMaterial({
        color: new T.Color().setRGB(
          ((i * 113 + 53) % 251) / 255,
          ((i * 67 + 9) % 251) / 255,
          ((i * 93 + 172) % 251) / 255,
          T.SRGBColorSpace,
        ),
        side: T.DoubleSide,
        toneMapped: false,
      }),
  )
  const second = document.createElement('canvas')
  const ctx = second.getContext('2d', { willReadFrequently: true })
  function contour(root) {
    const previous = []
    root.traverse((o) => {
      if (!o.isMesh) return
      const index = groups.findIndex((names) => names.includes(o.name))
      previous.push([o, o.material])
      if (index < 0) o.visible = false
      else o.material = masks[index]
    })
    renderer.shadowMap.enabled = false
    renderer.render(scene, camera)
    renderer.shadowMap.enabled = true
    for (const [o, mat] of previous) {
      o.visible = true
      o.material = mat
    }
    const { width: w, height: h } = canvas
    second.width = w
    second.height = h
    ctx.drawImage(canvas, 0, 0)
    const pixels = ctx.getImageData(0, 0, w, h)
    const data = pixels.data
    const output = ctx.createImageData(w, h)
    const d = output.data
    for (let i = w * 4; i < data.length - w * 4; i += 4) {
      if (data[i + 3] < 64) continue
      const edge = (j) =>
        Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2])
      const strength = Math.max(edge(i + 4), edge(i + w * 4), edge(i - 4), edge(i - w * 4))
      const outside = Math.min(data[i + 7], data[i - 1], data[i + 4 * w + 3], data[i - 4 * w + 3]) < 180
      if (!outside && strength < 80) continue
      d[i] = outside ? 99 : 255
      d[i + 1] = outside ? 255 : 210
      d[i + 2] = outside ? 209 : 122
      d[i + 3] = outside ? 255 : Math.min(235, strength * 1.6)
    }
    ctx.putImageData(output, 0, 0)
    return second.toDataURL('image/png')
  }

  function disposePalette({ M }) {
    M.dispose()
    for (const m of Object.values(M)) {
      if (m?.isMaterial && ![M.leather, M.edge, M.thread, M.nickel].includes(m)) m.dispose()
    }
  }
  function dispose() {
    if (disposed) return
    disposed = true
    void ready.then(
      (env) => env?.dispose(),
      () => {},
    )
    model?.traverse((o) => o.geometry?.dispose())
    for (const set of Object.values(colors)) disposePalette(set)
    for (const mask of masks) mask.dispose()
    light.shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { frame, dispose }
}

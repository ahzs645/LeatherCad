// The timed comparison requires no GPU or network. Load the renderer only
// for free inspection and model export. Source, masks and snapshots stay local.
const $ = (id) => document.getElementById(id)
const all = (s) => Array.from(document.querySelectorAll(s))
const data = JSON.parse($('data').textContent)
$('data').remove()
const chapters = {
  t: [
    [0, 'Start'],
    [4, 'Front card'],
    [30, 'Pocket lid'],
    [38, 'Two lids'],
    [45, 'Two cards'],
    [55, 'Cash opening'],
    [60, 'Back'],
    [66, 'Fold'],
    [80, 'Profile'],
    [82, 'Cover'],
    [89, 'Transit card'],
  ],
  b: [
    [0, 'Start'],
    [16, 'Divider'],
    [62, 'Page turn'],
    [125, 'Inner flap'],
    [137, 'Snap'],
    [163, 'Coin box'],
    [190, 'Card slip'],
    [203, 'Lower fold'],
    [235, 'Reverse'],
    [253, 'Profile'],
    [273, 'Stepped edges'],
  ],
}
const names = { t: 'Mini trifold', b: 'Stra mini' }
const W = 540,
  H = 960
const stages = ['source', 'overlay', 'model'].map((k) => {
  const c = $(k)
  c.width = W
  c.height = H
  return c.getContext('2d')
})
const [source, overlay, model] = stages
const cache = new Map()
const shifts = new Map()
const capture = document.createElement('canvas')
capture.width = 1800
capture.height = 1250
const stamp = (n) => (n / 15).toFixed(2) + ' s'
let id = 't',
  n = 38,
  epoch = 0,
  playing = false,
  start = 0,
  t0 = 0,
  current = null,
  requested = null
let orbit = null,
  drag = null,
  rotating = false,
  busy = false
const key = () => id + n
async function load(src) {
  if (!src) return null
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}
function samples(k, f) {
  const target = k + f
  if (!cache.has(target)) {
    if (cache.size > 22) cache.delete(cache.keys().next().value)
    cache.set(target, Promise.all(data[k][f].slice(1).map(load)))
  }
  return cache.get(target)
}
function note(text) {
  $('hint').textContent =
    text ||
    'Space plays or pauses. Arrow keys step one frame. Drag the overlay to align this frame or the 3D model to rotate it.'
}
let crop = [0, 0, 1]
const scout = document.createElement('canvas')
scout.width = W / 4
scout.height = H / 4
const measure = scout.getContext('2d', { willReadFrequently: true })
// Same crop on all three canvases. The original registration is unchanged.
function framing(image) {
  if (!image || !$('follow').checked) return [0, 0, 1]
  const { width: w, height: h } = scout
  measure.clearRect(0, 0, w, h)
  measure.drawImage(image, 0, 0, w, h)
  const data = measure.getImageData(0, 0, w, h).data
  let l = w,
    t = h,
    r = 0,
    b = 0
  for (let i = 0; i < w * h; i++) {
    if (data[4 * i + 3] < 72) continue
    const x = i % w,
      y = Math.floor(i / w)
    l = Math.min(l, x)
    t = Math.min(t, y)
    r = Math.max(r, x)
    b = Math.max(b, y)
  }
  if (l >= r || t >= b) return [0, 0, 1]
  const zoom = Math.max(1, Math.min(2.9, (0.81 * w) / (r - l), (0.84 * h) / (b - t)))
  const center = (v, k) => Math.min(0, Math.max(k * (1 - zoom), k / 2 - v * zoom))
  return [center((l + r) * 2, W), center((t + b) * 2, H), zoom]
}
function fill(ctx, image, dx = 0, dy = 0, opacity = 1, free = false) {
  ctx.globalAlpha = opacity
  const [x, y, zoom] = free ? [0, 0, 1] : crop
  ctx.drawImage(image, x + dx * zoom, y + dy * zoom, W * zoom, H * zoom)
  ctx.globalAlpha = 1
}
function updateOverlay() {
  if (!current) return
  const [photo, body, lines] = current
  const [x, y] = shifts.get(key()) || [0, 0]
  $('pct').textContent = $('alpha').value + '%'
  fill(overlay, photo)
  if (body) {
    fill(overlay, body, x, y, $('alpha').value / 100)
    if ($('lines').checked) {
      overlay.shadowColor = 'rgba(2,25,19,.7)'
      overlay.shadowBlur = 2.5
      fill(overlay, lines, x, y)
      overlay.shadowBlur = 0
    }
  }
  $('status').textContent = body ? 'Manual shift' : 'Source only'
  $('status').hidden = !!body && !x && !y
}
function baseModel() {
  model.clearRect(0, 0, W, H)
  if (!current) return
  if (current[1]) fill(model, current[1])
  else {
    model.fillStyle = '#52615b'
    model.font = '25px Arial'
    model.textAlign = 'center'
    model.fillText('Source only', W / 2, H / 2 - 12)
    model.font = '19px Arial'
    model.fillText('No reliable pose for this shot', W / 2, H / 2 + 24)
  }
}
async function go(k, f) {
  const token = ++epoch
  id = k
  n = Math.max(0, Math.min(data[id].length - 1, f))
  requested = null
  orbit = null
  $('free').hidden = true
  $('seek').max = data[id].length - 1
  $('seek').value = n
  $('clock').textContent = stamp(n) + ' / ' + stamp(data[id].length - 1)
  $('name').textContent = data[id][n][0]
  for (const b of all('.designs button')) activate(b, b.dataset.id === id)
  const chapter = chapters[id].filter(([frame]) => frame <= n).at(-1)
  for (const b of all('.keys button')) activate(b, Number(b.dataset.n) === chapter[0])
  $('prev').disabled = n === 0
  $('next').disabled = n === data[id].length - 1
  current = null
  const images = await samples(id, n)
  if (epoch !== token) return
  current = images
  $('glb').disabled = !images[1] || busy
  crop = framing(images[1])
  fill(source, images[0])
  updateOverlay()
  baseModel()
  if (playing) for (let j = n + 1; j <= n + 4 && j < data[id].length; j++) samples(id, j)
}
function activate(b, on) {
  b.classList.toggle('on', on)
  b.setAttribute('aria-pressed', String(on))
}
function select(k, f) {
  stop()
  $('keys').replaceChildren()
  for (const [frame, title] of chapters[k]) {
    const b = document.createElement('button')
    b.dataset.n = frame
    b.title = stamp(frame)
    b.textContent = title
    b.onclick = () => step(frame)
    $('keys').appendChild(b)
  }
  return go(k, f)
}
function step(f) {
  stop()
  return go(id, f)
}
function stop() {
  playing = false
  $('play').textContent = 'Play'
}
function tick() {
  if (!playing) return
  const desired = start + Math.floor((performance.now() - t0) * 0.015 * Number($('speed').value))
  if (desired >= data[id].length) {
    stop()
    go(id, data[id].length - 1)
    return
  }
  if (desired !== n) go(id, desired)
  requestAnimationFrame(tick)
}
function toggle() {
  if (playing) {
    stop()
    return
  }
  if (n === data[id].length - 1) go(id, 0)
  if (orbit) go(id, n)
  playing = true
  start = n
  t0 = performance.now()
  $('play').textContent = 'Pause'
  requestAnimationFrame(tick)
}
$('play').onclick = toggle
$('prev').onclick = () => step(n - 1)
$('next').onclick = () => step(n + 1)
$('alpha').oninput = $('lines').onchange = updateOverlay
$('seek').oninput = (e) => step(+e.target.value)
$('speed').onchange = () => {
  start = n
  t0 = performance.now()
}
$('follow').onchange = () => go(id, n)
$('reset').onclick = () => {
  shifts.delete(key())
  step(n)
  note()
}
all('.designs button').forEach((b) => (b.onclick = () => select(b.dataset.id, b.dataset.id === 't' ? 38 : 163)))
all('.tabs button').forEach(
  (b, i) =>
    (b.onclick = () => {
      all('.tabs button').forEach((a, j) => activate(a, i === j))
      all('figure').forEach((a, j) => a.classList.toggle('chosen', i === j))
    }),
)
document.onkeydown = (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('select,input,summary')) return
  if (e.key === ' ' && !e.target.matches('button')) {
    toggle()
    e.preventDefault()
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    step(n + (e.key === 'ArrowLeft' ? -1 : 1))
    e.preventDefault()
  }
}
function engine() {
  if (!window.Studio) {
    const s = document.createElement('script')
    s.textContent = $('engine').textContent
    s.id = 'render'
    document.head.append(s)
  }
  if (!window.Studio?.frame) throw Error('WebGL 2 unavailable')
  return window.Studio
}
async function rotate() {
  if (rotating || busy || !requested) return
  rotating = true
  const token = epoch
  const angles = requested
  requested = null
  try {
    $('free').hidden = false
    $('free').textContent = 'Rotating…'
    const image = await load(await engine().frame(id, n, 1.5, { orbit: angles }))
    if (epoch === token) {
      model.clearRect(0, 0, W, H)
      fill(model, image, 0, 0, 1, true)
      $('free').textContent = 'Free view'
    }
  } catch (error) {
    $('free').hidden = true
    note('Free rotation needs WebGL 2. The saved comparison still works.')
    requested = null
  } finally {
    rotating = false
    if (requested) requestAnimationFrame(rotate)
  }
}
for (const view of ['overlay', 'model']) {
  const c = $(view)
  c.onpointerdown = (e) => {
    stop()
    if (!current?.[1]) return
    c.setPointerCapture(e.pointerId)
    const bounds = c.getBoundingClientRect()
    const ratio = Math.max(W / bounds.width, H / bounds.height)
    const initial = view === 'model' ? orbit : shifts.get(key())
    drag = { x: e.clientX, y: e.clientY, ratio: ratio / crop[2], initial: initial || [0, 0] }
  }
  c.onpointermove = (e) => {
    if (!drag || !c.hasPointerCapture(e.pointerId)) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    const [a, b] = drag.initial
    if (view === 'overlay') {
      shifts.set(key(), [a + dx * drag.ratio, b + dy * drag.ratio])
      updateOverlay()
    } else {
      orbit = requested = [a + 0.56 * dx, b + 0.56 * dy]
      rotate()
    }
  }
  c.onlostpointercapture = () => {
    drag = null
  }
}
function download(name, url) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
}
$('glb').onclick = async () => {
  stop()
  if (busy || !current?.[1]) return
  const tag = key()
  busy = true
  $('glb').disabled = true
  note('Building the model for this frame…')
  try {
    const url = await engine().frame(id, n, 1, {}, true)
    download('wallet-' + tag + '.glb', url)
    note('Exported ' + tag + ' as a static 3D model in metres.')
  } catch (error) {
    note('3D export needs WebGL 2. You can still save a comparison.')
  } finally {
    busy = false
    $('glb').disabled = !current?.[1]
    if (requested) rotate()
  }
}
function snapshot() {
  const g = capture.getContext('2d')
  g.fillStyle = '#f4f2eb'
  g.fillRect(0, 0, capture.width, capture.height)
  g.fillStyle = '#1a302c'
  g.font = '46px Georgia'
  g.fillText(names[id] + '   /   ' + data[id][n][0], 62, 70)
  g.font = '25px monospace'
  g.textAlign = 'right'
  g.fillText(stamp(n), capture.width - 62, 68)
  g.textAlign = 'left'
  const titles = [
    crop[2] > 1 ? 'Source  ·  cropped' : 'Source',
    shifts.get(key()) ? 'Overlay  ·  adjusted' : 'Overlay',
    orbit ? '3D  ·  free view' : '3D  ·  matched camera',
  ]
  stages.forEach((s, i) => {
    const x = 62 + i * 568,
      y = 168
    g.fillStyle = '#384d47'
    g.font = '600 24px Arial'
    g.fillText(titles[i], x, 142)
    g.save()
    g.beginPath()
    g.roundRect(x, y, W, H, 13)
    g.clip()
    g.fillStyle = '#e2dfd5'
    g.fillRect(x, y, W, H)
    g.drawImage(s.canvas, x, y)
    g.restore()
  })
  g.fillStyle = '#17745d'
  g.fillRect(63, 1182, 28, 5)
  g.fillStyle = '#aa7020'
  g.fillRect(325, 1182, 28, 5)
  g.fillStyle = '#304540'
  g.font = '23px Arial'
  g.fillText('3D outline', 105, 1192)
  g.fillText('Panel edges', 366, 1192)
  g.textAlign = 'right'
  g.fillText(
    current[1] ? 'Estimated pose  ·  Hands and contents may hide edges' : 'Source only  ·  No reliable pose',
    1738,
    1192,
  )
  g.textAlign = 'left'
  return capture
}
$('image').onclick = () => {
  stop()
  if (!current) return
  download('wallet-' + key() + '.png', snapshot().toDataURL())
}
window.review = {
  select,
  snapshot,
  chapters,
  data,
  stages,
  names,
  info: () => ({ id, n, playing, rotating, busy, ready: !!current }),
}
window.first = select('t', 38)

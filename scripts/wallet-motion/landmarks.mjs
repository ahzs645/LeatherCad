// A reproducible spot check. Values in the source columns are approximate
// centres read from the 360 x 640 reference samples, not production tolerances.
import { Vector3, Euler } from 'three'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { at } from './tracks.js'
const points = {
  t38: [[203, 108], null, [195, 232], [200, 138]],
  t45: [[283, 12], null, [206, 151], [263, 49]],
  t60: [null, [198, 401]],
  t66: [[229, 236]],
  b16: [[132, 189]],
  b62: [[134, 181]],
  b125: [[175, 183]],
  b163: [[161, 220], null, null, [177, 253]],
  b190: [[215, 200], null, [176, 338], [206, 248]],
  b203: [
    [181, 260],
    [127, 386],
  ],
}
const names = ['Outer stud', 'Return socket', 'Pocket socket', 'Lid stud']
const rad = Math.PI / 180
const dir = process.argv[2]
console.log('sample,seconds,landmark,observed_x,observed_y,model_x,model_y,distance_px')
for (const [key, row] of Object.entries(points)) {
  const bytes = readFileSync(join(dir, key + '.glb'))
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw Error('Expected a binary glTF')
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
  const fasteners = gltf.nodes.filter((node) => ['Socket', 'Stud'].includes(node.name))
  if (fasteners.map((f) => f.name).join(',') !== 'Stud,Socket,Socket,Stud') throw Error('Unexpected snap layout')
  const n = Number(key.slice(1))
  const { pitch, yaw, roll, x, y, scale } = at(key[0], n)
  const e = new Euler(pitch * rad, yaw * rad, -roll * rad, 'ZXY')
  row.forEach((ref, index) => {
    if (!ref) return
    const p = new Vector3().fromArray(fasteners[index].matrix, 12).applyEuler(e).multiplyScalar(scale)
    const m = 920 / (920 - p.z)
    const u = 180 + (x - 180 + p.x) * m
    const v = 320 + (y - 320 - p.y) * m
    console.log(
      [
        key,
        (n / 15).toFixed(2),
        names[index],
        ...ref,
        ...[u, v, Math.hypot(u - ref[0], v - ref[1])].map((num) => num.toFixed(1)),
      ].join(','),
    )
  })
}

import { BoxGeometry, type BufferGeometry, Group, InstancedMesh, LineSegments, Matrix4, Mesh, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { rollModel } from './rolled-model'

const scale = 0.01
/** A strip 200 long and 60 wide on the page, 1.2 thick, folding in the middle. */
function strip(turn = Math.PI) {
  const group = new Group()
  const leather = new Mesh(new BoxGeometry(200, 1.2, 60))
  leather.scale.setScalar(scale)
  leather.userData.pieceId = 'body'
  const thread = new LineSegments(new BoxGeometry(200, 0, 0.01))
  thread.scale.setScalar(scale)
  const stud = new Mesh(new BoxGeometry(6, 2, 6))
  stud.scale.setScalar(scale)
  stud.position.set(-0.6, 0.016, 0)
  stud.userData.stiff = true
  const holes = new InstancedMesh(new BoxGeometry(0.01, 0.01, 0.01), undefined, 2)
  holes.setMatrixAt(0, new Matrix4().makeTranslation(-0.9, 0.006, 0))
  holes.setMatrixAt(1, new Matrix4().makeTranslation(0.9, 0.006, 0))
  // A plate is drawn where it lies instead of being moved there.
  const plate = new Mesh(new BoxGeometry(6, 2, 6).scale(scale, scale, scale).translate(-0.6, 0.016, 0))
  plate.userData.stiff = true
  group.add(leather, thread, stud, holes, plate)
  group.position.set(3, 1, -2)
  const rolled = rollModel({
    group, models: new Map(), pointOn: () => new Vector3(), faceJoins: [], matrix: new Matrix4(), thicknessMm: 1.2,
    transform: { scale, centerX: 100, centerY: 30 },
    plan: { pieceId: 'body', along: { x: 1, y: 0 }, start: 0, end: 200, still: 150, folds: [{ at: 100, turn, step: 0 }], stepCount: 1, flapSteps: 0, joinIds: [] },
  })
  return { group, leather, thread, stud, holes, plate, rolled }
}
const area = (geometry: BufferGeometry) => {
  const position = geometry.getAttribute('position')
  let sum = 0
  for (let at = 0; at < position.count; at += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => new Vector3().fromBufferAttribute(position, at + corner))
    sum += b.sub(a).cross(c.sub(a)).length() / 2
  }
  return sum
}

describe('a model that rolls with the leather it is on', () => {
  it('is where it was built while it lies open', () => {
    const { leather, holes, rolled } = strip()
    rolled.pose(0)
    leather.geometry.computeBoundingBox()
    const { min, max } = leather.geometry.boundingBox!
    // A fold that has been used keeps a little of its bend.
    for (const [value, flat] of [[min.x, -1], [max.x, 1], [min.z, -0.3], [max.z, 0.3]]) expect(Math.abs(value - flat)).toBeLessThan(0.04)
    const hole = new Matrix4()
    holes.getMatrixAt(0, hole)
    expect(Math.abs(new Vector3().setFromMatrixPosition(hole).x + 0.9)).toBeLessThan(0.04)
  })

  it('takes everything along as it shuts, and tears nothing', () => {
    const { leather, thread, stud, holes, rolled } = strip()
    rolled.pose(1)
    leather.geometry.computeBoundingBox()
    expect(leather.geometry.boundingBox!.max.x - leather.geometry.boundingBox!.min.x).toBeLessThan(1.15)
    // Two faces of 200 by 60 and the edges round them, bent and not stretched.
    expect(area(leather.geometry) / (2 * 2 * 0.6 + 2 * 0.012 * 2.6)).toBeCloseTo(1, 1)
    const hole = new Matrix4()
    holes.getMatrixAt(0, hole)
    expect(new Vector3().setFromMatrixPosition(hole).x).toBeGreaterThan(0.7)
    // The stud is on the front, which now faces down, and is as large as it was.
    const at = new Vector3().setFromMatrixPosition(stud.matrix)
    expect(at.x).toBeGreaterThan(0.4)
    expect(new Vector3(0, 1, 0).transformDirection(stud.matrix).y).toBeLessThan(-0.98)
    expect(new Vector3().setFromMatrixScale(stud.matrix).x).toBeCloseTo(scale, 6)
    thread.geometry.computeBoundingBox()
    expect(thread.geometry.boundingBox!.max.x).toBeLessThan(1.05)
    expect(rolled.carry(new Vector3(-0.9, 0.006, 0)).distanceTo(new Vector3().setFromMatrixPosition(hole))).toBeLessThan(1e-3)
  })

  it.each([[Math.PI], [-Math.PI]])('opens up off the table, folded either way (%s)', (turn) => {
    const { leather, rolled } = strip(turn)
    rolled.pose(0.5)
    leather.geometry.computeBoundingBox()
    const { min, max } = leather.geometry.boundingBox!
    expect(min.y).toBeGreaterThan(-0.02)
    expect(max.y).toBeGreaterThan(0.8)
  })

  it.each([0, 0.5, 1])('takes a plate drawn where it lies the same way as a stud (%s)', (closed) => {
    const { plate, stud, rolled } = strip()
    rolled.pose(closed)
    const middle = new Vector3(-0.6, 0.016, 0).applyMatrix4(plate.matrix)
    expect(middle.distanceTo(new Vector3().setFromMatrixPosition(stud.matrix))).toBeLessThan(1e-6)
  })

  it('has no triangle too long to bend', () => {
    const { leather, rolled } = strip()
    rolled.pose(0)
    const position = leather.geometry.getAttribute('position')
    for (let at = 0; at < position.count; at += 3) {
      const reach = [0, 1, 2].map((corner) => position.getX(at + corner))
      expect(Math.max(...reach) - Math.min(...reach)).toBeLessThan(0.024)
    }
  })
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shots, at } from './tracks.js'

for (const [id, count, poses] of [
  ['t', 151, 104],
  ['b', 289, 287],
]) {
  test(id + ' covers each sample once and never interpolates across cuts', () => {
    let expected = 0,
      modeled = 0
    for (const [a, b, , anchors] of shots[id]) {
      assert.equal(a, expected)
      if (anchors.length) {
        assert.equal(anchors[0][0], a)
        assert.equal(anchors.at(-1)[0], b)
        for (let i = 1; i < anchors.length; i++) assert.ok(anchors[i][0] > anchors[i - 1][0])
      }
      for (let i = a; i <= b; i++) {
        const pose = at(id, i)
        if (!anchors.length) {
          assert.equal(pose, null)
          continue
        }
        assert.ok(Object.values(pose).every(Number.isFinite))
        assert.ok(Math.abs(pose.frame - i) < 1e-8)
        assert.ok(pose.scale > 0 && pose.scale < 4)
        assert.ok(pose.gap >= 0 && pose.gap <= 1)
        modeled++
      }
      expected = b + 1
    }
    assert.equal(expected, count)
    assert.equal(modeled, poses)
    assert.equal(at(id, count), null)
  })
}
test('independent pouch lids, lower return and final cover follow the clips', () => {
  assert.ok(at('t', 38).lid < 5)
  assert.ok(at('t', 66).lid > 150 && at('t', 66).lower < 25)
  assert.ok(at('t', 70).lower > 170 && at('t', 70).upper < 140)
  assert.equal(at('t', 80).yaw, 270)
  assert.equal(at('b', 203).lower, 180)
  assert.ok(at('b', 203).upper < 75)
  assert.equal(at('b', 273).upper, 180)
})
test('divider, gussets and ID are separately controlled', () => {
  assert.ok(at('b', 62).page > 60)
  assert.equal(at('b', 125).page, 0)
  assert.ok(at('b', 163).gap > 0.9)
  assert.ok(at('b', 190).gap < 0.1 && at('b', 190).lift >= 20)
  assert.equal(at('b', 203).lift, 0)
})
test('projected blue card remains aligned with the observed strip centre', () => {
  const pose = at('t', 89),
    a = (pose.roll * Math.PI) / 180
  assert.ok(Math.abs(pose.x + 22 * pose.scale * Math.sin(a) - 163) < 0.001)
  assert.ok(Math.abs(pose.y - 22 * pose.scale * Math.cos(a) - 259) < 0.001)
})

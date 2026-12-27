import test from 'node:test'
import assert from 'node:assert/strict'
import { doorCenter, doorZone, overlaps } from '../src/collision.js'
import { walkingRoute } from '../src/walking.js'
import { generateDesign } from '../src/generateDesign.js'

test('door defaults to 85 cm from right and stays inside both corners', () => {
  assert.equal(doorCenter(4), 3.15)
  assert.equal(doorCenter(4, 0), 0.8)
  assert.equal(doorCenter(4, 6), 3.2)
})

test('moving the opening can block the old bed and requires a new route', () => {
  const Bed = { left: -1.46, right: 0.16, back: -2.46, front: -0.34 }
  assert.ok(walkingRoute(4, 5, { Bed }).length)
  assert.deepEqual(walkingRoute(4, 5, { Bed }, 0, 1), [])
  const plan = generateDesign(4, 5, [{ name: 'bed' }], undefined, 1)
  const [x, , z] = plan.positions.Bed
  const moved = { left: x - 0.81, right: x + 0.81, back: z - 1.06, front: z + 1.06 }
  assert.equal(overlaps(moved, doorZone(4, 5, 1)), false)
  const path = walkingRoute(4, 5, { Bed: moved }, 0, 1)
  assert.equal(path[0][0], -1)
})

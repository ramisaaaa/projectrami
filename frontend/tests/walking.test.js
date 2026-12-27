import test from 'node:test'
import assert from 'node:assert/strict'
import { walkingRoute } from '../src/walking.js'
import { overlaps } from '../src/collision.js'

const Bed = { left: -1.46, right: 0.16, back: -2.46, front: -0.34 }
const room = {
  Bed,
  Table: { left: -1.92, right: -1.52, back: -2.33, front: -1.95 },
  Desk: { left: 1.3, right: 1.9, back: 1.1, front: 2.3 },
  Wardrobe: { left: -1.94, right: -1.32, back: 1.2, front: 2.4 },
}

test('default route uses connected free steps and clears the open door', () => {
  const path = walkingRoute(4, 5, room)
  assert.ok(path.length > 1)
  const door = { left: 0.65, right: 0.76, back: -2.5, front: -1.58 }
  path.forEach(([x,z], i) => {
    const walker = { left: x - .3, right: x + .3, back: z - .3, front: z + .3 }
    for (const box of [...Object.values(room), door]) assert.ok(!overlaps(walker, box))
    if (i) assert.ok(Math.abs(Math.hypot(x-path[i-1][0],z-path[i-1][1]) - .1) < 1e-7)
  })
})

test('an entrance barrier blocks the route and moving it restores access', () => {
  const desk = { left: 0.7, right: 1.9, back: -1.45, front: -.85 }
  assert.deepEqual(walkingRoute(4, 5, { Bed, desk }), [])
  assert.ok(walkingRoute(4, 5, room).length)
})

test('a clear 60 cm gap works but a 50 cm gap is too narrow', () => {
  const bed = { left: -.8, right: .8, back: .8, front: 2 }
  const barrier = { left: -2, right: 1.4, back: -1, front: -.5 }
  assert.ok(walkingRoute(4, 5, { Bed: bed, barrier }).length)
  assert.deepEqual(walkingRoute(4, 5, { Bed: bed, barrier: {...barrier, right: 1.5} }), [])
})

test('the headboard alone is not a destination', () => {
  const bed = { left: -1.9, right: 1.9, back: 0, front: 2.2 }
  assert.deepEqual(walkingRoute(4, 5, { Bed: bed }), [])
  assert.ok(walkingRoute(4, 5, { Bed: bed }, 2).length)
})

test('no bed and a blocked doorway are distinct cases', () => {
  assert.equal(walkingRoute(4, 5, {}), null)
  assert.deepEqual(walkingRoute(4, 5, { Bed, desk: { left: 1, right: 2, back: -2, front: -1 } }), [])
})

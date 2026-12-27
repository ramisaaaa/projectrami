import test from 'node:test'
import assert from 'node:assert/strict'
import { recommendations } from '../src/recommendations.js'
import { walkingRoute } from '../src/walking.js'

const Bed = { left: -1.46, right: 0.16, back: -2.46, front: -0.34 }
function review(boxes, deskTurn = 0) {
  return recommendations({
    width: 4, depth: 5, boxes, deskTurn, heights: { Bed: 1.1, Desk: 0.75, Wardrobe: 1.95 },
    route: walkingRoute(4, 5, boxes),
  })
}

test('clear layout keeps visible items and ignores hidden ones', () => {
  const Desk = { left: 1.3, right: 1.9, back: 1.1, front: 2.3 }
  assert.deepEqual(review({ Bed, Desk }).map(r => r.action), ['Keep', 'Keep'])
  assert.deepEqual(review({}), [])
})

test('suggest a narrower desk only when the trial restores access', () => {
  const Desk = Object.freeze({ left: 0.9, right: 1.5, back: -1, front: 0.2 })
  const [, result] = review(Object.freeze({ Bed, Desk }))
  assert.equal(result.action, 'Replace')
  assert.match(result.reason, /96 cm/)
  const smaller = { ...Desk, back: -0.88, front: 0.08 }
  assert.ok(walkingRoute(4, 5, { Bed, Desk: smaller }).length)
})

test('moving a rotated desk is preferred if narrowing it fails', () => {
  const Desk = { left: 0.7, right: 1.9, back: -1.45, front: -0.85 }
  assert.equal(review({ Bed, Desk }, 1)[1].action, 'Move')
})

test('the window tip identifies the wardrobe', () => {
  const Wardrobe = { left: -2, right: -1.4, back: 0, front: 1.2 }
  const [result] = review({ Wardrobe })
  assert.equal(result.action, 'Move')
  assert.match(result.reason, /window/)
})

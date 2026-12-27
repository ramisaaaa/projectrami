import test from 'node:test'
import assert from 'node:assert/strict'
import { windowPlacement, photoWindowDistance, placementIssues } from '../src/placementAdvice.js'

test('photo right maps to the back of the left wall, preserving corner margins', () => {
  assert.equal(photoWindowDistance(5, 0.7).toFixed(2), '1.50')
  assert.equal(photoWindowDistance(5, 0), 3.8)
  assert.equal(windowPlacement(2, 4).center, 1)
  assert.equal(windowPlacement(5).offset, 0)
})

test('window advice follows the position of the opening', () => {
  const room = { width: 4, depth: 5, boxes: { Wardrobe: { left: -2, right: -1.4, back: 1.2, front: 2.4 } }, heights: { Wardrobe: 1.95 } }
  assert.deepEqual(placementIssues(room), [])
  assert.equal(placementIssues({ ...room, windowDistance: 3.7 })[0][2], 'window')
})

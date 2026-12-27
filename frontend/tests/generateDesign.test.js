import test from 'node:test'
import assert from 'node:assert/strict'
import { generateDesign, generateDesigns } from '../src/generateDesign.js'
import { furniture } from '../src/furnitureDrag.js'
import { projectedBox, overlaps, doorZone } from '../src/collision.js'
import { walkingRoute } from '../src/walking.js'

test('empty bedroom gets the starter set when it fits', () => {
  assert.deepEqual(generateDesign(4, 5, []).included, ['Bed','Bedside table','Wardrobe','Desk'])
})

test('honours confirmed types and reports extra or unsupported pieces', () => {
  const items = ['desk', 'desk', 'couch'].map(name => ({ name }))
  const plan = generateDesign(4, 5, items)
  assert.deepEqual(plan.included, ['Bed', 'Desk'])
  assert.deepEqual(plan.skipped, ['desk', 'couch'])
})

test('rejects undersized rooms and preserves access across room sizes', () => {
  assert.equal(generateDesign(3, 3, []), null)
  for (const [w, d] of [[3.4, 2.3], [3.9, 3.4], [4, 5], [8, 8]]) {
    const plan = generateDesign(w, d, [])
    const boxes = {}
    for (const [name, position] of Object.entries(plan.positions)) {
      const piece = furniture[name]
      const box = projectedBox(piece, { position, scale: [1, 1, 1], rotation: [0, -piece.start * Math.PI / 2, 0] })
      assert.ok(!overlaps(box, doorZone(w, d)))
      assert.ok(!Object.values(boxes).some(other => overlaps(box, other)))
      boxes[name] = box
    }
    assert.ok(walkingRoute(w, d, boxes).length)
  }
})

test('alternatives are distinct, ranked and keep the same pieces and access', () => {
  const plans = generateDesigns(4, 5, [])
  assert.equal(plans.length, 3)
  assert.equal(new Set(plans.map(p => JSON.stringify(p.positions))).size, 3)
  for (const [i, plan] of plans.entries()) {
    assert.deepEqual(plan.included, plans[0].included)
    if (i) assert.ok(plan.score <= plans[i - 1].score)
    assert.ok(walkingRoute(4, 5, plan.boxes).length)
    const boxes = Object.values(plan.boxes)
    assert.ok(boxes.every((box, j) => !boxes.slice(j + 1).some(other => overlaps(box, other))))
  }
})

test('few placements never produce duplicate cards or impossible layouts', () => {
  assert.equal(generateDesigns(4, 5, [{name: 'bed'}]).length, 2)
  assert.deepEqual(generateDesigns(3, 3, []), [])
})

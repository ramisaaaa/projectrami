import test from 'node:test'
import assert from 'node:assert/strict'
import { placementAdvice } from '../src/placementAdvice.js'

const Bed = { left: -1.46, right: 0.16, back: -2.46, front: -0.34 }
const table = { left: -1.92, right: -1.52, back: -2.33, front: -1.95 }
const room = {
  width: 4, depth: 5, boxes: { Bed, 'Bedside table': table },
  heights: { Bed: 1.1, 'Bedside table': 0.55 }, route: [[1, 0]],
}

test('the initial bed and table need no adjustment', () => {
  assert.deepEqual(placementAdvice(room), [])
})

test('a table near the foot should move towards the pillows', () => {
  const boxes = { Bed, 'Bedside table': { ...table, back: -0.9, front: -0.5 } }
  assert.match(placementAdvice({ ...room, boxes })[0], /pillows/)
})

test('window checks the tall headboard in all four orientations', () => {
  const boxes = { Bed: { left: -2, right: -0.38, back: -1.8, front: 0.32 } }
  for (const bedTurn of [0, 1, 2, 3]) {
    const tips = placementAdvice({ ...room, boxes, bedTurn })
    assert.equal(tips.some(tip => tip.includes('window')), bedTurn === 2 || bedTurn === 3)
    assert.equal(tips.some(tip => tip.includes('headboard')), bedTurn !== 3)
  }
})

test('window warning follows edited height even without a bed', () => {
  const boxes = { Desk: { left: -2, right: -1.4, back: -0.6, front: 0.6 } }
  const tips = Desk => placementAdvice({ ...room, boxes, heights: { Desk }, route: null })
  assert.deepEqual(tips(0.75), [])
  assert.match(tips(0.95)[0], /window/)
})

test('door obstruction takes priority over a missing walking route', () => {
  assert.match(placementAdvice({ ...room, route: [] })[0], /60 cm/)
  const tips = placementAdvice({ ...room, route: [], obstruction: 'Desk' })
  assert.equal(tips.length, 1)
  assert.match(tips[0], /desk.*door/)
})

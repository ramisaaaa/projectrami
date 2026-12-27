import { canUndoMove, improveLayout } from '../src/improveLayout.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { layoutScore } from '../src/layoutScore.js'
import { walkingRoute } from '../src/walking.js'

const Bed = { left: -1.46, right: 0.16, back: -2.46, front: -0.34 }
const table = { left: -1.92, right: -1.52, back: -2.33, front: -1.95 }
const boxes = { Bed, 'Bedside table': table }
const room = {
  width: 4, depth: 5, boxes, heights: { Bed: 1.1, 'Bedside table': 0.55, Desk: 0.75 },
  route: walkingRoute(4, 5, boxes),
}

test('moving the table to the foot costs five points', () => {
  assert.equal(layoutScore(room).total, 100)
  const moved = { ...table, back: -0.9, front: -0.5 }
  assert.equal(layoutScore({ ...room, boxes: { Bed, 'Bedside table': moved } }).total, 95)
})

test('blocked door also prevents access', () => {
  assert.equal(layoutScore({ ...room, route: [] }).total, 70)
  assert.equal(layoutScore({ ...room, obstruction: 'Desk', route: [] }).total, 50)
})

test('overlap costs twenty points', () => {
  assert.equal(layoutScore({ ...room, boxes: { ...boxes, Desk: Bed } }).total, 80)
})

test('skip missing table and require a bed', () => {
  assert.equal(layoutScore({ ...room, boxes: {} }), null)
  const score = layoutScore({ ...room, boxes: { Bed }, route: [] })
  assert.equal(score.possible, 95)
  assert.equal(score.total, 68)
})

test('automatic move restores bedside placement without editing the original', () => {
  const moved = { ...table, back: -0.9, front: -0.5 }
  const current = { Bed, 'Bedside table': moved }
  function project(name, target) {
    const box = current[name]
    const position = [(box.left + box.right) / 2, 0, (box.back + box.front) / 2]
    if (!target || name === 'Bed') return { position, box }
    const [x, , z] = target
    return { position: target, box: { left: x - 0.2, right: x + 0.2, back: z - 0.2, front: z + 0.2 } }
  }
  const move = improveLayout({ ...room, boxes: current }, project)
  assert.equal(move.name, 'Bedside table')
  assert.equal(move.total, 100)
  assert.equal(moved.back, -0.9)
  assert.equal(improveLayout(room, project), null)
})

test('undo is available only for the unchanged automatic layout', () => {
  const after = { Bed: [0, 0, -1] }
  const snapshot = { before: {}, after, geometryKey: 'original' }
  assert.equal(canUndoMove(snapshot, after, 'original'), true)
  assert.equal(canUndoMove(snapshot, { Bed: [1, 0, -1] }, 'original'), false)
  assert.equal(canUndoMove(snapshot, after, 'resized'), false)
  assert.equal(canUndoMove(null, after, 'original'), false)
})

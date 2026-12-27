import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh } from 'three'
import { doorZone, footprint, slide, overlaps, projectedBox } from '../src/collision.js'

const box = { left: 0, right: 1, back: 0, front: 1 }
const right = { ...box, left: 2, right: 3 }

test('fast movement stops at the nearest edge while allowing sliding', () => {
  const far = { ...box, left: 5, right: 6 }
  assert.deepEqual(slide(box, [far, right], 10, 0.5), [1, 0.5])
  assert.deepEqual(slide(right, [box], -10, 0), [-1, 0])
})

test('touching edges allow parallel movement and moving away', () => {
  const neighbour = { ...box, left: 1, right: 2 }
  assert.deepEqual(slide(box, [neighbour], 1, 2), [0, 2])
  assert.deepEqual(slide(box, [neighbour], -1, 0), [-1, 0])
})

test('depth check uses the new horizontal position', () => {
  const ahead = { ...right, back: 2, front: 3 }
  assert.deepEqual(slide(box, [ahead], 2, 10), [2, 1])
  assert.deepEqual(slide(ahead, [box], -2, -10), [-2, -1])
})

test('rotated and resized child geometry changes the footprint', () => {
  const group = new Group()
  group.add(new Mesh(new BoxGeometry(2, 1, 1)))
  group.rotation.y = Math.PI / 2
  group.scale.x = 1.5
  const bounds = footprint(group)
  assert.ok(Math.abs(bounds.front - bounds.back - 3) < 1e-6)
  assert.ok(Math.abs(bounds.right - bounds.left - 1) < 1e-6)
})

import { furniture } from '../src/furnitureDrag.js'

function bed(width, turns = 0) {
  return projectedBox(furniture.Bed, {
    position: [-0.65, 0, -1.4],
    rotation: [0, -turns * Math.PI / 2, 0],
    scale: [width / 162, 1, 1],
  })
}

const table = projectedBox(furniture['Bedside table'], {
  position: [-1.72, 0, -2.15], rotation: [0, 0, 0], scale: [1, 1, 1],
})

test('both quarter turns of the default bed would hit the bedside table', () => {
  assert.equal(overlaps(bed(162), table), false)
  assert.equal(overlaps(bed(162, 1), table), true)
  assert.equal(overlaps(bed(162, 3), table), true)
})

test('a wider bed can touch the table but cannot extend past it', () => {
  assert.equal(overlaps(bed(174), table), false)
  assert.equal(overlaps(bed(175), table), true)
})

test('resetting a smaller bed can collide after a table moves closer', () => {
  const closer = { ...table, left: -1.8, right: -1.4 }
  assert.equal(overlaps(bed(140), closer), false)
  assert.equal(overlaps(bed(162), closer), true)
})

test('door zone follows the right edge and back wall', () => {
  for (const [width, depth] of [[2, 2], [4, 5], [8, 8]]) {
    const zone = doorZone(width, depth)
    assert.ok(Math.abs(zone.left - (width / 2 - 1.35)) < 1e-7)
    assert.equal(zone.back, -depth / 2)
    assert.equal(zone.front, zone.back + 1)
  }
})

test('fast drags stop at the door and can slide away', () => {
  const zone = doorZone(4, 5)
  const desk = { left: 0.7, right: 1.3, back: -1, front: 0.2 }
  assert.deepEqual(slide(desk, [zone], 0, -5), [0, -0.5])
  const edge = { ...desk, back: -1.5, front: -0.3 }
  assert.equal(overlaps(edge, zone), false)
  assert.deepEqual(slide(edge, [zone], -1, 0), [-1, 0])
})

test('the same desk can block the door after turning or growing', () => {
  const zone = doorZone(4, 5)
  const desk = (angle, scale) => projectedBox(furniture.Desk, {
    position: [0.25, 0, -1.8], rotation: [0, angle, 0], scale: [1, 1, scale],
  })
  assert.equal(overlaps(desk(Math.PI / 2, 1), zone), false)
  assert.equal(overlaps(desk(0, 1), zone), true)
  assert.equal(overlaps(desk(Math.PI / 2, 1.5), zone), true)
})

import { Box3, Matrix4, Vector3 } from 'three'

// Distance from the left corner. Leave 30 cm beside the 1 m opening.
export function doorCenter(width, distance) {
  return Math.max(0.8, Math.min(width - 0.8, distance ?? width - 0.85))
}

export function doorZone(width, depth, doorDistance) {
  const centre = doorCenter(width, doorDistance) - width / 2
  const back = -depth / 2
  return { left: centre - 0.5, right: centre + 0.5, back, front: back + 1 }
}

// Project a world-space bounding box onto the floor.
export function footprint(object) {
  const { min, max } = new Box3().setFromObject(object)
  return { left: min.x, right: max.x, back: min.z, front: max.z }
}

const epsilon = 1e-7

// Predict the footprint without moving the rendered furniture.
// Handles extend farther in front of the origin than the cabinet extends behind it.
export function projectedBox({ size, reach }, { position, rotation, scale }) {
  const halfWidth = size[0] / 200
  const box = new Box3(
    new Vector3(-halfWidth, 0, (reach - size[2]) / 100),
    new Vector3(halfWidth, size[1] / 100, reach / 100),
  )
  const transform = new Matrix4().makeRotationY(rotation[1])
  transform.scale(new Vector3(...scale))
  transform.setPosition(...position)
  const { min, max } = box.applyMatrix4(transform)
  return { left: min.x, right: max.x, back: min.z, front: max.z }
}

export function overlaps(a, b) {
  return a.left < b.right - epsilon && a.right > b.left + epsilon &&
    a.back < b.front - epsilon && a.front > b.back + epsilon
}

// Sweep one axis at a time. A blocked item can still slide along the other axis.
export function slide(box, obstacles, dx, dz) {
  for (const other of obstacles) {
    if (box.front <= other.back + epsilon || box.back >= other.front - epsilon) continue
    if (dx > 0 && box.right <= other.left + epsilon) dx = Math.min(dx, other.left - box.right)
    if (dx < 0 && box.left >= other.right - epsilon) dx = Math.max(dx, other.right - box.left)
  }

  for (const other of obstacles) {
    if (box.right + dx <= other.left + epsilon || box.left + dx >= other.right - epsilon) continue
    if (dz > 0 && box.front <= other.back + epsilon) dz = Math.min(dz, other.back - box.front)
    if (dz < 0 && box.back >= other.front - epsilon) dz = Math.max(dz, other.front - box.back)
  }
  return [dx, dz]
}

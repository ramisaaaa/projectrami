import { doorZone, overlaps } from './collision.js'

// Grid coordinates are in 10 cm steps. A walker extends 30 cm each way.
export function walkingRoute(width, depth, boxes, bedTurns = 0, doorDistance) {
  if (!boxes.Bed) return null
  const door = doorZone(width, depth, doorDistance)
  const obstacles = Object.values(boxes)
  if (obstacles.some(box => overlaps(box, door))) return []

  // Include the open panel and handle on the hinge side of the opening.
  obstacles.push({ ...door, right: door.left + 0.11, front: door.back + 0.92 })
  const columns = Math.round(width * 10) + 1
  const rows = Math.round(depth * 10) + 1
  const start = 3 * columns + Math.round((door.left + 0.5 + width / 2) * 10)
  const queue = [start]
  const parent = new Map([[start, null]])

  function point(id) {
    return [(id % columns) / 10 - width / 2, Math.floor(id / columns) / 10 - depth / 2]
  }

  // A queue explores all positions one step away before those two steps away.
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head]
    const [x, z] = point(id)
    const walker = { left: x - 0.3, right: x + 0.3, back: z - 0.3, front: z + 0.3 }
    if (obstacles.some(box => overlaps(walker, box))) continue

    if (besideBed(x, z, boxes.Bed, bedTurns)) {
      const path = []
      for (let step = id; step !== null; step = parent.get(step)) path.push(point(step))
      return path.reverse()
    }

    for (const next of [id + columns, id - 1, id + 1, id - columns]) {
      if (parent.has(next)) continue
      const col = next % columns
      const row = Math.floor(next / columns)
      if (col < 3 || col >= columns - 3 || row < 3 || row >= rows - 3) continue
      parent.set(next, id)
      queue.push(next)
    }
  }
  return []
}

function besideBed(x, z, bed, turns) {
  const alongX = x >= bed.left && x <= bed.right
  const alongZ = z >= bed.back && z <= bed.front
  // Clockwise order of edges, starting with the headboard before rotation.
  const gaps = [
    alongX ? bed.back - z : Infinity,
    alongZ ? x - bed.right : Infinity,
    alongX ? z - bed.front : Infinity,
    alongZ ? bed.left - x : Infinity,
  ]
  return gaps.some((gap, edge) => edge !== turns && gap >= 0 && gap <= 0.400001)
}

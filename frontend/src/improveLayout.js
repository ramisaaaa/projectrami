import { doorZone, overlaps } from './collision.js'
import { walkingRoute } from './walking.js'
import { layoutScore } from './layoutScore.js'

// Try the four walls, corners and spots beside the bed.
export function improveLayout(room, project) {
  const { width, depth, boxes, bedTurn } = room
  let best = layoutScore(room)?.total
  if (best == null || best === 100) return null
  const door = doorZone(width, depth, room.doorDistance)
  let move = null
  for (const name of Object.keys(boxes)) {
    const { position: [x, , z] } = project(name)
    const xs = [-width / 2, x, width / 2]
    const zs = [-depth / 2, z, depth / 2]
    if (name === 'Bedside table') {
      const bed = boxes.Bed
      const table = boxes[name]
      const dx = (table.right - table.left) / 2 + 0.06
      const dz = (table.front - table.back) / 2 + 0.06
      xs.push(bed.left - dx, bed.right + dx, bed.left + 0.3, bed.right - 0.3)
      zs.push(bed.back - dz, bed.front + dz, bed.back + 0.3, bed.front - 0.3)
    }
    for (const a of xs) for (const b of zs) {
      const { position, box } = project(name, [a, 0, b])
      if (overlaps(box, door)) continue
      if (Object.keys(boxes).some(key => key !== name && overlaps(box, boxes[key]))) continue
      const trial = { ...boxes, [name]: box }
      const obstruction = Object.keys(trial).find(key => overlaps(trial[key], door))
      const route = walkingRoute(width, depth, trial, bedTurn, room.doorDistance)
      if (room.route?.length && !route.length) continue
      const { total } = layoutScore({ ...room, boxes: trial, route, obstruction })
      if (total > best) {
        best = total
        move = { name, position, total }
        if (best === 100) return move
      }
    }
  }
  return move
}

// Manual edits replace the positions object, making the old snapshot stale.
export function canUndoMove(snapshot, positions, geometryKey) {
  return Boolean(snapshot && snapshot.after === positions && snapshot.geometryKey === geometryKey)
}

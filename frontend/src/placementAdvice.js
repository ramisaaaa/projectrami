import { overlaps } from './collision.js'

// Design preferences in metres, not building standards.
const wallGap = 0.15
const tableGap = 0.25
const nearHead = 0.6

export function windowSpan(depth) {
  return Math.min(1.8, depth - 0.6)
}

// The centred room runs from -depth/2 at the back to +depth/2 at the front.
export function windowPlacement(depth, distance) {
  const span = windowSpan(depth)
  const margin = span / 2 + 0.3
  const center = Math.max(margin, Math.min(depth - margin, distance ?? depth / 2))
  return { center, span, offset: center - depth / 2, margin }
}

export function photoWindowDistance(depth, x) {
  // Facing the left wall from inside, the back corner is on the right.
  return windowPlacement(depth, depth * (1 - x)).center
}

function headboard(bed, turn) {
  // The headboard occupies the last 6 cm of a 212 cm frame before scaling.
  const dx = (bed.right - bed.left) * 6 / 212
  const dz = (bed.front - bed.back) * 6 / 212
  return [
    { ...bed, front: bed.back + dz },
    { ...bed, left: bed.right - dx },
    { ...bed, back: bed.front - dz },
    { ...bed, right: bed.left + dx },
  ][turn]
}

function tableIsBesideHead(bed, table, turn) {
  // Measure along the bed from the headboard, then across it to either side.
  const x = (table.left + table.right) / 2
  const z = (table.back + table.front) / 2
  const fromHead = [z - bed.back, bed.right - x, bed.front - z, x - bed.left][turn]
  const gap = turn % 2 === 0
    ? Math.max(bed.left - table.right, table.left - bed.right)
    : Math.max(bed.back - table.front, table.back - bed.front)
  return fromHead >= 0 && fromHead <= nearHead && gap >= -1e-7 && gap <= tableGap + 1e-7
}

export function placementIssues({ width, depth, boxes, heights, windowDistance, bedTurn = 0, route, obstruction }) {
  const tips = []
  const bed = boxes.Bed
  const table = boxes['Bedside table']
  const { offset, span } = windowPlacement(depth, windowDistance)
  const windowArea = {
    left: -width / 2, right: -width / 2 + 0.5, back: offset - span / 2, front: offset + span / 2,
  }

  if (obstruction) {
    tips.push([obstruction, `Move the ${obstruction.toLowerCase()} out of the red square to clear the door.`, 'door'])
  } else if (bed && route?.length === 0) {
    tips.push([null, 'Open a 60 cm path from the door to a side or the foot of the bed.', 'path'])
  }

  for (const [name, box] of Object.entries(boxes)) {
    const tallPart = name === 'Bed' ? headboard(box, bedTurn) : box
    if (heights[name] > 0.85 && overlaps(tallPart, windowArea)) {
      tips.push([name, `Move the ${name.toLowerCase()} away from the window to let more light in.`, 'window'])
    }
  }

  if (bed) {
    // Only the back and left sides of this room have walls.
    const againstBack = bedTurn === 0 && bed.back + depth / 2 <= wallGap
    const againstLeft = bedTurn === 3 && bed.left + width / 2 <= wallGap
    if (!againstBack && !againstLeft) {
      tips.push(['Bed', 'Try placing the headboard within 15 cm of a solid section of the back or left wall.', 'headboard'])
    }
    if (table && !tableIsBesideHead(bed, table, bedTurn)) {
      tips.push(['Bedside table', 'Place the bedside table beside the pillows, within 25 cm of either side of the bed.', 'table'])
    }
  }
  return tips
}

export function placementAdvice(room) {
  return placementIssues(room).map(([, reason]) => reason)
}

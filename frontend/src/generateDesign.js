import { extras } from './decor.js'
import { furniture, keepInside } from './furnitureDrag.js'
import { doorZone, overlaps, projectedBox } from './collision.js'
import { walkingRoute } from './walking.js'
import { layoutScore } from './layoutScore.js'

export function generateDesigns(width, depth, items, windowDistance, doorDistance) {
  if (width < 3.4 || depth < 2.3) return []
  const names = ['Bed','Bedside table','Wardrobe','Desk']
  const requested = items.length ? items.map(item => item.name) : names.map(n => n.toLowerCase())
  const door = doorZone(width, depth, doorDistance)
  const left = -width / 2
  const back = -depth / 2
  const candidates = new Map()

  // Try headboard positions on both sides and both sides of the bed.
  for (const x of [0, left + 0.85, left + 1.35, -left - 0.85, -left - 1.35]) {
    for (const side of [-1, 1]) {
      for (const deskNearDoor of requested.includes('desk') ? [false, true] : [false]) {
        const positions = {}
        const boxes = {}
        const heights = {}
        function place(name, targets) {
          const piece = furniture[name]
          const scale = [1, 1, 1]
          for (const [a, b] of targets) {
            const position = keepInside(name, [a, 0, b], width, depth, piece.start, scale)
            const rotation = [0, -piece.start * Math.PI / 2, 0]
            const box = projectedBox(piece, { position, rotation, scale })
            if (overlaps(box, door) || Object.values(boxes).some(other => overlaps(box, other))) continue
            if (!walkingRoute(width, depth, { ...boxes, [name]: box }, 0, doorDistance).length) continue
            positions[name] = position
            boxes[name] = box
            heights[name] = piece.size[1] / 100
            return true
          }
          return false
        }
        if (!place('Bed', [[x, back + 1.1]])) continue
        if (width >= 3.9 && requested.includes('bedside table')) {
          place('Bedside table', [[x + side * 1.07, back + 0.35]])
        }
        if (depth >= 4.6 && requested.includes('wardrobe')) {
          place('Wardrobe', [[left + 0.36, -back - 0.65], [left + 0.36, back + 0.65]])
        }
        if (depth >= 3.4 && requested.includes('desk')) {
          const targets = [[-left - 0.35, -back - 0.65], [-left - 0.35, back + 1.7]]
          place('Desk', deskNearDoor ? targets.reverse() : targets)
        }
        for (const name of Object.keys(extras)) {
          if (!requested.includes(name.toLowerCase())) continue
          const targets=[]
          for (const z of [back+.34,-back-.38,0,back+1.5,-back-1.4])
            for(const a of [left+.38,-left-.38,0,left+1.4,-left-1.4]) targets.push([a,z])
          place(name,targets)
        }
        const route = walkingRoute(width, depth, boxes, 0, doorDistance)
        const score = layoutScore({ width, depth, boxes, heights, route, windowDistance }).total
        const included = Object.keys(positions)
        const rank = included.length * 101 + score
        // The same placement can arise from different starting choices.
        const key = JSON.stringify(positions, (_, value) =>
          typeof value === 'number' ? Math.round(value * 100) : value)
        if (candidates.has(key)) continue
        const skipped = [...requested]
        for (const name of included) {
          const index = skipped.indexOf(name.toLowerCase())
          if (index >= 0) skipped.splice(index, 1)
        }
        candidates.set(key, { positions, boxes, included, rank, score, skipped })
      }
    }
  }
  const ranked = [...candidates.values()].sort((a, b) => b.rank - a.rank)
  // Compare arrangements of the same pieces. Never drop a requested item for variety.
  return ranked.filter(plan => plan.included.join() === ranked[0].included.join()).slice(0, 3)
}

export function generateDesign(...args) {
  return generateDesigns(...args)[0] ?? null
}

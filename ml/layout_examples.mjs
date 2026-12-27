// Run from the project root with node ml/layout_examples.mjs
import { writeFileSync } from 'node:fs'
import { generateDesigns } from '../frontend/src/generateDesign.js'
import { walkingRoute } from '../frontend/src/walking.js'

const rows = []
for (let w = 39; w <= 64; w++) {
  for (let d = 46; d <= 65; d++) {
    const width = w / 10
    const depth = d / 10
    const door = (w + d) % 2 ? 0.85 : width - 0.85
    const window = depth / 2
    const plans = generateDesigns(width, depth, [], window, door)
    const tied = plans.filter(p => p.rank === plans[0].rank)
    if (tied.length < 2) continue
    for (const plan of tied) {
      const path = walkingRoute(width, depth, plan.boxes, 0, door)
      if (!path.length) throw Error('Expected accessible plan')
      rows.push({room: w + '-' + d, width, depth, door, window,
        positions: plan.positions, score: plan.score, steps: path.length - 1})
    }
  }
}
writeFileSync(new URL('layout_examples.json', import.meta.url), JSON.stringify(rows))
console.log(rows.length, 'candidates in', new Set(rows.map(row => row.room)).size, 'rooms')

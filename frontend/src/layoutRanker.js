import { doorCenter } from './collision.js'

// Keep this order identical to features() in ml/train_layout.py.
export function routeScore(positions, width, depth, doorDistance, weights) {
  const doorX = doorCenter(width, doorDistance) - width / 2
  const bedX = positions.Bed[0]
  const table = positions['Bedside table']
  const features = [
    Math.abs(doorX - bedX),
    Math.abs(bedX),
    table && (table[0] - bedX) * (doorX - bedX) > 0 ? 1 : 0,
    positions.Desk ? Math.abs(positions.Desk[2] + depth / 2) : 0,
  ]
  return features.reduce((sum, value, i) => sum + value * weights[i], 0)
}

export function rankLayouts(plans, width, depth, doorDistance, model) {
  const weights = model?.weights
  if (model?.version !== 1 || !Array.isArray(weights) ||
      weights.length !== 4 || !weights.every(Number.isFinite)) return plans

  // Only compare the top rule-score group, as in the training experiment.
  const tied = plans.filter(plan => plan.rank === plans[0].rank)
  if (tied.length < 2) return plans
  const score = plan => routeScore(plan.positions, width, depth, doorDistance, weights)
  tied.sort((a, b) => score(b) - score(a))
  return [{ ...tied[0], modelPick: true }, ...tied.slice(1), ...plans.slice(tied.length)]
}

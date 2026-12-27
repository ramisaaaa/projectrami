import { overlaps } from './collision.js'
import { placementIssues } from './placementAdvice.js'

// These weights express our design preferences. Each check earns all or none.
export function layoutScore(room) {
  const { boxes, obstruction, route } = room
  if (!boxes.Bed) return null

  const failed = new Set(placementIssues(room).map(([, , rule]) => rule))
  const pieces = Object.values(boxes)
  const collision = pieces.some((box, i) =>
    pieces.slice(i + 1).some(other => overlaps(box, other))
  )

  const checks = [
    { label: '60 cm path to bed', weight: 30, passed: !obstruction && route?.length > 0 },
    { label: 'Clear doorway', weight: 20, passed: !obstruction },
    { label: 'No furniture overlaps', weight: 20, passed: !collision },
    { label: 'Clear window', weight: 15, passed: !failed.has('window') },
    { label: 'Headboard near wall', weight: 10, passed: !failed.has('headboard') },
  ]
  if (boxes['Bedside table']) {
    checks.push({ label: 'Table beside pillows', weight: 5, passed: !failed.has('table') })
  }

  const possible = checks.reduce((sum, check) => sum + check.weight, 0)
  const earned = checks.reduce((sum, check) => sum + (check.passed ? check.weight : 0), 0)
  return { checks, earned, possible, total: Math.round(100 * earned / possible) }
}

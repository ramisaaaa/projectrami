import { placementIssues } from './placementAdvice.js'
import { walkingRoute } from './walking.js'
import { overlaps } from './collision.js'

const keepReasons = {
  Bed: 'The headboard is near a wall and the bed is reachable.',
  'Bedside table': 'The table is within reach of the pillows.',
  Wardrobe: 'The wardrobe clears the doorway and window.',
  Desk: 'The desk clears the doorway and window.',
}

// The desk starts sideways. Narrow its local width without moving its centre.
function smallerDesk(room) {
  const { boxes, deskTurn, width, depth, bedTurn } = room
  const [low, high] = deskTurn % 2 === 0 ? ['back', 'front'] : ['left', 'right']
  const desk = boxes.Desk
  const span = desk[high] - desk[low]
  const cm = Math.round(span * 100 * 0.8)
  if (cm < 60) return null
  const inset = (span - cm / 100) / 2
  const trial = { ...boxes, Desk: { ...desk, [low]: desk[low] + inset, [high]: desk[high] - inset } }
  return walkingRoute(width, depth, trial, bedTurn, room.doorDistance).length ? cm : null
}

export function recommendations(room) {
  const { boxes, obstruction, route } = room
  const issues = placementIssues(room)
  const names = Object.keys(boxes)
  const blocked = !obstruction && route?.length === 0
  let alternative = false
  const results = names.map(name => {
    const move = reason => ({ name, action: 'Move', reason })
    const issue = issues.find(([item]) => item === name)
    if (issue) return move(issue[1])
    const other = names.find(item => item !== name && overlaps(boxes[name], boxes[item]))
    if (other) return move('Leave space between this piece and the ' + other.toLowerCase() + '.')

    if (blocked && name !== 'Bed') {
      if (name === 'Desk') {
        const cm = smallerDesk(room)
        if (cm) {
          alternative = true
          return { name, action: 'Replace', reason: `A ${cm} cm wide desk here opens a 60 cm path to the bed. Try that width first.` }
        }
      }
      const trial = { ...boxes }
      delete trial[name]
      if (walkingRoute(room.width, room.depth, trial, room.bedTurn, room.doorDistance).length) {
        alternative = true
        return move('Removing this piece from the route restores a 60 cm path to the bed.')
      }
    }
    const reason = name === 'Bed' && !route?.length
      ? 'The headboard is near a wall. The entrance route still needs attention.'
      : keepReasons[name]
    return { name, action: 'Keep', reason }
  })
  if (blocked && !alternative) {
    const bed = results.find(item => item.name === 'Bed')
    if (bed?.action === 'Keep') {
      bed.action = 'Move'
      bed.reason = 'Try a different bed position to open a 60 cm path from the door.'
    }
  }
  return results
}

const finishes = {
  scandinavian: 'pale oak with a matte finish',
  minimalist: 'a plain, low-detail finish',
  industrial: 'dark wood with black steel details',
  modern: 'a smooth satin finish',
  boho: 'natural wood with woven details',
}

// Geometry checks take priority over shopping suggestions.
export function personalAdvice(checks, brief, style, dimensions, route) {
  if (!brief) return checks
  const { owned, requested, replace } = brief
  const results = checks.map(check => {
    const { name, action, reason } = check
    const key = name.toLowerCase()
    const existing = owned.includes(key)
    if (action === 'Move') return check
    if (action === 'Replace') return existing ? check : { name, action: 'Resize', reason }
    if (existing && !replace.includes(key)) return check
    if (!route?.length) return { name, action: 'Review', reason: 'Clear the path to the bed before choosing a size.' }
    const [width, height, depth] = dimensions(name)
    return {
      name, action: existing ? 'Replace' : 'Purchase',
      reason: `${existing ? 'You requested a replacement.' : 'This piece is new to your room.'} The plan uses ${width} × ${depth} cm of floor space and a height of ${height} cm. Try ${finishes[style]}.`,
    }
  })
  for (const key of new Set([...owned, ...requested])) {
    const name = key[0].toUpperCase() + key.slice(1)
    if (!requested.includes(key)) {
      results.push({ name, action: 'Remove', reason: 'You asked to leave this out of the design.' })
    } else if (!checks.some(check => check.name === name)) {
      results.push({ name, action: 'Review', reason: 'No 3D placement was found. Check the available space and supported furniture types.' })
    }
  }
  return results
}

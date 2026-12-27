import assert from 'node:assert/strict'
import test from 'node:test'
import { interpret } from '../src/instructions.js'
import { personalAdvice } from '../src/recommendations.js'

const dimensions = () => [120, 75, 60]
const route = [[0, 0]]
const checks = ['Bed', 'Desk', 'Wardrobe'].map(name => ({ name, action: 'Keep' }))
const inventory = ['bed', 'wardrobe', 'bedside table', 'chair'].map(name => ({ name }))

test('recommendations reflect ownership, exclusions, replacements and unsupported types', () => {
  const { brief } = interpret(inventory, 'Keep my bed, add a desk, remove the nightstand and replace the wardrobe', 'scandinavian')
  const results = personalAdvice(checks, brief, 'scandinavian', dimensions, route)
  assert.deepEqual(results.map(item => item.action), ['Keep', 'Purchase', 'Replace', 'Remove', 'Review'])
  assert.match(results[1].reason, /120 × 60 cm/)
  assert.match(results[1].reason, /pale oak/)
})

test('a missing route or placement issue overrides a shopping suggestion', () => {
  const { brief } = interpret([], '', 'modern')
  const blocked = personalAdvice(checks, brief, 'modern', dimensions, [])
  assert.ok(blocked.every(item => item.action === 'Review'))
  const move = { name: 'Bed', action: 'Move', reason: 'Door blocked' }
  assert.deepEqual(personalAdvice([move], brief, 'modern', dimensions, [])[0], move)
})

test('removing an item from an empty room does not suggest disposing of it', () => {
  const { brief } = interpret([], 'Remove the desk', 'modern')
  const results = personalAdvice([checks[0]], brief, 'modern', dimensions, route)
  assert.ok(!results.some(item => item.name === 'Desk'))
})

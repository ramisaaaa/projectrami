import test from 'node:test'
import assert from 'node:assert/strict'
import { designColours } from '../src/designPipeline.js'
import { interpret } from '../src/instructions.js'
import { generateDesign } from '../src/generateDesign.js'

const photo = { walls: '#ffffff', wood: '#888888', bedding: '#eeeeee', accent: '#333333' }
const references = { matches: [{ palette: photo }, { palette: {} }] }

test('apply the first reference alongside the requested furniture', () => {
  const request = interpret([{ name: 'bed' }], 'Add a desk', 'modern')
  const plan = generateDesign(4, 5, request.items)
  assert.deepEqual(plan.included, ['Bed', 'Desk'])
  assert.equal(designColours(false, request.paletteId, references).photo, photo)
})

test('manual colours take priority over instructions and automatic colours', () => {
  const { paletteId } = interpret([], 'Use muted pink and blue', 'scandinavian')
  assert.equal(designColours(false, paletteId, references).preset, 'rose-sky')
  const locked = designColours(true, paletteId, references)
  assert.equal(locked.preset, undefined)
  assert.equal(locked.photo, undefined)
})

test('missing matches or failed search leave current colours unchanged', () => {
  for (const result of [{ matches: [] }, { error: 'offline' }, null]) {
    const choice = designColours(false, undefined, result)
    assert.equal(choice.preset, undefined)
    assert.equal(choice.photo, undefined)
  }
})

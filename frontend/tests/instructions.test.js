import test from 'node:test'
import assert from 'node:assert/strict'
import { interpret } from '../src/instructions.js'
import { generateDesign } from '../src/generateDesign.js'

test('apply a compound brief to a furnished bedroom', () => {
  const items = [{ name: 'bed' }, { name: 'wardrobe' }]
  const request = interpret(items, 'Keep my existing bed, remove the wardrobe, add a study desk and use muted pink and blue colours.', 'scandinavian')
  assert.deepEqual(generateDesign(4, 5, request.items).included, ['Bed', 'Desk'])
  assert.equal(request.paletteId, 'rose-sky')
  assert.equal(items.length, 2)
})

test('removing the only item does not trigger the starter set', () => {
  const request = interpret([{ name: 'wardrobe' }], 'Remove the wardrobe', 'modern')
  assert.deepEqual(request.items, [{ name: 'bed' }])
})

test('empty room exclusions and unsupported instructions stay visible', () => {
  const request = interpret([], "Remove the desk. Don't remove my wardrobe. Use pink and blue. Remove my bed.", 'modern')
  assert.deepEqual(request.items.map(item => item.name), ['bed', 'bedside table', 'wardrobe'])
  assert.equal(request.paletteId, undefined)
  assert.equal(request.notes.filter(note => note.startsWith('Not applied')).length, 3)
})

test('window request adds the desk and flags the missing placement support', () => {
  const request = interpret([{ name: 'bed' }], 'Add a desk by the window', 'boho')
  assert.equal(request.items[1].name, 'desk')
  assert.match(request.notes[1], /not supported/)
})

test('side table is a bedside table', () => {
  const result = interpret([{ name: 'bed' }], 'Add a side table.', 'modern')
  assert.deepEqual(result.brief.requested, ['bed', 'bedside table'])
})

test('photo mode recognises additions and a move in a compound request',()=>{
  const result=interpret([{name:'bed'}],'Change the position of bed. Add a wooden desk and a side table.', 'modern', true)
  assert.deepEqual(result.brief.requested,['bed','desk','bedside table'])
  assert.equal(result.notes.some(note=>note.startsWith('Not applied')),false)
})

test('an automatically furnished empty room keeps the selected theme’s starting pieces',()=>{
  const plan=interpret([], 'Add a plant', 'minimalist', true, ['Bed','Bedside table'])
  assert.deepEqual(plan.brief.requested,['bed','bedside table','plant'])
  assert.deepEqual(plan.brief.owned,[])
})

import { checkIntents } from '../src/intentChecks.js'

test('reading nook and workspace are separate needs',()=>{
  const actions=checkIntents('I would love a cozy reading nook and somewhere to study',['add chair','add floor lamp','add bookshelf'])
  assert.deepEqual(actions,['add chair','add floor lamp','add desk'])
})
test('user exclusions and requests to retain items outrank a model prediction',()=>{
  const actions=checkIntents('I need storage for books and greenery, no wardrobe please',['add bookshelf'])
  assert.deepEqual(actions,['add bookshelf','add plant','remove wardrobe'])
  assert.deepEqual(checkIntents("Don't remove my bed, replace the desk",['remove bed','replace desk']),['keep bed','replace desk'])
})

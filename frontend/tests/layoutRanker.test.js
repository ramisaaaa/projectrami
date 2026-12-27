import test from 'node:test'
import assert from 'node:assert/strict'
import { generateDesigns } from '../src/generateDesign.js'
import { rankLayouts } from '../src/layoutRanker.js'
import model from '../public/layout-ranker.json' with { type: 'json' }

const plans = generateDesigns(4, 5, [])
test('model breaks a tie without changing candidate positions or rule scores', () => {
  const original = structuredClone(plans)
  const ranked = rankLayouts(plans, 4, 5, undefined, model)
  assert.ok(ranked[0].modelPick)
  assert.equal(ranked[0].positions, plans[1].positions)
  assert.deepEqual(plans, original)
  assert.deepEqual(ranked.map(p => p.rank), plans.map(p => p.rank))
  assert.deepEqual(new Set(ranked.map(p => p.positions)), new Set(plans.map(p => p.positions)))
})

test('a unique rule winner, no options or unavailable weights preserve rule order', () => {
  const clear = [{ ...plans[0], rank: plans[0].rank + 1 }, ...plans.slice(1)]
  assert.equal(rankLayouts(clear, 4, 5, undefined, model), clear)
  assert.deepEqual(rankLayouts([], 4, 5, undefined, model), [])
  for (const invalid of [null, {}, { version: 1, weights: [1, 2, 3, NaN] }]) {
    assert.equal(rankLayouts(plans, 4, 5, undefined, invalid), plans)
  }
})

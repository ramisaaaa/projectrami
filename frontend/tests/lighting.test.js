import test from 'node:test'
import assert from 'node:assert/strict'
import { themes } from '../src/themes.js'
import { lightFor, lightingPresets } from '../src/lighting.js'

test('Auto follows the style and manual lighting stays fixed', () => {
  const expected = { scandinavian: 'warm', boho: 'warm', industrial: 'cool', modern: 'neutral', minimalist: 'neutral' }
  for (const style of Object.keys(themes)) {
    assert.equal(lightFor(style, 'auto'), lightingPresets[expected[style]])
    for (const [mode, preset] of Object.entries(lightingPresets)) {
      assert.equal(lightFor(style, mode), preset)
    }
  }
})

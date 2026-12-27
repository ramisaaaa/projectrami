import test from 'node:test'
import assert from 'node:assert/strict'
import { finishFor, tileUV, makeTile, finishes } from '../src/finishes.js'
import { themes } from '../src/themes.js'

test('Auto follows style, overrides stick, and other walls stay painted', () => {
  for (const style of Object.keys(themes)) {
    assert.ok(Object.hasOwn(finishes, finishFor(style, 'auto', 'back', 'back')))
    assert.equal(finishFor(style, 'auto', 'left', 'back'), 'paint')
    for (const wall of ['left', 'back']) assert.equal(finishFor(style, 'arches', 'both', wall), 'arches')
  }
})

test('adjoining sections share horizontal and vertical texture coordinates', () => {
  const a = tileUV([-1, 1, 0], [2, 2, 0.12], false)
  const b = tileUV([0.5, 1, 0], [1, 2, 0.12], false)
  assert.equal(a.offset[0] + a.repeat[0], b.offset[0])
  const c = tileUV([0, 0.5, 1], [0.12, 1, 2], true)
  const d = tileUV([0, 1.5, -1], [0.12, 1, 2], true)
  assert.equal(c.offset[0] + c.repeat[0], d.offset[0])
  assert.equal(c.offset[1] + c.repeat[1], d.offset[1])
})

test('each generated finish has a visible pattern', () => {
  for (const kind of ['sprigs', 'arches', 'concrete', 'lines']) {
    const [pixels] = makeTile(kind, themes.scandinavian.palette)
    assert.ok(pixels.some((v,i) => v !== pixels[i % 4]))
  }
})

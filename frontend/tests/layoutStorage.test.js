import { themes, paletteFor } from '../src/themes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadLayout, saveLayout } from '../src/layoutStorage.js'

function browser(t, initial = null) {
  const data = new Map()
  t.after(() => { delete globalThis.window })
  globalThis.window = {localStorage: {
    getItem: key => data.get(key) ?? initial,
    setItem: (key, value) => data.set(key, value),
  }}
}

test('restores dimensions and all furniture changes after a reload', t => {
  browser(t)
  const original = loadLayout().layout
  const edited = {finish: 'arches', wall: 'left', lighting: 'cool', style: 'boho', paletteId: 'jungle', width: 4.5, height: 2.6, depth: 6, positions: {Bed: [1,0,1]},
    sizes: {Desk: [140,80,65]}, turns: {Wardrobe: 3}}
  assert.equal(saveLayout(edited).saved, true)
  assert.deepEqual(loadLayout().layout, edited)
  saveLayout(original)
  assert.deepEqual(loadLayout().layout, original)
})

test('malformed JSON falls back to defaults', t => {
  browser(t, '{')
  assert.equal(loadLayout().layout.width, 4)
  assert.match(loadLayout().status, /Could not load/)
})

test('invalid furniture state is rejected', t => {
  browser(t)
  const layout = loadLayout().layout
  for (const changes of [{width: 10}, {sizes: {Bed: [0,1,2]}}, {turns: {Desk: 8}}, {positions: {Desk:[1,3,0]}}]) {
    saveLayout({...layout, ...changes})
    assert.match(loadLayout().status, /Could not load/)
  }
})

test('unavailable storage does not crash the editor', () => {
  assert.equal(saveLayout({}).saved, false)
  assert.equal(loadLayout().layout.depth, 5)
})

test('old and unknown styles retain furniture with a Scandinavian fallback', t => {
  browser(t)
  const layout = { ...loadLayout().layout, positions: { Desk: [1, 0, 1] } }
  for (const style of [undefined, 'unknown', 'constructor']) {
    saveLayout({ ...layout, style })
    assert.deepEqual(loadLayout().layout, layout)
  }
})

test('all palettes restore with their style and four material colours', t => {
  browser(t)
  const layout = loadLayout().layout
  for (const [style, theme] of Object.entries(themes)) {
    for (const { id, colors } of theme.palettes) {
      saveLayout({ ...layout, style, paletteId: id })
      const restored = loadLayout().layout
      assert.equal(restored.paletteId, id)
      assert.deepEqual(paletteFor(restored.style, restored.paletteId), colors)
      for (const role of ['walls', 'wood', 'accent', 'bedding']) {
        assert.match(colors[role], /^#[0-9a-f]{6}$/i)
      }
    }
  }
})

test('old layouts and mismatched palettes get the first palette of their style', t => {
  browser(t)
  for (const paletteId of [undefined, 'rose-sky']) {
    saveLayout({ ...loadLayout().layout, style: 'modern', paletteId })
    assert.equal(loadLayout().layout.paletteId, 'teal-brass')
  }
})

test('legacy and unknown lighting choices default to Auto', t => {
  browser(t)
  for (const lighting of [undefined, 'invalid', 'constructor']) {
    saveLayout({ ...loadLayout().layout, lighting })
    assert.equal(loadLayout().layout.lighting, 'auto')
  }
})

test('missing or invalid wall settings restore Auto on the back wall', t => {
  browser(t)
  const original = loadLayout().layout
  for (const finish of [undefined, 'invalid']) {
    saveLayout({ ...original, finish, wall: finish })
    assert.deepEqual(loadLayout().layout, original)
  }
})

test('generated furniture selection survives reload', t => {
  browser(t)
  const included = ['Bed', 'Desk']
  saveLayout({ ...loadLayout().layout, included })
  assert.deepEqual(loadLayout().layout.included, included)
})

test('photo palette survives reload and invalid colours fall back to a preset', t => {
  browser(t)
  const photoPalette = { walls: '#fffafa', bedding: '#dfb0ac', wood: '#a48765', accent: '#365565' }
  const layout = { ...loadLayout().layout, paletteId: 'photo', photoPalette }
  saveLayout(layout)
  assert.deepEqual(loadLayout().layout, layout)
  saveLayout({ ...layout, photoPalette: { ...photoPalette, walls: 'bad' } })
  const restored = loadLayout().layout
  assert.equal(restored.paletteId, themes.scandinavian.palettes[0].id)
  assert.equal(restored.photoPalette, undefined)
})

test('generated recommendations retain furniture names after reload', t => {
  browser(t)
  const brief = { owned: ['bed'], requested: ['bed', 'desk'], replace: [] }
  saveLayout({ ...loadLayout().layout, brief })
  assert.deepEqual(loadLayout().layout.brief, brief)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Mesh, PerspectiveCamera } from 'three'
import { pixels, captureRoom } from '../src/captureRoom.js'

test('colour and depth use the same top row and nearer pixels stay brighter', () => {
  const gl = {
    getRenderTarget: () => null, setRenderTarget() {}, render() {},
    readRenderTargetPixels(target, x, y, w, h, data) {
      data.set([10,20,30,255, 100,90,80,255])
    },
  }
  assert.deepEqual([...pixels(gl, {}, {}, 1, 2, false)], [100,90,80,255,10,20,30,255])
  assert.deepEqual([...pixels(gl, {}, {}, 1, 2, true)], [255,255,255,255,32,32,32,255])
})

test('a failed capture restores editor markers and temporary surfaces', () => {
  const scene = new Scene()
  const marker = new Mesh()
  marker.userData.editorOnly = true
  scene.add(marker)
  const gl = { getRenderTarget: () => null, setRenderTarget() {}, render() { throw Error('lost context') } }
  assert.throws(() => captureRoom({ gl, scene, camera: new PerspectiveCamera() },
    { width: 4, height: 3, depth: 5, walls: 'white' }, true), /lost context/)
  assert.equal(marker.visible, true)
  assert.equal(scene.children.length, 1)
  assert.equal(scene.background, null)
})

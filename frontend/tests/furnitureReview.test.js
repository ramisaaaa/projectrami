import test from 'node:test'
import assert from 'node:assert/strict'
import { canReuseFit, updateReview } from '../src/furnitureReview.js'

const start = furniture => updateReview(null, { type: 'start', result: { furniture } })

test('correcting a label keeps the box and clears the old prediction score', () => {
  const item = { name: 'chair', box: [2, 4, 30, 50], score: 0.8 }
  const confirmed = updateReview(start([item]), { type: 'confirm' })
  const edited = updateReview(confirmed, { type: 'rename', index: 0, name: 'desk' })
  assert.deepEqual(edited.furniture, [{ ...item, name: 'desk', score: null }])
  assert.equal(edited.confirmed, false)
  assert.equal(item.name, 'chair')
})

test('no detections or removing the last item still requires confirmation', () => {
  assert.equal(start(null).confirmed, false)
  assert.equal(start([]).confirmed, false)
  const empty = updateReview(start([{ name: 'bed' }]), { type: 'remove', index: 0 })
  assert.equal(empty.confirmed, false)
  assert.deepEqual(empty.furniture, [])
  const confirmed = updateReview(empty, { type: 'confirm' })
  assert.equal(confirmed.confirmed, true)
  const added = updateReview(confirmed, { type: 'add', name: 'wardrobe' })
  assert.deepEqual(added.furniture, [{ name: 'wardrobe' }])
  assert.equal(added.confirmed, false)
  assert.equal(updateReview(added, { type: 'reset' }), null)
})

test('rebuilding for new dimensions keeps confirmed corrections, including an empty list', () => {
  const result = { scene: {}, furniture: [{name:'chair'}], width:4, depth:5, height:2.7 }
  assert.equal(canReuseFit(result,result),true)
  assert.equal(canReuseFit(result,{...result,depth:6}),false)
  const renamed = updateReview(start(result.furniture),{type:'rename',index:0,name:'desk'})
  const confirmed = updateReview(renamed,{type:'confirm'})
  const rebuilt = updateReview(confirmed,{type:'fit',result})
  assert.equal(rebuilt.furniture[0].name,'desk')
  assert.equal(rebuilt.confirmed,true)
  assert.deepEqual(updateReview(start([]),{type:'fit',result}).furniture,[])
})

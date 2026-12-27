import test from 'node:test'
import assert from 'node:assert/strict'
import {preferences} from '../src/preferences.js'
import {interpret} from '../src/instructions.js'
import {accents,selections} from '../src/styling.js'
import {themes} from '../src/themes.js'
import {describeLayout} from '../src/renderBrief.js'

const scene={width:4,depth:5,height:2.7,style:'scandinavian',colors:themes.scandinavian.palette,
  boxes:{Bed:{back:-2.45}},heights:{Bed:1.1},placement:()=>({position:[.6,0,0],rotation:[0,Math.PI/2,0],scale:[1,1,1]})}

test('request keeps separate preferences for light, colour and exclusions',()=>{
  const p=preferences('I want warm lighting, blue cushions and sage curtains but no mirrors or wall art.')
  assert.equal(p.lighting,'warm')
  assert.deepEqual(p.accents,{curtains:true,cushions:true,art:false,mirror:false})
  const styling=accents({...scene,enabled:selections(scene.style,p.accents,true),tones:p.colors})
  const prompt=describeLayout(['Bed'],{styling})
  assert.match(prompt,/sage pleated curtains/)
  assert.match(prompt,/blue accent cushions/)
  assert.doesNotMatch(prompt,/mirror|abstract art/)
})
test('decor and furniture commands can share a sentence',()=>{
  const p=interpret([{name:'bed'}],'Add a desk by the window and curtains. Keep my bed. No artwork.','modern',true)
  assert.deepEqual(p.brief.requested,['bed','desk'])
  assert.deepEqual(p.decor.accents,{curtains:true,art:false})
  assert.ok(!p.notes.some(note=>note.startsWith('Not applied')))
})
test('wall hangings avoid openings and absent tables have no floating objects',()=>{
  const objects=accents({...scene,holes:{door:{wall:'back',offset:0,span:4}},enabled:['art','mirror','curtains','objects']})
  assert.deepEqual(objects,[])
})
test('cushions track bed position and rotation',()=>{
  const cushions=accents({...scene,enabled:['cushions']})
  assert.equal(cushions.length,2)
  assert.ok(cushions.every(item=>Math.abs(item.position[0]-.16)<.001))
  assert.ok(cushions[0].position[2]>0)
})
test('each theme has its own defaults, manual edits override them',()=>{
  assert.equal(new Set(Object.keys(themes).map(style=>selections(style,{},true).join())).size,5)
  assert.deepEqual(selections('modern',{mirror:false},false),[])
})

import {checkIntents} from '../src/intentChecks.js'
test('mixed reading request drops unrelated replacement predictions',()=>{
  const text='Keep my bed, give me a reading nook with warm lighting, blue cushions and sage curtains but no wardrobe or mirror.'
  const actions=checkIntents(text,['keep bed','add chair','add floor lamp','remove wardrobe','replace rug','replace runner','replace wallpaper','replace striped wallpaper','replace woven rug','replace ottoman','replace sideboard'])
  assert.deepEqual(actions,['keep bed','add chair','add floor lamp','remove wardrobe'])
  const plan=interpret([{name:'bed'},{name:'wardrobe'}],[...actions,text].join('. '),'scandinavian',true)
  assert.deepEqual(plan.brief.requested,['bed','chair','floor lamp'])
  assert.equal(plan.decor.accents.mirror,false)
  assert.equal(plan.decor.lighting,'warm')
})

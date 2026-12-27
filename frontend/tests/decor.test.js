import test from 'node:test'
import assert from 'node:assert/strict'
import {interpret} from '../src/instructions.js'
import {extras,parts} from '../src/decor.js'
import {generateDesign} from '../src/generateDesign.js'
import {fitFurniture} from '../src/photoScene.js'
import {softwareView} from '../src/softwareView.js'

const room={width:4,depth:5,height:2.7,style:'modern'}
const scene={aspect:1.5,pose:{x:0,z:.41,eye:1.5,yaw:0,down:8,fov:62},regions:{},items:[],pixels:[600,400]}
const colors={wood:'#b29670',accent:'#a3b5c2',walls:'#ffeedd',bedding:'#775566'}

test('compound design request separates decor from solid furniture',()=>{
  const request=interpret([{name:'bed'}],'Add a chair, a floor lamp and a rug. Use striped wallpaper on the left wall.','modern',true)
  assert.deepEqual(request.brief.requested,['bed','chair','floor lamp'])
  assert.deepEqual(request.decor,{rug:'woven',finish:'lines',wall:'left'})
  assert.deepEqual(interpret([],'Remove wallpaper. Remove the rug.','modern').decor,{finish:'paint',rug:'none'})
})
for(const name of Object.keys(extras)) test(name+' fits in both modes and stays inside declared bounds',()=>{
  const plan=generateDesign(4,5,[{name:name.toLowerCase()}])
  assert.ok(plan.included.includes(name))
  assert.deepEqual(fitFurniture(room,scene,[name]).included,[name])
  const blocks=parts(name,colors)
  assert.ok(blocks.length)
  for(const {position,size} of blocks) size.forEach((span,i)=>{
    const extent=i===1?position[i]+span/2:2*Math.abs(position[i])+span
    assert.ok(extent<=extras[name][i]/100+.00001)
  })
})
test('CPU fallback keeps rug and chosen wall masks distinct',()=>{
  const view=softwareView({...room,rug:'woven',wallpaper:'lines',wallTarget:'back'},scene,
    {Rug:{position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}},colors,true)
  assert.ok(view.silhouette.includes(96))
  assert.ok(view.silhouette.includes(48))
})

test('automatic additions avoid visibly protected regions before rendering',()=>{
  const blocked={...scene,regions:{bed:[0,0,1,1]}}
  const fixed={positions:{},included:[],sizes:{},turns:{}}
  assert.deepEqual(fitFurniture(room,blocked,['Plant'],{},'',{fixed}).skipped,['Plant'])
})

test('removing a list of pieces does not add the second one back',()=>{
  const request=interpret([{name:'bed'},{name:'chair'},{name:'bench'}],'Remove the chair and the bench. Remove wallpaper and rug.','modern',true)
  assert.deepEqual(request.brief.requested,['bed'])
  assert.deepEqual(request.decor,{finish:'paint',rug:'none'})
})

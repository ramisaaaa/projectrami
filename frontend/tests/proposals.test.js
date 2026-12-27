import test from 'node:test'
import assert from 'node:assert/strict'
import { photoPlans, proposals } from '../src/proposals.js'
import { themes } from '../src/themes.js'
import { themedPieces } from '../src/placementModel.js'
import { overlaps } from '../src/collision.js'

const sample={aspect:4/3,items:[],regions:{window:[.016,.15,.193,.625]},pixels:[1448,1086],
  pose:{x:-.0135,z:.4674,eye:1.3183,yaw:1.283,down:1.0193,fov:73.1943}}
for(const style of Object.keys(themes))test(style+' offers three separate layouts in the empty sample',()=>{
  const room={width:4,height:2.7,depth:5,style}
  const names=themedPieces(style)
  const layouts=photoPlans(room,sample,names,[])
  assert.equal(new Set(layouts.map(p=>JSON.stringify(p.positions))).size,3)
  for(const layout of layouts){
    assert.deepEqual(layout.included,names)
    const boxes=Object.values(layout.boxes)
    boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>assert.equal(overlaps(a,b),false)))
  }
  const {palettes}=themes[style]
  const options=proposals(layouts,room,palettes,palettes[0].id,false,'auto','auto')
  assert.equal(new Set(options.map(p=>p.paletteId)).size,3)
  const fixed=proposals(layouts.slice(0,1),room,palettes,'photo',true,'auto','auto')
  assert.ok(fixed.every(p=>p.paletteId==='photo'&&p.positions===layouts[0].positions))
})

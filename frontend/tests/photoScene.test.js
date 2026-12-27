import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {fitFurniture,photoCamera,openings,uniqueItems,clearance} from '../src/photoScene.js'
import {furniture} from '../src/furnitureDrag.js'
import {overlaps,projectedBox} from '../src/collision.js'

const room = {width:4, depth:5, height:2.7}
const scene = {aspect:1.5, pose:{x:0,z:.41,eye:1.5,yaw:0,down:8,fov:62},
  regions:{door:[.59,.35,.74,.7]},items:[],pixels:[600,400]}

test('camera tilt and pan keep optical axis at image centre',()=>{
  const camera = photoCamera(room,{...scene,pose:{...scene.pose,yaw:35}})
  const forward = camera.getWorldDirection(new Vector3())
  assert.ok(forward.x>0 && forward.y<0)
  const p = camera.position.clone().add(forward).project(camera)
  assert.ok(Math.hypot(p.x,p.y)<1e-6)
})
test('duplicate detections collapse, different types survive',()=>{
  const a={name:'bed',box:[5,5,80,80]}
  assert.equal(uniqueItems([a,{...a,box:[6,6,79,79]},{...a,name:'desk'}]).length,2)
})
test('a corrected opening constrains projected furniture',()=>{
  const match = {...scene,corrections:{door:{wall:'right',offset:0,span:1}}}
  const door = openings(room,match).door
  assert.equal(door.wall,'right')
  const plan = fitFurniture(room,match,['Bed','Desk'])
  const boxes = [clearance(door)]
  assert.equal(plan.included.length,2)
  for(const name of plan.included) {
    const piece = furniture[name]
    const box = projectedBox(piece,{position:plan.positions[name],scale:[1,1,1],
      rotation:[0,-(plan.turns[name]+piece.start)*Math.PI/2,0]})
    assert.ok(boxes.every(b=>!overlaps(box,b)))
    boxes.push(box)
  }
})
test('a detected bed on the left projects farther left than one on the right',()=>{
  const locate = x=>fitFurniture(room,{...scene,regions:{},items:[{name:'bed',box:[x,120,x+180,285]}]},['Bed']).positions.Bed[0]
  assert.ok(locate(50)<locate(370))
})

import {softwareView} from '../src/softwareView.js'

test('fallback keeps fixed camera, moves the mask with the desk and isolates additions',()=>{
  const colors={wood:'#907865',walls:'#f6f5ef',bedding:'#dedeee',accent:'#eaabbc'}
  const match={...scene,items:[{name:'bed',box:[0,100,200,300]}]}
  const part=x=>({position:[x,0,-1.2],rotation:[0,0,0],scale:[1,1,1]})
  function meanX(x){
    const frame=softwareView(room,match,{Bed:part(0),Desk:part(x)},colors,true)
    let total=0,count=0
    for(let i=0;i<frame.silhouette.length;i+=4) {
      if(frame.silhouette[i]===255){total+=(i/4)%frame.width;count++}
    }
    assert.ok(count>0)
    return total/count
  }
  assert.ok(meanX(-1.4)<meanX(1.4))
})

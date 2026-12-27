import test from 'node:test'
import assert from 'node:assert/strict'
import {fitFurniture} from '../src/photoScene.js'
import {themedPieces, placementPenalty, fitsOutline} from '../src/placementModel.js'

const scene={items:[],regions:{},pixels:[600,400],aspect:1.5,pose:{x:0,z:.45,eye:1.5,yaw:0,down:9,fov:60}}
const room={width:4,depth:5,height:2.7,style:'scandinavian'}
const full=[[0,0],[1,0],[1,1],[0,1]]
const left=[[0,.2],[.45,.2],[.45,.95],[0,.95]]
const empty={positions:{},sizes:{},turns:{},included:[]}
const place=(name,fixed,outline)=>fitFurniture(room,scene,[name],{},'',{fixed,outline})

test('photograph distributions affect placement and automatic empty-room plans',()=>{
  const view=[.1,.3,.6,.8]
  assert.notEqual(placementPenalty('boho','Bed',view),placementPenalty('modern','Bed',view))
  assert.notDeepEqual(themedPieces('boho'),themedPieces('modern'))
  for (const style of ['industrial','scandinavian','minimalist','modern','boho']) {
    const plan=fitFurniture({...room,style},scene,themedPieces(style))
    assert.ok(plan.included.includes('Bed'))
    assert.ok(plan.included.length>1)
  }
})

test('manual outline constrains the location and rejects a tiny shape',()=>{
  const plan=place('Bedside table',empty,left)
  assert.ok(plan.positions['Bedside table'][0]<0)
  assert.equal(fitsOutline([.1,.3,.6,.8],left),false)
  assert.deepEqual(place('Wardrobe',empty,[[0,0],[.02,0],[0,.02]]).skipped,['Wardrobe'])
})

test('both modes honour an occupied room and leave placed pieces unchanged',()=>{
  const fullRoom={included:['Bed'],positions:{Bed:[0,0,0]},sizes:{Bed:[200,100,200]},turns:{}}
  for (const outline of [null,full]) {
    const plan=fitFurniture({...room,width:2,depth:2},scene,['Desk'],{},'',{fixed:fullRoom,outline})
    assert.deepEqual(plan.skipped,['Desk'])
    assert.deepEqual(plan.positions,fullRoom.positions)
    const initial=fitFurniture(room,scene,['Bed'])
    const extended=place('Bedside table',initial,outline)
    assert.ok(extended.included.includes('Bedside table'))
    assert.deepEqual(extended.positions.Bed,initial.positions.Bed)
  }
})

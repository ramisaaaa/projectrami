import test from 'node:test'
import assert from 'node:assert/strict'
import {demoStyle,studioAvailable} from '../src/demoMode.js'

test('unknown demo routes open the Scandinavian bedroom',()=>{
  const styles=['modern','scandinavian']
  assert.equal(demoStyle('#demo/modern',styles),'modern')
  assert.equal(demoStyle('#demo/unknown',styles),'scandinavian')
})
test('offline, failed and HTML responses mark live AI unavailable',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async()=>{throw new Error('offline')})
  assert.equal(await studioAvailable(),false)
  for(const [response,expected] of [[new Response('error',{status:503}),false],[new Response('<html>'),false],[Response.json({available:false}),true]]){
    fetch.mock.mockImplementation(async()=>response)
    assert.equal(await studioAvailable(),expected)
  }
})

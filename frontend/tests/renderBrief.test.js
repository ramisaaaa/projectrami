import {test} from 'node:test'
import assert from 'node:assert/strict'
import {describeLayout,preservedClasses,protectPixels} from '../src/renderBrief.js'

test('mixed instructions protect kept furniture without hiding replacements',()=>{
  const keep=preservedClasses('keep the bed and replace the desk; keep my nightstand')
  assert.deepEqual(keep,['bed','bedside table'])
  const pixels=new Uint8Array([150,150,150,255,200,200,200,255,225,225,225,255])
  protectPixels(pixels,false,keep)
  assert.deepEqual([...pixels],[250,250,250,255,200,200,200,255,250,250,250,255])
})

test('render description excludes discarded pieces and preserves selected materials',()=>{
  const output=describeLayout(['Desk','Plant'],{instructions:'Remove the sideboard. Add a walnut desk. No wardrobe.',lighting:'warm light'})
  assert.match(output,/walnut Desk/)
  assert.match(output,/potted houseplant/)
  assert.doesNotMatch(output,/sideboard|wardrobe/i)
})

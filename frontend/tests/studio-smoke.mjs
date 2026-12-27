import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { renderToString } from 'react-dom/server'
import { createElement } from 'react'
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'})
try {
  const {default:App}=await server.ssrLoadModule('/src/App.jsx')
  const {default:Room}=await server.ssrLoadModule('/src/Room.jsx')
  const {default:Compare}=await server.ssrLoadModule('/src/Comparison.jsx')
  const {themes}=await server.ssrLoadModule('/src/themes.js')
  globalThis.window={ResizeObserver:class {},location:{hash:''},localStorage:{getItem(){return null}}}
  function checkTour(html){
    assert.match(html,/Watch demo/)
    assert.match(html,/<video[^>]*preload="none"/)
    assert.doesNotMatch(html,/tour\.mp4|autoplay/i)
  }
  checkTour(renderToString(createElement(App)))
  assert.match(renderToString(createElement(App)),/Design <em>/)
  window.location.hash='#studio'
  checkTour(renderToString(createElement(App)))
  assert.match(renderToString(createElement(App)),/Sample bedrooms/)
  const {default:Demo}=await server.ssrLoadModule('/src/Demo.jsx')
  const {default:Editor}=await server.ssrLoadModule('/src/DemoEditor.jsx')
  for(const style of Object.keys(themes)){
    const demo=renderToString(createElement(Demo,{hash:'#demo/'+style}))
    checkTour(demo)
    assert.ok(demo.includes('download="'+style+'-bedroom.png"'))
    assert.match(demo,/Edit in 3D/)
    const editor=renderToString(createElement(Editor,{style,colors:themes[style].palette,light:{}}))
    assert.match(editor,/Editable 3D layout/)
    assert.doesNotMatch(editor,/Render my layout/)
  }
  const props={width:4,depth:5,height:2.7,style:'modern',panel:'Furniture',showBed:true,
    showDesk:true,rug:'woven',colors:themes.modern.palette,positions:{Ottoman:[0,0,1]},
    included:['Bed','Desk','Ottoman'],sizes:{},turns:{},light:{}}
  const html=renderToString(createElement(Room,props))
  assert.match(html,/Ottoman/)
  assert.match(html,/Render my layout/)
  assert.match(renderToString(createElement(Compare,{before:'a',after:'b'})),/Compare before and after/)
  console.log('Homepage, sample picker, furniture editor and comparison passed.')
} finally {
  await server.close()
}

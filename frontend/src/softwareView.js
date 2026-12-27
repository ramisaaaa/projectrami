import { extras, parts as decorParts } from './decor.js'
// A WebGL-independent fallback. Cast one ray per image pixel against scaled furniture parts.
import { Box3, Ray, Vector3, Matrix4 } from 'three'
import { photoCamera } from './photoScene.js'

export function softwareView(room, match, pieces, colors, additionsOnly) {
  const camera = photoCamera(room,match)
  const width = Math.max(128,8*Math.round(72*Math.min(match.aspect,1)))
  const height = Math.max(128,8*Math.round(72*Math.min(1/match.aspect,1)))
  const parts = []
  const {wood,walls,bedding,accent} = colors
  function part(center,size,color,transform,edit=false) {
    const box = new Box3().setFromCenterAndSize(new Vector3(...center),new Vector3(...size))
    if (transform) box.applyMatrix4(transform)
    const rgb = [1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
    parts.push({box,rgb,edit})
  }
  const {width:w,depth:d,height:h} = room
  part([0,-.05,0],[w,.1,d],wood)
  part([0,h+.05,0],[w,.1,d],'#f9f4ee')
  for (const sign of [-1,1]) {
    const wall=side=>sign<0 && room.wallpaper && [side,'both'].includes(room.wallTarget)?'wall':false
    part([sign*(w+.1)/2,h/2,0],[.1,h,d],walls,null,wall('left'))
    part([0,h/2,sign*(d+.1)/2],[w,h,.1],walls,null,wall('back'))
  }
  for (const [name,{position,rotation,scale}] of Object.entries(pieces)) {
    const transform = new Matrix4().makeRotationY(rotation[1])
    transform.scale(new Vector3(...scale)).setPosition(...position)
    const edit = (!additionsOnly && !room.keep?.includes(name.toLowerCase())) || !match.items.some(i=>i.box && i.name===name.toLowerCase())
    const add = (center,size,color)=>part(center,size,color,transform,name==='Rug'?'rug':edit)
    if (name==='Bed') {
      add([0,.25,0],[1.62,.42,2.1],wood)
      add([0,.55,-1],[1.62,1.1,.12],wood)
      add([0,.53,0],[1.58,.19,2],bedding)
      add([0,.64,.68],[1.6,.06,.43],accent)
      for (const x of [-.36,.36]) add([x,.66,-.735],[.67,.18,.42],'#fffdf8')
    } else if (name==='Desk') {
      add([0,.73,0],[1.2,.04,.6],wood)
      add([.32,.635,0],[.36,.15,.5],wood)
      for (const x of [-.54,.54]) for (const z of [-.24,.24]) add([x,.355,z],[.05,.71,.05],wood)
    } else if (name==='Wardrobe') {
      add([0,.975,0],[1.2,1.95,.56],wood)
      for (const x of [-.3,.3]) add([x,.98,.295],[.59,1.88,.04],walls)
    } else if (name==='Rug' || Object.hasOwn(extras,name)) {
      for(const block of decorParts(name,colors,room.rug,w,d)) add(block.position,block.size,block.color)
    } else add([0,.275,0],[.4,.55,.38],wood)
  }
  for(const {position,size,color,rotation,mask} of room.styling??[]){
    part([0,0,0],size,color,new Matrix4().makeRotationY(rotation).setPosition(...position),mask)
  }
  const photo = new Uint8ClampedArray(width*height*4)
  const silhouette = photo.slice(), depth_map = photo.slice()
  const distances = new Float32Array(width*height)
  const ray = new Ray(camera.position.clone()), point = new Vector3()
  let low=Infinity, high=-Infinity
  for (let i=0;i<distances.length;i++) {
    ray.direction.set(2*((i%width)+.5)/width-1,1-2*(Math.floor(i/width)+.5)/height,.5)
      .unproject(camera).sub(camera.position).normalize()
    let nearest = Infinity, hit
    for (const item of parts) {
      if (!ray.intersectBox(item.box,point)) continue
      const z = -point.applyMatrix4(camera.matrixWorldInverse).z
      if (z>0 && z<nearest) { hit=item; nearest=z }
    }
    if (!hit) continue
    distances[i]=nearest
    low=Math.min(low,nearest)
    high=Math.max(high,nearest)
    for (let c=0;c<3;c++) {
      photo[i*4+c]=hit.rgb[c]
      silhouette[i*4+c]=typeof hit.edit==='number'?hit.edit:hit.edit==='wall' ? 48 : hit.edit==='rug' ? 96 : hit.edit ? 255 : 0
    }
    photo[i*4+3]=silhouette[i*4+3]=depth_map[i*4+3]=255
  }
  if (high<=low) throw Error('Adjust the camera so it looks into the room.')
  for (let i=0;i<distances.length;i++) {
    const value = 32+223*(high-distances[i])/(high-low)
    depth_map.fill(value,i*4,i*4+3)
  }
  return {width,height,photo,depth_map,silhouette}
}

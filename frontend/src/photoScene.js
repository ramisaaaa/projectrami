import { placementPenalty, fitsOutline } from './placementModel.js'
import { PerspectiveCamera, Vector3, MathUtils } from 'three'
import { furniture, keepInside } from './furnitureDrag.js'
import { overlaps, projectedBox } from './collision.js'

export function photoCamera({ width, height, depth }, { pose, aspect }) {
  const camera = new PerspectiveCamera(pose.fov, aspect, .025, 50)
  camera.position.set(width * pose.x, Math.min(height-.1, pose.eye), depth * pose.z)
  camera.rotation.set(-MathUtils.degToRad(pose.down), -MathUtils.degToRad(pose.yaw), 0, 'YXZ')
  camera.updateMatrixWorld()
  return camera
}

export function uniqueItems(items) {
  return items.filter(({ name, box: a }, i) => !a || !items.slice(0,i).some(({ name: other, box: b }) => {
    if (!b || name !== other) return false
    const area = box => (box[2]-box[0])*(box[3]-box[1])
    const intersection = Math.max(0, Math.min(a[2], b[2])-Math.max(a[0], b[0])) *
      Math.max(0, Math.min(a[3], b[3])-Math.max(a[1], b[1]))
    return intersection > .75 * Math.min(area(a), area(b))
  }))
}

function ray(camera, x, y) {
  return new Vector3(x*2-1, 1-y*2, .5).unproject(camera).sub(camera.position).normalize()
}

// Project a detected opening onto the first vertical wall hit by its centre ray.
export function openings(room, match) {
  const camera = photoCamera(room, match)
  const origin = camera.position
  const output = {}
  for (const name of ['door','window']) {
    const box = match.regions[name]
    const correction = match.corrections?.[name]
    if (correction?.wall === 'none' || (!box && !correction?.wall)) continue
    const [l,t,r,b] = box ?? [.32,.22,.68,.76]
    const direction = ray(camera, (l+r)/2, (t+b)/2)
    const walls = { back: ['z',-room.depth/2], front: ['z',room.depth/2],
      left: ['x',-room.width/2], right: ['x',room.width/2] }
    const hits = Object.entries(walls).map(([wall,[axis,plane]]) =>
      ({wall,axis,plane, dist:(plane-origin[axis])/direction[axis]}))
    const hit = correction?.wall ? hits.find(h => h.wall === correction.wall)
      : hits.filter(h => h.dist > 0).sort((a,b) => a.dist-b.dist)[0]
    if (!hit) continue
    const {wall,axis,plane} = hit
    const side = axis === 'x'
    const length = side ? room.depth : room.width
    const project = (x,y) => {
      const v = ray(camera,x,y)
      return origin.clone().addScaledVector(v, (plane-origin[axis])/v[axis])
    }
    const horizontal = side ? 'z' : 'x'
    const p = project(l,t), q = project(r,b)
    const inferred = box && hit.dist > 0 && Number.isFinite(p.y+q.y)
    const span = MathUtils.clamp(correction?.span ?? (inferred ? Math.abs(p[horizontal]-q[horizontal]) : 1), .45, length-.1)
    const limit = (length-span)/2
    const offset = MathUtils.clamp(correction?.offset ?? (inferred ? (p[horizontal]+q[horizontal])/2 : 0), -limit, limit)
    const sill = name === 'door' ? 0 : MathUtils.clamp(inferred ? q.y : .85, .2, room.height-.6)
    const rise = MathUtils.clamp(inferred ? p.y-sill : name === 'door' ? 2 : 1.2, .45, room.height-sill-.02)
    const center = plane - Math.sign(plane)*.025
    output[name] = { wall, side, limit, span, offset, rise, sill,
      position: side ? [center,sill+rise/2,offset] : [offset,sill+rise/2,center] }
  }
  return output
}

export function clearance(opening) {
  const {side,span,position:[x,,z],wall} = opening
  const a = side ? .02 : span/2, b = side ? span/2 : .02
  return { left:x-a-(wall==='right' ? .95 : 0), right:x+a+(wall==='left' ? .95 : 0),
    back:z-b-(wall==='front' ? .95 : 0), front:z+b+(wall==='back' ? .95 : 0) }
}

// Compare the projected bounds of a real-size 3D piece with its detected image box.
function projected(camera, box, height) {
  const xs = [], ys = []
  for (const x of [box.left,box.right]) for (const z of [box.back,box.front]) {
    for (const y of [0,height]) {
      const v = new Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse)
      if (v.z >= -.05) return null
      v.applyMatrix4(camera.projectionMatrix)
      xs.push((1+v.x)/2)
      ys.push((1-v.y)/2)
    }
  }
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
}

export function fitFurniture(room, match, names, preferred = {}, instructions = '', options = {}) {
  const camera = photoCamera(room, match)
  const {width,depth} = room
  const {door,window} = openings(room, match)
  const obstacles = door ? [clearance(door)] : []
  const {fixed, outline} = options
  const positions = {...fixed?.positions}, turns = {...fixed?.turns}, sizes = {...fixed?.sizes}, skipped = []
  const occupied = []
  for (const name of fixed?.included ?? []) {
    const piece = furniture[name]
    const count = piece.start + (turns[name] ?? 0)
    const scale = piece.size.map((n,i)=>(sizes[name]?.[i] ?? n)/n)
    const position = keepInside(name,positions[name],width,depth,count,scale)
    const box = projectedBox(piece,{position,rotation:[0,-count*Math.PI/2,0],scale})
    obstacles.push(box)
    const view = projected(camera,box,piece.size[1]*scale[1]/100)
    if (view) occupied.push(view)
  }
  for (const item of match.items) {
    if (!item.box || (!fixed && Object.keys(furniture).some(n=>n.toLowerCase()===item.name))) continue
    occupied.push(item.box.map((v,i)=>v/match.pixels[i%2]))
  }
  const protectedAreas = ['door','window',...(fixed?['bed','desk','wardrobe','bedside table']:[])]
    .map(name=>match.regions[name]).filter(Boolean)
  const priority = name => name==='Bed' ? 2 : Number(match.items.some(i=>i.name===name.toLowerCase()))
  const order = [...new Set(names)].sort((a,b) => priority(b)-priority(a))
  for (const name of order) {
    const piece = furniture[name]
    if (!piece || piece.size[1] > room.height*100 || Math.min(width,depth) < Math.max(piece.size[0],piece.reach*2)/100) {
      skipped.push(name)
      continue
    }
    const detected = match.items.find(item => item.box && item.name === name.toLowerCase())
    const move = instructions.toLowerCase().split(/[.,;!]/).some(line =>
      /\b(move|relocate|reposition|change the position)\b/.test(line) && line.includes(name.toLowerCase()))
    const target = !fixed && !move && detected?.box?.map((n,i) => n / match.pixels[i%2])
    let best
    const compact = !fixed && !target && (name==='Desk' || name==='Wardrobe')
    for (const factor of compact ? [1, .8, .65] : [1]) {
      if (best) break
      for (let turn=0; turn<4; turn++) {
      const count = piece.start+turn
      const scale = [factor,1,1]
      const rotation = [0,-count*Math.PI/2,0]
      const points = []
      if (preferred[name]) points.push(preferred[name])
      for (let x=-width/2; x<=width/2+.2; x+=.2) {
        for (let z=-depth/2; z<=depth/2+.2; z+=.2) points.push([x,0,z])
      }
      for (const point of points) {
        const position = keepInside(name,point,width,depth,count,scale)
        const box = projectedBox(piece,{position,rotation,scale})
        if (obstacles.some(o=>overlaps(o,box))) continue
        if (window && piece.size[1]/100 > window.sill && overlaps(clearance(window),box) && name==='Wardrobe') continue
        const view = projected(camera, box, piece.size[1]/100)
        if (!view || view[0]>.97 || view[1]>.97 || view[2]<.03 || view[3]<.03) continue
        if (outline && !fitsOutline(view,outline)) continue
        const [x,,z] = position
        const behind = [box.back+depth/2,width/2-box.right,depth/2-box.front,box.left+width/2][(count+4)%4]
        let score = .12*behind + .001*turn
        if (target) score += view.reduce((sum,n,i)=>sum+(n-target[i])**2,0)
        else {
          if (!outline) score += placementPenalty(room.style,name,view)
          const w = view[2]-view[0], h = view[3]-view[1]
          const visible = Math.max(0,Math.min(view[2],1)-Math.max(0,view[0])) *
            Math.max(0,Math.min(view[3],1)-Math.max(0,view[1]))
          if (visible < w*h*.35 || visible < .006) continue
          // Reject cropped placements and known protected pixels before rendering.
          if (fixed && visible < .78*w*h) continue
          let covered=0
          for(const [left,top,right,bottom] of protectedAreas){
            const dx=Math.max(0,Math.min(right,view[2])-Math.max(left,view[0]))
            const dy=Math.max(0,Math.min(bottom,view[3])-Math.max(top,view[1]))
            covered+=dx*dy
          }
          if (covered>.25*visible) continue
          score+=covered/visible
          // Avoid projecting additions across existing furniture in the photograph.
          let obscured = false
          for (const other of occupied) {
            const dx = Math.max(0,Math.min(view[2],other[2])-Math.max(view[0],other[0]))
            const dy = Math.max(0,Math.min(view[3],other[3])-Math.max(view[1],other[1]))
            const otherArea = (other[2]-other[0])*(other[3]-other[1])
            if (dx*dy > .27*otherArea && dx*dy > .32*visible) obscured = true
            score += .45*dx*dy/(w*h)
          }
          if (obscured) continue
          if (name==='Desk' || name==='Wardrobe') {
            if ((!outline && behind > .32) || visible < w*h*.56) continue
            score += .45*behind
            if (name==='Desk' && window && /(?:near|by) the window/i.test(instructions))
              score += .25*Math.hypot(x-window.position[0],z-window.position[2])
          }
          score += view.reduce((sum,n)=>sum+Math.max(0,-n,n-1)**2,0)
          if (preferred[name]) score += (options.variant ? .16 : .035)*Math.hypot(x-preferred[name][0],z-preferred[name][2])
          if (name==='Bedside table' && positions.Bed) {
            const [bx,,bz] = positions.Bed
            const angle = turns.Bed*Math.PI/2
            score += .32*Math.hypot(x-bx-.74*Math.sin(angle), z-bz+.74*Math.cos(angle))
          }
          if (move && detected?.box) score += Math.max(0,.24-Math.abs((view[0]+view[2])/2 -
            (detected.box[0]+detected.box[2])/(2*match.pixels[0])))
        }
        if (!best || score < best.score) best = {score,box,position,turn,view,factor}
      }
      }
    }
    if (!best) { skipped.push(name); continue }
    if (best.factor !== 1) sizes[name] = [Math.round(piece.size[0]*best.factor),...piece.size.slice(1)]
    positions[name] = best.position
    turns[name] = best.turn
    obstacles.push(best.box)
    occupied.push(target ?? best.view)
  }
  return {positions, turns, sizes, included:Object.keys(positions), skipped}
}

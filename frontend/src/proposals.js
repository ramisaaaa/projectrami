import { projectedBox, doorZone } from './collision.js'
import { furniture } from './furnitureDrag.js'
import { fitFurniture, clearance, openings } from './photoScene.js'

function footprint(plan,name){
  const item=furniture[name]
  return projectedBox(item,{
    position:plan.positions[name],
    rotation:[0,-(item.start+(plan.turns[name]??0))*Math.PI/2,0],
    scale:item.size.map((v,i)=>(plan.sizes[name]?.[i]??v)/v)
  })
}

// Use the same camera, obstacles and requested inventory for every candidate.
export function photoPlans(room,match,names,ranked,commands=''){
  const first=fitFurniture(room,match,names,ranked[0]?.positions,commands)
  const plans=[first]
  const {door}=openings(room,match)
  const seen=plan=>plans.some(other=>plan.included.every(name=>{
    const [x,,z]=plan.positions[name], [a,,b]=other.positions[name]
    return Math.hypot(x-a,z-b)<.45
  }))
  for(const side of [-1,1,0]){
    const targets={
      Bed:[side*(room.width/2-.95),0,-room.depth/2+1.1],
      Desk:[-side*(room.width/2-.4),0,-room.depth/4],
      Wardrobe:[-side*(room.width/2-.4),0,room.depth/5]
    }
    const candidate=fitFurniture(room,match,names,targets,commands,{variant:side||2})
    if(candidate.included.join()===first.included.join()&&!seen(candidate)) plans.push(candidate)
    if(plans.length===3) break
  }
  return plans.map(plan=>({...plan,door:door?clearance(door):null,
    boxes:Object.fromEntries(plan.included.map(name=>[name,footprint(plan,name)]))}))
}

export function proposals(plans,room,palettes,current,locked,lighting,finish){
  if(!plans.length) return []
  const options=palettes.filter(p=>p.id!==current)
  return ['Original','Soft light','Crisp light'].map((title,i)=>{
    const layout=plans[i%plans.length]
    return {...layout,title,turns:layout.turns??{},sizes:layout.sizes??{},
      door:layout.door===undefined?doorZone(room.width,room.depth,room.doorDistance):layout.door,
      paletteId:locked||!i?current:options[i-1]?.id??current,
      lighting:i===0?lighting:i===1?'warm':'cool',
      finish:finish==='auto'&&i===2?'paint':finish}
  })
}

import {windowPlacement} from './placementAdvice.js'
import {doorZone} from './collision.js'
import {mix as blend} from './paletteContext.js'
const mix=(...args)=>'#'+blend(...args).getHexString()

export const details={curtains:'Curtains',art:'Wall art',mirror:'Mirror',cushions:'Cushions',objects:'Books & vase'}
export const collections={
  scandinavian:['curtains','art','cushions','objects'],
  boho:['curtains','art','mirror','cushions','objects'],
  minimalist:['art'],
  industrial:['mirror','art','objects'],
  modern:['curtains','mirror','cushions'],
}
export function selections(style,overrides,auto){
  return Object.keys(details).filter(key=>overrides?.[key]??(auto&&collections[style].includes(key)))
}

export function accents({tones={},width,depth,height,style,colors,holes,boxes,heights,placement,doorDistance,windowDistance,enabled}){
  const objects=[]
  const {walls,wood,accent,bedding}=colors
  const frame=style==='industrial'?'#2f3030':style==='modern'?'#b19260':wood
  const add=(kind,position,size,color,rotation=0,mask=200)=>objects.push({kind,position,size,color:tones[kind==='vase'?'objects':kind]??color,rotation,mask})
  const window=holes?holes.window:{...windowPlacement(depth,windowDistance),wall:'left',side:true,sill:.85,rise:Math.min(1.4,height-1.05)}
  if(enabled.includes('curtains') && window){
    const {span,offset,side,wall,sill,rise}=window
    const sign=['left','back'].includes(wall)?1:-1
    const extent=side?depth:width
    const top=Math.min(height-.045,sill+rise+.14)
    const plane=sign*(.11-(side?width:depth)/2)
    const point=(offset,y)=>side?[plane,y,offset]:[offset,y,plane]
    const rot=side?Math.PI/2:0
    const rail=Math.min(extent-.05,span+.46)
    const center=Math.max(-(extent-rail)/2,Math.min((extent-rail)/2,offset))
    add('rail',point(center,top),[rail,.025,.025],frame,rot,160)
    const panel=Math.min(.36,span*.28)
    for(const edge of [-1,1]){
      const x=Math.max((-extent+panel)/2,Math.min((extent-panel)/2,offset+edge*(span/2-.04)))
      add('curtains',point(x,top/2+.02),[panel,top-.06,.065],
        style==='boho'?bedding:style==='modern'?accent:mix(walls,bedding,.23),rot,160)
    }
  }
  const blocked=[]
  if(!holes){
    const door=doorZone(width,depth,doorDistance)
    blocked.push([door.left,door.right])
  }else for(const opening of Object.values(holes)){
    if(opening.wall==='back') blocked.push([opening.offset-opening.span/2,opening.offset+opening.span/2])
  }
  for(const [name,box] of Object.entries(boxes)){
    if(heights[name]>1.2 && box.back< -depth/2+.6) blocked.push([box.left,box.right])
  }
  function wallObject(kind,w,h,preferred){
    const options=Array.from({length:Math.floor(width*20)+1},(_,i)=>i/20-width/2)
      .sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))
    const x=options.find(x=>Math.abs(x)+w/2<width/2-.06 &&
      blocked.every(([l,r])=>x+w/2+.1<l||x-w/2-.1>r))
    if(x===undefined) return
    const y=Math.min(height-h/2-.1,Math.max(1.65,(heights.Bed??1)+h/2+.15))
    if(y-h/2<(heights.Bed??1)+.04)return
    blocked.push([x-w/2,x+w/2])
    add(kind,[x,y,-depth/2+.043],[w,h,.052],frame)
  }
  if(enabled.includes('art')) wallObject('art',Math.min(1.18,width*.36),Math.min(.76,height*.28),boxes.Bed?placement('Bed').position[0]:0)
  if(enabled.includes('mirror')) wallObject('mirror',.64,.64,width*.26)
  function attached(name,kind,local,size,color){
    const {position,scale,rotation}=placement(name)
    const [x,y,z]=local.map((v,i)=>v*scale[i]), angle=rotation[1]
    add(kind,[position[0]+x*Math.cos(angle)+z*Math.sin(angle),y,position[2]+z*Math.cos(angle)-x*Math.sin(angle)],
      size.map((v,i)=>v*scale[i]),color,angle,180)
  }
  if(enabled.includes('cushions')&&boxes.Bed){
    const count=style==='boho'?3:style==='minimalist'?1:2
    for(let i=0;i<count;i++) attached('Bed','cushions',[(i-(count-1)/2)*.45,.79,-.44],[.44,.39,.2],i%2?mix(walls,bedding,.55):accent)
  }
  const table=boxes['Bedside table']?'Bedside table':boxes.Desk?'Desk':null
  if(enabled.includes('objects')&&table){
    const h=table==='Desk' ? .75:.55
    attached(table,'vase',[-.09,h+.115,-.046],[.135,.23,.135],mix(walls,accent,.25))
    for(let i=0;i<3;i++)attached(table,'book',[.084,h+.014+i*.028,.014],[.15,.026,.204],[accent,walls,wood][i])
  }
  return objects
}

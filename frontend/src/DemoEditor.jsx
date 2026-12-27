import {useMemo} from 'react'
import Room from './Room.jsx'
import {selections} from './styling.js'
import {recommended} from './finishes.js'

const layouts=import.meta.glob('../demo-layouts/*.json',{eager:true,import:'default'})

export default function DemoEditor({style,colors,light,draft,setDrafts}){
  const initial=layouts['../demo-layouts/'+style+'.json']
  const {included,positions,turns,sizes}=draft??initial
  const [setIncluded,setPositions,setTurns,setSizes]=useMemo(()=>
    ['included','positions','turns','sizes'].map(field=>next=>setDrafts(all=>{
      const current=all[style]??initial
      const value=typeof next==='function'?next(current[field]):next
      return {...all,[style]:{...current,[field]:value}}
    })),[initial,style,setDrafts])
  return <Room demo panel="Furniture" showPanel={()=>document.querySelector('.demo-edit .size-panel')?.scrollIntoView({block:'nearest'})}
    width={4} depth={5} height={2.7} style={style} colors={colors} light={light}
    enabled={selections(style,{},true)} backFinish={recommended[style]} leftFinish="paint"
    instructions="" rug="none" lighting="auto"
    showBed={included.includes('Bed')} showTable={included.includes('Bedside table')}
    showDesk={included.includes('Desk')} showWardrobe={included.includes('Wardrobe')}
    {...{included,setIncluded,positions,setPositions,turns,setTurns,sizes,setSizes}}/>
}

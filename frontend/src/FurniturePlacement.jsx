import { extras } from './decor.js'
import AreaControls from './AreaControls.jsx'
import { useRef, useState } from 'react'
import { furniture } from './furnitureDrag.js'

export default function FurniturePlacement({ match, included, place, furnish, theme }) {
  const [manual,setManual]=useState(false)
  const [selected,setSelected]=useState('')
  const [shape,setShape]=useState([])
  const [feedback,setFeedback]=useState('')
  const path=useRef([])
  const available=Object.keys(furniture).filter(name=>!included.includes(name))
  const item=available.includes(selected)?selected:available[0]

  function trace(event) {
    const el=event.currentTarget
    if (event.type==='pointerdown') {
      if (!event.isPrimary || event.button!==0) return
      el.setPointerCapture(event.pointerId)
      path.current=[]
      setFeedback('')
    } else if (!el.hasPointerCapture(event.pointerId)) return
    const bounds=el.getBoundingClientRect()
    const clamp=n=>Math.min(1,Math.max(0,n))
    const point=[clamp((event.clientX-bounds.left)/bounds.width),clamp((event.clientY-bounds.top)/bounds.height)]
    const last=path.current.at(-1)
    if (last && Math.hypot(point[0]-last[0],point[1]-last[1])<.006) return
    path.current.push(point)
    setShape([...path.current])
  }

  function add() {
    const message=place(item,manual ? shape : null)
    setFeedback(message)
    if (!message.startsWith('Not enough space')) setShape([])
  }

  const xs=shape.map(p=>p[0]), ys=shape.map(p=>p[1])
  return <section className="placement-tool">
    <strong>Add furniture</strong>
    <div className="placement-mode">
      {[item && extras[item]?'Auto placement':'AI placement','Draw a shape'].map((label,i)=>
        <button type="button" key={label} aria-pressed={manual===Boolean(i)}
          onClick={()=>{setManual(Boolean(i));setFeedback('')}}>{label}</button>)}
    </div>
    {item ? <>
      <label>Furniture
        <select value={item} onChange={e=>{setSelected(e.target.value);setFeedback('')}}>
          {available.map(name=><option key={name}>{name}</option>)}
        </select>
      </label>
      <small>{furniture[item].size.join(' × ')} cm · width × height × depth</small>
      {manual ? <>
        <div className="insert-area" onPointerDown={trace} onPointerMove={trace} onPointerUp={trace}
          onPointerCancel={()=>setShape([])}>
          <img draggable={false} src={match.url} alt="Trace a furniture area on the room photo" />
          <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
            <polygon points={shape.map(point=>point.join(',')).join(' ')}
              fill="#dfb0ac77" stroke="#375971" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <AreaControls box={shape.length ? [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)] : null}
          onChange={([l,t,r,b])=>{
            setFeedback('')
            setShape([[l,t],[r,t],[r,b],[l,b]])
          }} />
        <button type="button" disabled={!shape.length} onClick={()=>{setShape([]);setFeedback('')}}>Clear shape</button>
      </> : null}
      <button type="button" disabled={manual && shape.length<3} onClick={add}>
        {manual ? 'Place in shape' : 'Auto-place'} · {item}
      </button>
    </> : <small>All furniture added.</small>}
    {feedback && <small role="status">{feedback}</small>}
    {!match.items.length && <button type="button" onClick={()=>{furnish();setFeedback('')}}>
      Replan empty room · {theme}
    </button>}
  </section>
}

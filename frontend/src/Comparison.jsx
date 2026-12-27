import { useState } from 'react'

export default function Comparison({before,after,original='Original bedroom'}){
  const [split,setSplit]=useState(46)
  return <div className="reveal" style={{'--divider':split+'%'}}>
    <img src={after} draggable={false} alt="Redesigned bedroom" />
    <img src={before} draggable={false} alt={original} />
    <span aria-hidden="true">Before</span><span aria-hidden="true">After</span>
    <i aria-hidden="true">↔</i>
    <input type="range" min="0" max="100" value={split} aria-label="Compare before and after"
      aria-valuetext={split+'% original, '+(100-split)+'% redesign'}
      onChange={event=>setSplit(event.target.valueAsNumber)} />
  </div>
}

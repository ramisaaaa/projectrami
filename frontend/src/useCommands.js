import { checkIntents } from './intentChecks.js'
import { useEffect, useState } from 'react'
import { interpret } from './instructions.js'

// Parse only ambiguous requests. A result belongs to one exact input and room.
export function useCommands(enabled,items,text,style,matched,starter){
  const [reply,setReply]=useState(null)
  const base=interpret(items,text,style,matched,starter)
  const key=JSON.stringify([text,style,matched,items.map(item=>item.name)])
  const ambiguous=enabled && text.trim() && base.notes.some(note=>note.startsWith('Not applied'))
  const pending=Boolean(ambiguous && reply?.key!==key)
  useEffect(()=>{
    if(!pending) return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      try{
        const response=await fetch('/api/interpret',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({instructions:text}),
          signal:AbortSignal.any([controller.signal,AbortSignal.timeout(80000)])})
        if(!response.ok) throw Error()
        const {commands}=await response.json()
        if(!controller.signal.aborted) setReply({key,commands:checkIntents(text,commands)})
      }catch{
        if(!controller.signal.aborted) setReply({key,commands:checkIntents(text,[]),offline:true})
      }
    },750)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[key,pending,text])
  const result=ambiguous && reply?.key===key ? reply : null
  const suggestions=result?.commands??[]
  // Explicit commands take precedence over inferred actions.
  const commands=[...suggestions,text].join('. ')
  const parsed=suggestions.length?interpret(items,commands,style,matched,starter):base
  return {request:{...parsed,commands},pending,suggestions,offline:result?.offline,
    dismiss:command=>setReply({key,commands:suggestions.filter(c=>c!==command)})}
}

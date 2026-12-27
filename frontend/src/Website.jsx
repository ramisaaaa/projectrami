import {Suspense,lazy,useEffect,useState} from 'react'
import Demo from './Demo.jsx'
import {studioAvailable} from './demoMode.js'

const portfolio=import.meta.env.MODE==='portfolio'
const App=portfolio?null:lazy(()=>import('./App.jsx'))

export default function Website(){
  const [hash,setHash]=useState(window.location.hash)
  const [available,setAvailable]=useState(null)
  const [lost,setLost]=useState(false)
  const [checking,setChecking]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const forced=hash==='#demo'||hash.startsWith('#demo/')
  useEffect(()=>{
    const navigate=()=>setHash(window.location.hash)
    window.addEventListener('hashchange',navigate)
    return ()=>window.removeEventListener('hashchange',navigate)
  },[])
  useEffect(()=>{
    if(portfolio) return
    const controller=new AbortController()
    const check=async(background=false)=>{
      setChecking(true)
      const ok=await studioAvailable(AbortSignal.any([controller.signal,AbortSignal.timeout(3500)]))
      if(controller.signal.aborted)return
      if(!background) setAvailable(ok)
      setLost(!ok)
      setChecking(false)
    }
    check()
    // A failed live check offers the demo without discarding unsaved work.
    const recover=()=>{if(document.visibilityState==='visible')check(true)}
    document.addEventListener('visibilitychange',recover)
    return ()=>{controller.abort();document.removeEventListener('visibilitychange',recover)}
  },[attempt])
  if(portfolio||forced) return <Demo hash={hash} live={available===true&&!lost}
    checking={checking} retry={portfolio?undefined:()=>{if(forced)window.location.hash='studio';setAttempt(n=>n+1)}}/>
  const loading=<main className="studio loading-view" role="status">Opening studio…</main>
  
  return <Suspense fallback={loading}>
    {lost&&<div className="offline-banner" role="status">Live AI offline · <button disabled={checking} onClick={()=>setAttempt(n=>n+1)}>Reconnect</button></div>}
    <App/>
  </Suspense>
}

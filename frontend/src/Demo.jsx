import WatchDemo from './WatchDemo.jsx'
import {Component,lazy,Suspense,useEffect,useState} from 'react'
import {themes,paletteFor} from './themes.js'
import {lightFor} from './lighting.js'
import {demoStyle} from './demoMode.js'
import Comparison from './Comparison.jsx'
import './Demo.css'

const Editor=lazy(()=>import('./DemoEditor.jsx'))
const styles=['scandinavian','boho','modern','industrial','minimalist']

class EditorBoundary extends Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    return this.state.failed?<p role="alert">3D unavailable. <button onClick={this.props.close}>View saved design</button></p>:this.props.children
  }
}

export default function Demo({hash,live=false,retry,checking=false}){
  const style=demoStyle(hash,styles)
  const [edit,setEdit]=useState(false)
  const [selection,setSelection]=useState({})
  const [drafts,setDrafts]=useState({})
  const [reset,setReset]=useState(0)
  const palette=selection[style]??themes[style].palettes[0].id
  const image='/demo/'+style+'.png'
  useEffect(()=>{document.title='Bedroom studio · '+themes[style].name+' demo'
    return ()=>{document.title='Bedroom studio'}
  },[style])
  return <main className="studio portfolio">
    <header>
      <img src="/logo.svg" width="36" height="36" alt=""/>
      <strong>Bedroom studio</strong>
      <span className="demo-badge">Interactive demo</span>
      <WatchDemo/>
      {live?<a className="home-link" href="#studio">Open live studio →</a>:
        retry&&<button className="demo-retry" disabled={checking} onClick={retry}>{checking?'Checking…':'Retry live studio'}</button>}
    </header>
    <div className="demo-title">
      <h1>One bedroom, <em>five styles.</em></h1>
      <div className="demo-modes" role="group" aria-label="View mode">
        <button aria-pressed={!edit} onClick={()=>setEdit(false)}>Before &amp; after</button>
        <button aria-pressed={edit} onClick={()=>setEdit(true)}>Edit in 3D</button>
      </div>
    </div>
    <nav aria-label="Bedroom style" className="demo-styles">
      {styles.map(id=><a key={id} href={'#demo/'+id} aria-current={id===style?'true':undefined}>
        <img alt="" src={'/demo/'+id+'.png'} loading={id===style?'eager':'lazy'}/>
        <span>{themes[id].name}</span>
      </a>)}
    </nav>
    {!edit?<section className="demo-showcase" aria-label="Saved AI render">
      <div className="demo-info">
        <div>
          <div className="label">Saved AI render</div>
          <h2>{themes[style].name}</h2>
          <span>4 × 5 m · Bedroom</span>
          <div className="swatches">{Object.entries(themes[style].palette).map(([role,color])=>
            <span key={role} style={{background:color}} title={role+' '+color}/>)}</div>
        </div>
        <div className="demo-links">
          <button onClick={()=>setEdit(true)}>Open 3D editor →</button>
          <a download={style+'-bedroom.png'} href={image}>Download render</a>
        </div>
      </div>
      <Comparison key={style} before="/bedrooms/empty.png" after={image} original="Empty bedroom"/>
    </section>:<section className="preview demo-edit" aria-label="Interactive 3D bedroom">
      <div className="demo-settings">
        <label className="size-picker">Palette
          <select value={palette} onChange={e=>setSelection({...selection,[style]:e.target.value})}>
            {themes[style].palettes.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <button onClick={()=>{setDrafts({...drafts,[style]:undefined});setReset(n=>n+1);setSelection({...selection,[style]:undefined})}}>Reset layout</button>
      </div>
      <EditorBoundary key={style+reset} close={()=>setEdit(false)}>
        <Suspense fallback={<div role="status" className="stage loading-view">Loading bedroom…</div>}>
          <Editor draft={drafts[style]} setDrafts={setDrafts} style={style} colors={paletteFor(style,palette)} light={lightFor(style,'auto')}/>
        </Suspense>
      </EditorBoundary>
    </section>}
  </main>
}

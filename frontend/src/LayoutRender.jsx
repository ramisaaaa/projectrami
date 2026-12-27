import {describeLayout,preservedClasses} from './renderBrief.js'
import Comparison from './Comparison.jsx'
import { useRef, useState } from 'react'
import { softwareView } from './softwareView.js'
import { captureRoom, photoLayers, png } from './captureRoom.js'

export default function LayoutRender({ wallpaper, pieces, colors, match, studio, room, walls }) {
  const keep=preservedClasses(match?.commands??room.instructions)
  const dialog = useRef(null)
  const [view, setView] = useState('inside')
  const [pair, setPair] = useState(null)
  const [addOnly, setAddOnly] = useState(false)
  const [restyle, setRestyle] = useState(false)
  const [simplified, setSimplified] = useState(false)
  const [busy, setBusy] = useState(false)
  const [latest, setLatest] = useState(null)
  const [previous, setPrevious] = useState([])
  const image = latest?.image
  const sceneKey=JSON.stringify([view,room.width,room.depth,room.height,room.style,room.instructions,room.lighting,
    match?.url,match?.commands,addOnly,restyle,room.wallpaper,room.rug,room.styling])
  const cached=pair && previous.find(item=>item.key===sceneKey && item.pair.photo===pair.photo &&
    item.pair.depth_map===pair.depth_map && item.pair.silhouette===pair.silhouette)
  const [error, setError] = useState('')

  function preview(next, additions = false) {
    setAddOnly(additions)
    setView(next)
    if (latest) setPrevious(history=>[latest,...history].slice(0,2))
    setLatest(null)
    setError('')
    setPair(null)
    setSimplified(false)
    try {
      setPair(captureRoom(studio.current, { ...room, walls, keep }, next === 'inside', next === 'photo' ? match : null, additions))
    } catch (e) {
      if (next !== 'photo' || !match || match.aspect > 4 || match.aspect < .25) {
        setError(e.message)
        return
      }
      try {
        const {width,height,...layers} = softwareView({...room,keep},match,pieces,colors,additions)
        setPair(Object.fromEntries(Object.entries(layers).map(([name,data])=>[name,png(data,width,height)])))
        setSimplified(true)
      } catch (fallbackError) {
        setError(fallbackError.message)
      }
    }
  }

  async function generate() {
    if(cached){
      setLatest(cached)
      setPrevious(history=>history.filter(entry=>entry!==cached))
      dialog.current?.scrollTo(0,0)
      return
    }
    setBusy(true)
    setError('')
    try {
      const data = new FormData()
      for (const key of ['width','depth','height','style']) data.append(key, room[key])
      const names=Object.keys(pieces).filter(name=>!match?.items.some(item=>
        item.box && item.name===name.toLowerCase() && (addOnly||keep.includes(item.name))))
      data.append('instructions',describeLayout(names,room))
      const inputs = view === 'photo' ? await photoLayers(pair, match, addOnly,keep) : pair
      if (view === 'photo') data.append('restyle',restyle ? 'yes' : 'no')
      for (const [key, url] of Object.entries(inputs)) {
        data.append(key, await (await fetch(url)).blob(), key + '.png')
      }
      const response = await fetch('/api/layout-render', {
        method: 'POST', body: data, headers: { 'X-Bedroom-Edit': 'confirmed' },
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setLatest({ key:sceneKey,image: result.image, pair, view, style: room.style })
      dialog.current?.scrollTo(0,0)
    } catch (e) {
      setError(e instanceof SyntaxError ? 'Check that the local backend is running.' : e.message)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <button className="render-open" onClick={() => {
      const hasNew = match && Object.keys(pieces).some(name =>
        !match.items.some(item=>item.box && item.name===name.toLowerCase()))
      const adding = Boolean((hasNew || wallpaper || room.styling?.length) && !/\b(move|remove|replace|relocate|reposition|change the position)\b/i.test(match?.commands??room.instructions))
      setRestyle(Boolean(match && /restyle all surfaces|flooring/i.test(room.instructions)))
      preview(match ? 'photo' : view === 'photo' ? 'inside' : view, adding)
      dialog.current.showModal()
    }}>Render my layout</button>
    <dialog className="layout-render" ref={dialog} aria-label="Render my layout"
      onCancel={event => { if (busy) event.preventDefault() }}>
      <header>
        <strong>Render my layout</strong>
        <button disabled={busy} onClick={() => dialog.current.close()}>Close</button>
      </header>
      {image && <>
        <Comparison before={match?.url??pair.photo} after={image} original={match?'Original bedroom':'3D proposal'} />
        <a className="layout-download" href={image} download="bedroom-layout.png">Download image</a>
      </>}
      {match && !image ? <>
        <label><input type="checkbox" disabled={busy || !!image} checked={addOnly}
          onChange={e=>preview('photo', e.target.checked)} /> Keep existing furniture</label>
        <label><input type="checkbox" disabled={busy || !!image} checked={restyle}
          onChange={e=>setRestyle(e.target.checked)} /> Restyle walls, floor &amp; ceiling</label>
        <details><summary>Original &amp; placement</summary><div className="render-pair">
          <figure><img src={match.url} alt="Original room" /><figcaption>Your photograph</figcaption></figure>
          {pair && <figure><img src={pair.silhouette} alt="Furniture silhouette" /><figcaption>Planned furniture</figcaption></figure>}
        </div></details>
      </> : null}
      {!match && !image && <label>Camera <select disabled={busy} value={view} onChange={event => preview(event.target.value)}>
        <option value="inside">Inside the room</option>
        <option value="editor">Current editor view</option>
      </select></label>}
      {!image && pair && <img className="render-thumb" src={pair.photo} alt="Render preview" />}
      {!image && <button disabled={busy || !pair} onClick={generate}>
        {busy ? 'Rendering…' : cached?'View saved render':'Generate AI version'}
      </button>}
      {busy && <progress aria-label="Rendering bedroom" />}
      {pair && <a className="layout-download" href={pair.photo} download="bedroom-3d.png">Download 3D view</a>}
      {simplified && <small>Simplified preview</small>}
      {pair && <details><summary>3D preview &amp; depth map</summary><div className="render-pair">
        <figure><img src={pair.photo} alt="3D room" /><figcaption>Layout · {room.style}</figcaption></figure>
        <figure><img src={pair.depth_map} alt="Room depth" /><figcaption>Depth map</figcaption></figure>
      </div></details>}
      <p className="render-theme">{room.style} · {match ? "Photo angle" : "3D room"}</p>
      {error && <p role="alert">{error}</p>}
      {previous.map((entry,i)=><details key={i}>
        <summary>Previous design {i+1} · {entry.style}</summary>
        <Comparison key={entry.image.slice(-64)} before={image??entry.pair.photo} after={entry.image}
          original={image?'Current design':'3D proposal'}/>
        <a className="layout-download" href={entry.image} download="previous-bedroom.png">Download previous design</a>
      </details>)}
    </dialog>
  </>
}

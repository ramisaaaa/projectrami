import FurniturePlacement from './FurniturePlacement.jsx'
import CameraFit from './CameraFit.jsx'
import { uniqueItems } from './photoScene.js'
import PhotoEdit from './PhotoEdit.jsx'
import { searchReferences } from './designPipeline.js'
import { doorCenter } from './collision.js'
import { windowPlacement, photoWindowDistance } from './placementAdvice.js'
import Inspiration from './Inspiration.jsx'
import { useCommands } from './useCommands.js'
import { useEffect, useEffectEvent, useReducer, useRef, useState } from 'react'

import { canReuseFit, updateReview } from './furnitureReview.js'

const initialSamples = [['empty.png','Empty room'],['scandinavian.jpg','Furnished room']]
const types = ['ottoman','sideboard','plant','bookshelf','floor lamp','bed', 'bedside table', 'wardrobe', 'desk', 'chair', 'couch', 'bench', 'dining table']

async function analyse(file, {width, depth, height, theme}, signal) {
  const body = new FormData()
  body.append('photo', file)
  body.append('instructions', '')
  body.append('style', theme.toLowerCase())
  for (const [key,value] of Object.entries({width,depth,height})) body.append(key,value)
  const response = await fetch('/api/design-brief', {method:'POST', body, signal})
    .catch(() => { throw Error('Check the local Python server and retry detection.') })
  const result = await response.json().catch(()=>null)
  if (!response.ok || !result) throw Error(result?.error || 'Photo analysis unavailable. Check the local server.')
  if (result.furniture) result.furniture = uniqueItems(result.furniture)
  return result
}

export default function DesignBrief({ panel, showPanel, included, place, furnish, match, update, onMatch, refit, instructions, setInstructions, locked, onLock, doorDistance, onDoor, windowDistance, onWindow, onPalette, activePalette, onGenerate, children, theme, width, depth, height }) {
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')

  const upload = useRef(null)
  const [detection, dispatch] = useReducer(updateReview, null)
  const [showStructure, setShowStructure] = useState(false)
  const [sending, setSending] = useState(false)
  const [scanError, setScanError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const scanning = photo && !error && !detection && !scanError
  const [receipt, setReceipt] = useState('')

  const ready = !photo || (detection?.confirmed && (match || !detection.scene))
  const language=useCommands(panel==='Design' && ready,detection?.furniture??[],instructions,
    theme.toLowerCase(),Boolean(match),match?.automatic ? included : undefined)
  const request=ready ? language.request : null

  const [preview, setPreview] = useState(null)
  const [references, setReferences] = useState(null)
  const body = JSON.stringify({ style: theme.toLowerCase(), instructions })
  const current = references?.body === body ? references : null
  const shouldSearch = detection?.confirmed || preview === body
  const searching = shouldSearch && !current

  useEffect(() => {
    if (!searching) return
    const controller = new AbortController()
    // Wait for typing to pause. Cancel outdated requests when the brief changes.
    const timer = setTimeout(async () => {
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(20000)])
        const data = await searchReferences(body, signal)
        if (!controller.signal.aborted) setReferences({ body, ...data })
      } catch {
        if (!controller.signal.aborted) {
          setReferences({ body, error: 'Search unavailable. You can still generate a layout.' })
        }
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [body, searching])

  function previewReferences() {
    setReferences(null)
    setPreview(body)
  }

  function makeBrief() {
    const data = new FormData()
    data.append('photo', photo.file)
    data.append('style', theme.toLowerCase())
    data.append('instructions', instructions)
    data.append('width', width)
    data.append('depth', depth)
    data.append('height', height)
    return data
  }

  const previewEmpty = useEffectEvent(result=>{
    if (result.scene && result.furniture.length===0 && canReuseFit(result,{width,depth,height})) {
      onMatch({...result.scene,original:result.scene.pose,items:[],pixels:result.photo_pixels,
        url:photo.url,opacity:0,corrections:{},active:true})
      dispatch({ type:'confirm' })
      setReceipt('Empty room · scan complete')
    }
  })

  // A new file starts one scan. Typing instructions and moving sliders do not restart it.
  useEffect(() => {
    if (!photo) return
    const controller = new AbortController()
    async function scan() {
      try {
        const result = await analyse(photo.file, photo.settings, controller.signal)
        if (controller.signal.aborted) return
        if (!result.furniture) throw Error('Furniture detection unavailable. Retry the scan or build the room manually.')
        dispatch({ type: 'start', result })
        previewEmpty(result)
      } catch (err) {
        if (!controller.signal.aborted) setScanError(err.message)
      }
    }
    scan()
    return () => controller.abort()
  }, [photo, attempt])

  async function sendBrief() {
    setSending(true)
    setReceipt('')
    try {
      const result = canReuseFit(detection, {width, depth, height}) ? detection :
        await analyse(photo.file, {width, depth, height, theme})
      const items = detection?.furniture ?? result.furniture ?? []
      dispatch({ type: 'fit', result })
      dispatch({type:'confirm'})
      if (result.scene) {
        onMatch({ ...result.scene, original: result.scene.pose, items,
          pixels:result.photo_pixels, url:photo.url, opacity:35, corrections:{}, active:true })
      } else onMatch(null)
      setScanError('')
      showPanel('Design')
    } catch (err) {
      setReceipt(err.message)
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url)
  }, [photo])

  function clearPhoto() {
    dispatch({ type: 'reset' })
    setScanError('')
    setReceipt('')
    setShowStructure(false)
    onMatch(null)
    setPhoto(null)
    setError('')
  }

  function choosePhoto(event) {
    const input = event.target
    const file = input.files[0]
    if (!file) return
    clearPhoto()
    if (!['image/jpeg', 'image/png'].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
      input.value = ''
      setError('Choose a JPEG or PNG up to 10 MiB.')
      return
    }
    setPhoto({ file, url: URL.createObjectURL(file), settings:{width,depth,height,theme} })
  }

  async function example(filename) {
    setSending(true)
    try {
      const res = await fetch('/bedrooms/'+filename)
      if (!res.ok) throw Error()
      const blob = await res.blob()
      if (!blob.type.startsWith('image/')) throw Error()
      const file = new File([blob], filename, {type:blob.type})
      setError('')
      setPhoto({file,url:URL.createObjectURL(file),settings:{width,depth,height,theme}})
    } catch {
      setError('Sample unavailable. Choose a bedroom photo.')
    } finally {
      setSending(false)
    }
  }


  return (
    <form className="brief" onSubmit={event=>event.preventDefault()} onChange={() => setReceipt('')}>
      <fieldset disabled={sending}>
      <div className="tool-group" hidden={panel!=='Room'}>
      <label>Room photo (optional)
        <input type="file" ref={upload} accept="image/jpeg,image/png" onChange={choosePhoto} />
      </label>
      {photo && <button type="button" onClick={()=>{
        upload.current.value=''
        clearPhoto()
        upload.current.focus()
      }}>{match ? 'Remove photo & reset furniture' : 'Remove photo'}</button>}
      {!photo && <div className="sample-rooms" role="group" aria-label="Sample bedrooms">
        <strong>Sample bedrooms</strong>
        {initialSamples.map(([file,label])=>
          <button type="button" key={file} onClick={()=>example(file)}>
            <img src={'/bedrooms/'+file} alt="" />{label}
          </button>)}
      </div>}
      {photo && !error && (
        <div className="room-photo">
          <img src={photo.url} alt="Your current bedroom" onError={() => {
            setError('This photo could not be displayed. Choose another image.')
          }} />
          {detection && <PhotoOverlay detection={detection} showStructure={showStructure} />}
        </div>
      )}
      {scanning && <small role="status">Identifying furniture…</small>}
      {scanError && !error && <>
        <small role="alert">{scanError}</small>
        <button type="button" onClick={()=>{ setScanError(''); setAttempt(n=>n+1) }}>Retry detection</button>
      </>}
      {error && <small role="alert">{error}</small>}
      {detection && (
        <div className="structure-key">
          {!detection.structure ? <small>Room structure detection unavailable.</small>
            : Object.keys(detection.structure.regions).length === 0 ? <small>No wall, window or door regions detected.</small>
            : (
              <>
                <button type="button" aria-pressed={showStructure} onClick={() => setShowStructure(!showStructure)}>
                  {showStructure ? 'Hide' : 'Show'} room structure
                </button>
                {Object.entries(detection.structure.regions).map(([name, color]) => (
                  <span key={name}><i style={{ backgroundColor: color }} />{name}</span>
                ))}
              </>
            )}
        </div>
      )}
      {detection && <FurnitureReview detection={detection} dispatch={dispatch} />}
      {children}
      {photo && !error && <button type="button" disabled={Boolean(scanning)} onClick={sendBrief}>
        {sending ? 'Building room…' : match ? 'Rebuild room & reset layout' : 'Build 3D room'}
      </button>}
      {(!photo || (match && detection?.confirmed)) && <button type="button" onClick={()=>showPanel('Design')}>{match?.automatic?'Compare designs →':'Design room →'}</button>}
      {receipt && <small role="status">{receipt}</small>}
      {match && <CameraFit match={match} update={update} room={{width,depth,height}} refit={refit} />}
      {detection && !detection.scene && !match && <small role="alert">Camera fit unavailable.</small>}
      {!match && <details><summary>Door &amp; window</summary><DoorControl width={width} distance={doorDistance} onDoor={onDoor}
        photoX={detection?.structure?.door_center_x} />
      <WindowControl depth={depth} distance={windowDistance} onWindow={onWindow}
        photoX={detection?.structure?.window_center_x} /></details>}
      </div>
      <div className="tool-group" hidden={panel!=='Furniture'}>
      {match && <FurniturePlacement key={[match.url,theme,width,depth,height].join("|")} {...{match,included,place,furnish,theme}} />}
      {!match && <button type="button" onClick={()=>showPanel('Room')}>{photo ? 'Build room from photo' : 'Add room photo'}</button>}
      </div>
      <div className="tool-group" hidden={panel!=='Design'}>
      {photo && !request && <button type="button" onClick={()=>showPanel('Room')}>Review room &amp; furniture</button>}
      <label>Design request
        <textarea rows={3} maxLength={800} value={instructions} onChange={event => setInstructions(event.target.value)}
          placeholder="I’d love a reading nook and a place to study." />
      </label>
      {request && (
        <section className="furniture-review">

          {language.pending && <small role="status">Reading your request…</small>}
          {language.offline && <small role="status">Language model offline · basic commands only</small>}
          {language.suggestions.length>0 && <div className="command-list" aria-label="Suggested actions">
            {language.suggestions.map(cmd=><button key={cmd} type="button" aria-label={'Dismiss '+cmd}
              onClick={()=>language.dismiss(cmd)}>{cmd} ×</button>)}
          </div>}
          <small>Furniture · {request.items.map(item => item.name).join(', ') || 'None'}</small>
          <label onChange={event => event.stopPropagation()}>
            <input type="checkbox" checked={locked} onChange={event => onLock(event.target.checked)} />
            Keep my current palette
          </label>
          {request.notes.filter(note=>(!language.pending && !language.suggestions.length && note.startsWith('Not applied')) || note.startsWith('Cannot')).map((note, index) => <small key={index}>{note}</small>)}
          <button type="button" disabled={searching||language.pending} onClick={() => onGenerate(request, current)}>
            {searching ? 'Matching your brief…' : 'Create proposals'}
          </button>
        </section>
      )}
      {photo && <details><summary>Edit original photo</summary><PhotoEdit key={photo?.url} photo={error ? null : photo} makeBrief={makeBrief} theme={theme}
        instructions={instructions} dimensions={[width, depth, height]} /></details>}
      <details><summary>Style inspiration</summary><Inspiration onPalette={onPalette} activePalette={activePalette} theme={theme}
        busy={searching} current={current} search={previewReferences} /></details>
      {photo && !error && (
        <details className="brief-summary"><summary>Review design brief</summary>
          <strong>{theme} bedroom</strong>
          <div>{width} × {depth} × {height} m · {photo.file.name}</div>
          <div>{instructions.trim() || 'No extra instructions'}</div>
        </details>
      )}
      </div>
      </fieldset>
    </form>
  )
}

function FurnitureReview({ detection, dispatch }) {
  const [name, setName] = useState('bed')
  const items = detection.furniture
  const options = types.map(type => <option key={type}>{type}</option>)
  return (
    <section className="furniture-review" onChange={event => event.stopPropagation()}>
      <strong>Detected furniture · {items.length}</strong>
      {items.map((item, index) => (
        <div key={index}>
          <span>{index + 1}</span>
          <select aria-label={`Item ${index + 1}`} value={item.name}
            onChange={event => dispatch({ type: 'rename', index, name: event.target.value })}>
            {options}
          </select>
          <button type="button" aria-label={`Remove ${item.name} ${index + 1}`}
            onClick={() => dispatch({ type: 'remove', index })}>Remove</button>
        </div>
      ))}
      <div>
        <select aria-label="Missing furniture" value={name} onChange={event => setName(event.target.value)}>
          {options}
        </select>
        <button type="button" onClick={() => dispatch({ type: 'add', name })}>Add missing item</button>
      </div>
    </section>
  )
}

function PhotoOverlay({ detection, showStructure }) {
  const [width, height] = detection.photo_pixels
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label="Estimated room regions and detected furniture">
      {showStructure && detection.structure && (
        <image href={detection.structure.mask} width={width} height={height} preserveAspectRatio="none" />
      )}
      {detection.furniture.map(({ name, box, score }, index) => {
        if (!box) return null
        const [left, top, right, bottom] = box
        const label = `${index + 1} ${name}` + (score == null ? '' : ` ${Math.round(score * 100)}%`)
        const unit = Math.min(width, height) / 22
        const labelWidth = (label.length * 0.62 + 1) * unit
        const x = Math.min(left, width - labelWidth)
        const y = Math.max(0, top - 1.5 * unit)
        return (
          <g key={index}>
            <rect x={left} y={top} width={right - left} height={bottom - top}
              fill="#91afc022" stroke="#ffded9" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <rect x={x} y={y} width={labelWidth} height={1.5 * unit} fill="#243e50" />
            <text x={x + 0.4 * unit} y={y + 1.08 * unit} fontSize={unit}
              fontFamily="monospace" fill="white">{label}</text>
          </g>
        )
      })}
    </svg>
  )
}

function WindowControl({ depth, distance, onWindow, photoX }) {
  const { center, margin } = windowPlacement(depth, distance)
  const estimate = Number.isFinite(photoX) ? photoWindowDistance(depth, photoX) : null
  return (
    <section className="furniture-review" onChange={event => event.stopPropagation()}>
      <label>Left window centre from back wall · {center.toFixed(2)} m
        <input style={{ width: '100%' }} type="range" min={margin} max={Math.max(margin, depth - margin)}
          step="any" value={center} onChange={event => onWindow(event.target.valueAsNumber)} />
      </label>
      {estimate !== null && (
        <>
          <button type="button" onClick={() => onWindow(estimate)}>Apply photo estimate · {estimate.toFixed(2)} m</button>
        </>
      )}
      <button type="button" onClick={() => onWindow(undefined)}>Centre window</button>
    </section>
  )
}

function DoorControl({ width, distance, onDoor, photoX }) {
  const center = doorCenter(width, distance)
  const estimate = Number.isFinite(photoX) ? doorCenter(width, width * photoX) : null
  return (
    <section className="furniture-review" onChange={event => event.stopPropagation()}>
      <label>Back door centre from left wall · {center.toFixed(2)} m
        <input style={{ width: '100%' }} type="range" min={0.8} max={width - 0.8}
          step="any" value={center} onChange={event => onDoor(event.target.valueAsNumber)} />
      </label>
      {estimate !== null && (
        <>
          <button type="button" onClick={() => onDoor(estimate)}>Apply door estimate · {estimate.toFixed(2)} m</button>
        </>
      )}
      <button type="button" onClick={() => onDoor(undefined)}>Reset door position</button>
    </section>
  )
}

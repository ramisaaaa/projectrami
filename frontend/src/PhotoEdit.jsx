import Comparison from './Comparison.jsx'
import AreaControls from './AreaControls.jsx'
import { useEffect, useState } from 'react'

export default function PhotoEdit({ photo, makeBrief, theme, instructions, dimensions }) {
  const [available, setAvailable] = useState(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [mode, setMode] = useState('style')
  const [base, setBase] = useState(null)
  const [area, setArea] = useState(null)
  const [description, setDescription] = useState(null)
  const request = instructions.match(/\b(?:add|insert|place|put)\s+([^.,;!\n]+)/i)?.[1]
  const targeted = mode === 'insert'
  const source = targeted && base ? base : photo?.url

  function startFrom(image) {
    setBase(image)
    setMode('insert')
    setDescription('')
    setArea(null)
    setResult(null)
  }
  const item = description ?? request ?? ''
  const box = area?.url === photo?.url ? area?.box : null
  const key = JSON.stringify([photo?.url, theme, instructions, dimensions, targeted, targeted && [box, item]])

  function draw(event) {
    const el = event.currentTarget
    const start = event.type === 'pointerdown'
    if (start) el.setPointerCapture(event.pointerId)
    else if (!el.hasPointerCapture(event.pointerId) || !area) return
    const rect = el.getBoundingClientRect()
    const clamp = value => Math.max(0, Math.min(1, value))
    const x = clamp((event.clientX - rect.left) / rect.width)
    const y = clamp((event.clientY - rect.top) / rect.height)
    const [a, b] = start ? [x, y] : area.origin
    setArea({ url: photo.url, origin: [a, b],
      box: [Math.min(a,x), Math.min(b,y), Math.max(a,x), Math.max(b,y)] })
  }
  useEffect(() => {
    fetch('/api/photo-edit').then(r => r.json())
      .then(data => setAvailable(data.available)).catch(() => setAvailable(false))
  }, [])

  async function redesign() {
    setBusy(true)
    setResult(null)
    try {
      const body = makeBrief()
      const headers = { 'X-Bedroom-Edit': 'confirmed' }
      if (targeted) {
        if (base) {
          const file = await (await fetch(base)).blob()
          if (file.size > 10 * 1024 * 1024) {
            setResult({ key, error: 'This PNG exceeds the 10 MiB limit. Upload a smaller copy to continue.' })
            return
          }
          body.set('photo', file, 'previous.png')
        }
        body.set('instructions', item.trim())
        headers['X-Furniture-Box'] = box.join(',')
      }
      const response = await fetch('/api/photo-edit', {
        method: 'POST', body, headers,
      })
      const data = await response.json()
      setResult(response.ok ? { key, image: data.image } : { key, error: data.error || 'Local editing failed.' })
    } catch {
      setResult({ key, error: 'Could not reach the photo editor. Check the local server.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="photo-edit">
      <label>Photo edit
        <select value={mode} disabled={busy} onChange={event => setMode(event.target.value)}>
          <option value="insert">Retouch a rectangle</option>
          <option value="style">Restyle room</option>
        </select>
      </label>
      {targeted ? <>
        {base && <button type="button" disabled={busy} onClick={() => startFrom(null)}>Start over from original photo</button>}
        <label>One item to add
          <input type="text" value={item} maxLength={120} disabled={busy}
            placeholder="An oak bedside table" onChange={event => setDescription(event.target.value)} />
        </label>
        {photo && <div className="insert-area" onPointerDown={busy ? undefined : draw}
          onPointerMove={busy ? undefined : draw} onPointerUp={busy ? undefined : draw}>
          <img src={source} draggable={false} alt="Mark where the new furniture should go" />
          {box && <span style={{ left: box[0]*100+'%', top: box[1]*100+'%',
            width: (box[2]-box[0])*100+'%', height: (box[3]-box[1])*100+'%' }} />}
        </div>}
        {photo && <AreaControls box={box} disabled={busy}
          onChange={next=>setArea({url:photo.url,box:next,origin:next.slice(0,2)})} />}
      </> : null}
      {available === null && <small role="status">Checking the local editor…</small>}
      {available === false && <small role="status">Photo editor offline.</small>}
      {available && (
        <button type="button" disabled={!photo || busy || (targeted && (!item.trim() || !box || box[2] <= box[0] || box[3] <= box[1]))} onClick={redesign}>
          {busy ? 'Redesigning locally…' : targeted ? 'Retouch marked area' : 'Redesign my photo'}
        </button>
      )}
      {result?.key === key && result.error && <small role="alert">{result.error}</small>}
      {result?.key === key && result.image && photo && <>
        <Comparison before={source} after={result.image} />
        <button type="button" onClick={() => startFrom(result.image)}>Retouch result</button>
        <a href={result.image} download="bedroom-redesign.png">Download redesign</a>
      </>}
    </section>
  )
}

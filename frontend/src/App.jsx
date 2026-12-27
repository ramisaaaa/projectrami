import WatchDemo from './WatchDemo.jsx'
import { details, selections } from './styling.js'
import { photoPlans, proposals } from './proposals.js'
import { themedPieces } from './placementModel.js'
import { fitFurniture } from './photoScene.js'
import { rankLayouts } from './layoutRanker.js'
import { designColours } from './designPipeline.js'
import LayoutOptions from './LayoutOptions.jsx'
import { generateDesigns } from './generateDesign.js'
import DesignBrief from './DesignBrief.jsx'
import Home from './Home.jsx'
import { finishFor, finishes, recommended } from './finishes.js'
import { lightingAdvice, lightingPresets, lightFor } from './lighting.js'
import { themes, themeKey, paletteFor } from './themes.js'
import { useEffect, useRef, useState } from 'react'
import { loadLayout, saveLayout } from './layoutStorage.js'
import './App.css'
import './Studio.css'
import { lazy, Suspense } from 'react'
const Room = lazy(()=>import('./Room.jsx'))

function Dimension({ label, value, onChange, min, max }) {
  return (
    <label className="dimension">
      {label}
      <input type="range" min={min} max={max} step="0.1" value={value}
        onChange={event => onChange(event.target.valueAsNumber)} />
      <span>{value.toFixed(1)} m</span>
    </label>
  )
}

function App() {
  const [initial] = useState(loadLayout)
  const [style, setStyle] = useState(themeKey(initial.layout.style))
  const theme = themes[style]
  const [paletteId, setPaletteId] = useState(initial.layout.paletteId ?? theme.palettes[0].id)
  const [lighting, setLighting] = useState(initial.layout.lighting)
  const [tones,setTones]=useState(initial.layout.tones??{})
  const [accents,setAccents]=useState(initial.layout.accents??{})
  const [rug,setRug]=useState(initial.layout.rug ?? 'none')
  const [finish, setFinish] = useState(initial.layout.finish)
  const [wall, setWall] = useState(initial.layout.wall)
  const advice = lightingAdvice[style]
  const [photoPalette, setPhotoPalette] = useState(initial.layout.photoPalette)
  const palette = paletteId === 'photo' ? photoPalette : paletteFor(style, paletteId)
  const colors = tones.bedding?{...palette,bedding:tones.bedding}:palette

  const [instructions, setInstructions] = useState('')
  const [locked, setLocked] = useState(initial.layout.locked ?? initial.layout.paletteId === 'photo')

  function applyPalette(palette) {
    setLocked(true)
    setPhotoPalette(palette)
    setPaletteId('photo')
  }

  function changeStyle(next) {
    setComparison(null)
    setLocked(false)
    setStyle(next)
    setPhotoPalette(undefined)
    setPaletteId(themes[next].palettes[0].id)
    if (match?.automatic) furnish(match,next)
  }
  const [status, setStatus] = useState(initial.status)
  const [width, setWidth] = useState(initial.layout.width)
  const [depth, setDepth] = useState(initial.layout.depth)
  const [height, setHeight] = useState(initial.layout.height)
  const [positions, setPositions] = useState(initial.layout.positions)
  const [turns, setTurns] = useState(initial.layout.turns)
  const [sizes, setSizes] = useState(initial.layout.sizes)

  const [doorDistance, setDoorDistance] = useState(initial.layout.doorDistance)
  const [windowDistance, setWindowDistance] = useState(initial.layout.windowDistance)
  const [brief, setBrief] = useState(initial.layout.brief)
  const [included, setIncluded] = useState(initial.layout.included)
  const [previous, setPrevious] = useState(null)
  const [notice, setNotice] = useState('')

  const [ranker, setRanker] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/layout-ranker.json', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(setRanker)
      .catch(() => { /* Missing weights leave the original rule order intact. */ })
    return () => controller.abort()
  }, [])

  const [panel, setPanel] = useState('Room')
  function showPanel(name) {
    setPanel(name)
    const control = document.getElementById('panel-'+name)
    control?.focus({preventScroll:true})
    document.getElementById('workspace')?.scrollIntoView({block:'start'})
  }
  const [match, setMatch] = useState(null)
  const room = {width, depth, height, doorDistance, style}

  function furnish(scene, theme = style) {
    const names = themedPieces(theme)
    const candidates = generateDesigns(width,depth,names.map(name=>({name:name.toLowerCase()})),windowDistance,doorDistance)
    const ranked=rankLayouts(candidates,width,depth,doorDistance,ranker)
    const layouts=photoPlans({...room,style:theme}, scene, names, ranked)
    const plan=layouts[0]
    const palettes=themes[theme].palettes
    const options=proposals(layouts,room,palettes,theme===style?paletteId:palettes[0].id,theme===style&&locked,lighting,finish)
    applyFit(plan)
    if(plan.included.length) setComparison({plans:options,geometry,active:0,sizes:plan.sizes,turns:plan.turns})
    setMatch({...scene, automatic:true, active:true, opacity:0})
    if (!plan.included.includes('Bed')) {
      setNotice('Not enough space for a bed in this view.')
    }
  }

  function place(name, outline) {
    const fixed = {positions, turns, sizes, included}
    const plan = fitFurniture(room,match,[name],{},'',{fixed,outline})
    if (plan.skipped.length) {
      return 'Not enough space for the '+name.toLowerCase()+(outline ? ' inside this shape.' : ' in this view.')
    }
    setPrevious({ lighting, tones, accents, rug, finish, wall,match, positions, turns, sizes, included, brief, width, depth, height, style, paletteId, photoPalette, locked, doorDistance, windowDistance})
    setMatch({...match,active:true,automatic:false,opacity:0})
    applyFit(plan)
    return name+' added.'
  }
  function applyFit(plan) {
    setComparison(null)
    setIncluded(plan.included)
    setPositions(plan.positions)
    setTurns(plan.turns)
    setSizes(plan.sizes)
    setNotice('Photo view · ' + (plan.included.join(', ') || 'No visible pieces fitted') +
      Object.entries(plan.sizes).map(([name,size])=>' · '+name+' narrowed to '+size[0]+' cm').join('') +
      (plan.skipped.length ? '. Not enough space in view for ' + plan.skipped.join(', ') : ''))
  }

  function refit(scene) {
    if (!scene.items.length) return furnish(scene)
    const names = scene.items.map(({name}) => name[0].toUpperCase() + name.slice(1))
    applyFit(fitFurniture(room,scene,names))
  }

  function startMatch(scene) {
    if (!scene && match) {
      const saved = lastSaved.current
      setPositions(saved.positions)
      setTurns(saved.turns)
      setSizes(saved.sizes)
      setIncluded(saved.included)
      setBrief(saved.brief)
      setPrevious(null)
      setNotice('')
    }
    if(!scene) setComparison(null)
    setMatch(scene)
    if (scene) {
      if (!match) setPrevious({ lighting, tones, accents, rug, finish, wall, positions, turns, sizes, included, brief, width, depth, height, style, paletteId, photoPalette, locked, doorDistance, windowDistance })
      setBrief(undefined)
      refit(scene)
    }
  }

  const [comparison, setComparison] = useState(null)
  const geometry = JSON.stringify([width, depth, height, doorDistance, windowDistance])
  if (comparison && (comparison.geometry !== geometry || comparison.sizes !== sizes ||
      comparison.turns !== turns || !comparison.plans.some(plan => plan.positions === positions))) {
    setComparison(null)
  }

  function selectProposal(index) {
    const plan=comparison.plans[index]
    setPositions(plan.positions)
    setIncluded(plan.included)
    setTurns(plan.turns)
    setSizes(plan.sizes)
    if(!locked) setPaletteId(plan.paletteId)
    setLighting(plan.lighting)
    setFinish(plan.finish)
    setComparison({...comparison,active:index,turns:plan.turns,sizes:plan.sizes})
    if(window.matchMedia('(max-width:760px)').matches) document.getElementById('workspace')?.scrollIntoView()
    setNotice('')
  }

  function generate({ commands, decor, brief: newBrief, items, paletteId: requestedPalette }, references) {
    const candidates = generateDesigns(width, depth, items, windowDistance, doorDistance)
    const plans = rankLayouts(candidates, width, depth, doorDistance, ranker)
    const plan = plans[0]
    if (!plan && !match) {
      setNotice('Not enough space for an accessible bed layout. Your layout is unchanged.')
      return
    }
    setPrevious({ lighting, tones, accents, rug, finish, wall, match, positions, turns, sizes, included, brief, width, depth, height, style, paletteId, photoPalette, locked, doorDistance, windowDistance })
    if(decor?.colors) setTones(current=>({...current,...decor.colors}))
    if(decor?.accents) setAccents(current=>({...current,...decor.accents}))
    if(decor?.lighting) setLighting(decor.lighting)
    if (decor?.rug) setRug(decor.rug)
    if (decor?.wall) setWall(decor.wall)
    if (decor?.finish) setFinish(decor.finish)
    const choice = designColours(locked, requestedPalette, references)
    if (choice.preset) setPaletteId(choice.preset)
    if (choice.photo) {
      setPhotoPalette(choice.photo)
      setPaletteId('photo')
    }
    if (match) {
      const names = items.map(({name})=>name[0].toUpperCase()+name.slice(1))
      const layouts=photoPlans(room,match,names,plans,commands??instructions)
      applyFit(layouts[0])
      const options=proposals(layouts,room,theme.palettes,choice.preset??(choice.photo?'photo':paletteId),locked||!!choice.preset,decor?.lighting??lighting,decor?.finish??finish)
      if(layouts[0].included.length) setComparison({plans:options,geometry,active:0,sizes:layouts[0].sizes,turns:layouts[0].turns})
      setBrief(newBrief)
      setMatch({...match, commands:commands??instructions, active:true, automatic:false, opacity:0})
      return
    }
    setPositions(plan.positions)
    const standard = { turns: {}, sizes: {} }
    setTurns(standard.turns)
    setSizes(standard.sizes)
    const options=proposals(plans,room,theme.palettes,choice.preset??(choice.photo?'photo':paletteId),locked||!!choice.preset,decor?.lighting??lighting,decor?.finish??finish)
    setComparison({ plans:options, geometry, active:0, ...standard })
    setBrief(newBrief)
    setIncluded(plan.included)
    const skipped = plan.skipped.length ? ' Left out: ' + plan.skipped.join(', ') + '.' : ''
    setNotice('Generated with ' + plan.included.join(', ') + '.' + skipped)
  }

  function restore() {
    setLighting(previous.lighting)
    setTones(previous.tones??{})
    setAccents(previous.accents??{})
    setRug(previous.rug)
    setFinish(previous.finish)
    setWall(previous.wall)
    setMatch(previous.match ?? null)
    setPositions(previous.positions)
    setTurns(previous.turns)
    setSizes(previous.sizes)
    setBrief(previous.brief)
    setIncluded(previous.included)
    setWidth(previous.width)
    setDepth(previous.depth)
    setHeight(previous.height)
    setStyle(previous.style)
    setLocked(previous.locked)
    setPhotoPalette(previous.photoPalette)
    setDoorDistance(previous.doorDistance)
    setWindowDistance(previous.windowDistance)
    setPaletteId(previous.paletteId)
    setComparison(null)
    setPrevious(null)
    setNotice('Design restored.')
  }

  const lastSaved = useRef(initial.layout)
  useEffect(() => {
    if (match) return
    const layout = { width, depth, height, positions, turns, sizes, included, brief, style, paletteId, photoPalette, locked, doorDistance, windowDistance, lighting, tones, accents, finish, rug, wall }
    if (Object.keys(layout).every(key => layout[key] === lastSaved.current[key])) return

    // Combine rapid drag events into one write, but flush on navigation.
    function save() {
      window.clearTimeout(timer)
      window.removeEventListener('pagehide', save)
      const result = saveLayout(layout)
      if (result.saved) lastSaved.current = layout
      setStatus(result.status)
    }
    const timer = window.setTimeout(save, 200)
    window.addEventListener('pagehide', save)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pagehide', save)
    }
  }, [match, width, depth, height, positions, turns, sizes, included, brief, style, paletteId, photoPalette, locked, doorDistance, windowDistance, lighting, tones, accents, finish, rug, wall])

  const [inStudio, setInStudio] = useState(() => window.location.hash === '#studio')
  useEffect(() => {
    function changePage() {
      if (match) {
        const saved = lastSaved.current
        setIncluded(saved.included)
        setTurns(saved.turns)
        setPositions(saved.positions)
        setSizes(saved.sizes)
        setBrief(saved.brief)
      }
      setMatch(null)
      setPrevious(null)
      setPanel('Room')
      setInStudio(window.location.hash === '#studio')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', changePage)
    return () => window.removeEventListener('hashchange', changePage)
  }, [match])

  if (!inStudio) return <Home onChoose={changeStyle} />

  // Leave space for the open door and the left windowsill.
  const showBed = match ? included?.includes("Bed") : width >= 3.4 && depth >= 2.3
  const showTable = match ? included?.includes('Bedside table') : showBed && width >= 3.9 && (!included || included.includes('Bedside table'))
  // Reserve 1.4 m beyond the centred window for the wardrobe and gaps.
  const showWardrobe = match ? included?.includes('Wardrobe') : depth >= 4.6 && (!included || included.includes('Wardrobe'))
  const showDesk = match ? included?.includes('Desk') : width >= 2.4 && depth >= 3.4 && (!included || included.includes('Desk'))

  const enabled=selections(style,accents,!match||match.items.length===0)
  const stylePicker = (
            <label className="size-picker">
              Desired style
              <select value={style} onChange={event => changeStyle(event.target.value)}>
                {Object.entries(themes).map(([key, option]) => (
                  <option key={key} value={key}>{option.name}</option>
                ))}
              </select>
            </label>
  )
  return (
    <main className="studio">
      <header>
        <img src="/logo.svg" alt="" width="36" height="36" />
        <a className="home-link" href="#home">← Home</a>
        <WatchDemo/>
        <small role="status">{match ? 'Photo session · unsaved' : status}</small>
      </header>

      <div className="workspace-title">
        <h1>Bedroom studio</h1>
        <span>{(width * depth).toFixed(1)} m² · {theme.name}</span>
      </div>
      <section className="preview" id="workspace">
        <nav className="studio-nav" aria-label="Studio controls">
          {['Room','Design','Furniture'].map(name=>
            <button key={name} id={'panel-'+name} aria-pressed={panel===name}
              onClick={()=>showPanel(name)}>{name}</button>)}
        </nav>
        <div className="intro">
          {panel==="Design" && stylePicker}
          {(panel==='Furniture'||panel==='Design') && <label className="size-picker">Rug
            <select value={rug} onChange={event=>setRug(event.target.value)}>
              <option value="none">No rug</option><option value="woven">Woven neutral</option>
              <option value="border">Accent border</option><option value="runner">Runner</option>
            </select>
          </label>}
          {panel!=='Room' && <details className="detail-picker" open={panel==='Furniture'}>
            <summary>Decor &amp; accessories</summary>
            <div>
              {Object.entries(details).map(([key,label])=><label key={key}>
                <input type="checkbox" checked={enabled.includes(key)} onChange={e=>setAccents({...accents,[key]:e.target.checked})}/>
                {label}
              </label>)}
            </div>
            <button type="button" onClick={()=>{setAccents({});setTones({})}}>Reset to theme</button>
          </details>}
          {panel==="Design" && comparison && (
            <LayoutOptions plans={comparison.plans} active={comparison.active} palettes={photoPalette?[...theme.palettes,{id:"photo",name:"Photo palette",colors:photoPalette}]:theme.palettes} select={selectProposal}
              width={width} depth={depth} lockedPalette={locked?paletteId:null} />
          )}
          <DesignBrief panel={panel} showPanel={showPanel} included={included ?? []} place={place} furnish={()=>furnish(match)} match={match} update={setMatch} onMatch={startMatch} refit={scene=>refit(scene ?? match)} instructions={instructions} setInstructions={setInstructions} locked={locked} onLock={setLocked} doorDistance={doorDistance} onDoor={setDoorDistance} windowDistance={windowDistance} onWindow={setWindowDistance} onPalette={applyPalette} activePalette={paletteId === 'photo' ? photoPalette : null} onGenerate={generate} theme={theme.name} width={width} depth={depth} height={height}>
            <div className="dimensions">
              <strong>Room size</strong>
              <Dimension label="Width" value={width} onChange={setWidth} min={2} max={8} />
              <Dimension label="Depth" value={depth} onChange={setDepth} min={2} max={8} />
              <Dimension label="Height" value={height} onChange={setHeight} min={2} max={4} />
            </div>
            {stylePicker}
          </DesignBrief>
          {notice && <p role="status">{notice}</p>}
          {previous && (
            <div className="size-heading">
              <button onClick={restore}>Restore previous design</button>
            </div>
          )}
          <div className="finishes" hidden={panel!=="Design"}>
          <label className="size-picker">
            Colour palette
            <select value={paletteId} onChange={event => { setPaletteId(event.target.value); setLocked(true) }}>
              {photoPalette && <option value="photo">Inspiration photo</option>}
              {theme.palettes.map(option => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
          </label>
          <div className="swatches">
            {Object.entries(colors).map(([role, color]) => (
              <span key={role} style={{ backgroundColor: color }} role="img"
                aria-label={role + ' ' + color} title={role + ' · ' + color} />
            ))}
          </div>
          <div className="lighting">
            <label className="size-picker">
              Lighting
              <select value={lighting} onChange={event => setLighting(event.target.value)}>
                <option value="auto">Auto ({lightingPresets[advice.preset].label})</option>
                {Object.entries(lightingPresets).map(([key, preset]) => (
                  <option key={key} value={key}>{preset.label}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="lighting">
            <label className="size-picker">
              Wallpaper &amp; paint
              <select value={finish} onChange={event => setFinish(event.target.value)}>
                <option value="auto">Auto ({finishes[recommended[style]]})</option>
                {Object.entries(finishes).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
            <label className="size-picker">
              Apply to
              <select value={wall} onChange={event => setWall(event.target.value)}>
                <option value="back">Back wall</option>
                <option value="left">Left wall</option>
                <option value="both">Both walls</option>
              </select>
            </label>
          </div>
          </div>
          {!match && !showBed && (
            <p role="status">Bed · minimum 3.4 × 2.3 m</p>
          )}
          {!match && showBed && width < 3.9 && (
            <p role="status">Bedside table · minimum width 3.9 m</p>
          )}
          {!match && depth < 4.6 && (
            <p role="status">Wardrobe · minimum depth 4.6 m</p>
          )}
          {!match && (width < 2.4 || depth < 3.4) && (
            <p role="status">Desk · minimum 2.4 × 3.4 m</p>
          )}
        </div>
        <Suspense fallback={<div role="status" className="stage loading-view">Loading bedroom…</div>}>
        <Room tones={tones} enabled={enabled} lighting={lighting} setIncluded={setIncluded} panel={panel} showPanel={showPanel} match={match} update={setMatch} included={included} rug={rug} wallTarget={wall} wallpaper={finish==='auto'?'':finishes[finish]+' on '+wall+' wall'} instructions={instructions} brief={brief} style={style} doorDistance={doorDistance} windowDistance={windowDistance} backFinish={finishFor(style, finish, wall, 'back')}
          leftFinish={finishFor(style, finish, wall, 'left')}
          light={lightFor(style, lighting)} colors={colors} positions={positions} setPositions={setPositions} turns={turns} setTurns={setTurns}
          sizes={sizes} setSizes={setSizes} width={width} depth={depth} height={height} showBed={showBed}
          showTable={showTable} showWardrobe={showWardrobe} showDesk={showDesk} />
        </Suspense>
      </section>
    </main>
  )
}

export default App

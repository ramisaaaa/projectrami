import Accents from './Accents.jsx'
import {accents} from './styling.js'
import { Furnishing } from './Furnishings.jsx'
import { extras, parts } from './decor.js'
import { photoCamera, openings, clearance } from './photoScene.js'
import PhotoShell from './PhotoShell.jsx'
import LayoutRender from "./LayoutRender.jsx"
import { canUndoMove, improveLayout } from './improveLayout.js'
import { layoutScore } from './layoutScore.js'
import { personalAdvice, recommendations } from './recommendations.js'
import WallSection from './WallSection.jsx'
import { makeTile } from './finishes.js'
import { windowPlacement } from './placementAdvice.js'
import { PaletteContext, usePalette } from './paletteContext.js'
import { walkingRoute } from './walking.js'
import { doorCenter, doorZone, projectedBox, overlaps } from './collision.js'
import { connectDrag, keepInside, furniture, sizeLimits } from './furnitureDrag.js'
import Block from './Block.jsx'
import Desk from './Desk.jsx'
import Bed from './Bed.jsx'
import BedsideTable from './BedsideTable.jsx'
import Wardrobe from './Wardrobe.jsx'
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree, applyProps } from '@react-three/fiber'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { woodTextureArgs } from './wood.js'

function CameraControls({ studio, match, width, depth, height, onSelect, setPositions }) {
  const environment = useThree()

  const scene = environment.scene
  const camera = environment.camera
  const gl = environment.gl
  const invalidate = environment.invalidate

  useImperativeHandle(studio, () => ({camera, scene, gl}), [camera, scene, gl])

  // Widen the view for larger rooms without resetting the orbit angle.
  useEffect(() => {
    if (match?.active) {
      const fit = photoCamera({width,depth,height},match)
      camera.copy(fit)
      invalidate()
      return
    }
    const zoom = Math.min(1, 7 / Math.hypot(width, depth, height))
    applyProps(camera, { zoom })
    camera.updateProjectionMatrix()
    invalidate()
  }, [camera, invalidate, width, depth, height, match])

  useEffect(() => {
    if (match?.active) {
      return connectDrag({ object: camera, domElement: gl.domElement }, scene, onSelect, setPositions)
    }
    camera.position.set(6,7,8)
    applyProps(camera, {fov:38, aspect: gl.domElement.clientWidth / gl.domElement.clientHeight})
    camera.updateProjectionMatrix()
    const controls = new OrbitControls(camera, gl.domElement)
    controls.target.set(0, 1, 0)
    controls.minDistance = 3
    controls.maxDistance = 18
    controls.maxPolarAngle = Math.PI / 2
    controls.screenSpacePanning = false
    controls.maxTargetRadius = 2
    controls.cursor.copy(controls.target)

    // Ask the on-demand canvas to redraw when the camera moves.
    const redraw = () => invalidate()
    controls.addEventListener('change', redraw)
    controls.update()
    const disconnect = connectDrag(controls, scene, onSelect, setPositions)

    return () => {
      disconnect()
      controls.removeEventListener('change', redraw)
      controls.dispose()
    }
  }, [camera, gl, invalidate, scene, onSelect, setPositions, match?.active])

  return null
}

function Floor({ doorway, doorDistance, width, depth }) {
  return (
    <mesh name="room-floor" userData={{ doorDistance, doorway }} receiveShadow position={[0, -0.08, 0]}>
      <boxGeometry args={[width, 0.16, depth]} />
      {/* BoxGeometry uses material 2 for the upward-facing surface. */}
      {[0, 1, 3, 4, 5].map(face => (
        <meshStandardMaterial key={face} attach={`material-${face}`} color="#3a2e1f" />
      ))}
      <meshStandardMaterial attach="material-2" roughness={0.68}>
        <dataTexture
          attach="map"
          args={woodTextureArgs}
          colorSpace={SRGBColorSpace}
          wrapS={RepeatWrapping}
          wrapT={RepeatWrapping}
          repeat={[width / 2, depth / 2]}
          generateMipmaps
          minFilter={LinearMipmapLinearFilter}
          magFilter={LinearFilter}
          anisotropy={4}
          needsUpdate
        />
      </meshStandardMaterial>
    </mesh>
  )
}

function BackWall({ doorDistance, width, depth, height, tile }) {
  const doorHeight = Math.min(2.1, height - 0.15)
  const above = height - doorHeight
  const { wood, accent } = usePalette()

  const center = doorCenter(width, doorDistance)
  // The 1 m gap contains two 5 cm jambs and a 90 cm clear opening.
  const left = center + 0.12 - 0.5
  const right = width - center - 0.5
  return (
    <group position={[center - width / 2, 0, -depth / 2 - 0.06]}>
      <WallSection tile={tile} position={[-0.5 - left / 2, height / 2, 0]} size={[left, height, 0.12]} />
      <WallSection tile={tile} position={[0.5 + right / 2, height / 2, 0]} size={[right, height, 0.12]} />
      <WallSection tile={tile} position={[0, doorHeight + above / 2, 0]} size={[1, above, 0.12]} />

      {/* Frame and a door standing open 90 degrees into the room. */}
      <Block position={[-0.475, doorHeight / 2, 0]} size={[0.05, doorHeight, 0.16]} color={wood} />
      <Block position={[0.475, doorHeight / 2, 0]} size={[0.05, doorHeight, 0.16]} color={wood} />
      <Block position={[0, doorHeight + 0.025, 0.075]} size={[1, 0.05, 0.03]} color={wood} />
      <Block position={[-0.47, doorHeight / 2, 0.53]} size={[0.04, doorHeight - 0.02, 0.9]} color={accent} />
      <Block position={[-0.42, 0.95, 0.9]} size={[0.06, 0.03, 0.13]} color="#524337" />
    </group>
  )
}

function LeftWall({ windowDistance, width, depth, height, tile }) {
  // The window spans the Z axis because this wall runs front to back.
  const { span, offset } = windowPlacement(depth, windowDistance)
  const back = (depth - span) / 2 + offset
  const front = (depth - span) / 2 - offset
  const bottom = 0.85
  const rise = Math.min(1.4, height - bottom - 0.2)
  const above = height - bottom - rise
  const { wood } = usePalette()

  return (
    <group position={[-width / 2 - 0.06, 0, 0]}>
      <WallSection left tile={tile} position={[0, height / 2, (back - depth) / 2]} size={[0.12, height, back]} />
      <WallSection left tile={tile} position={[0, height / 2, (depth - front) / 2]} size={[0.12, height, front]} />
      <WallSection left tile={tile} position={[0, bottom / 2, offset]} size={[0.12, bottom, span]} />
      <WallSection left tile={tile} position={[0, height - above / 2, offset]} size={[0.12, above, span]} />

      {/* Frame coordinates are relative to the centre of the opening. */}
      <group position={[0, bottom + rise / 2, offset]}>
        <Block position={[0, 0, -span / 2 + 0.03]} size={[0.14, rise, 0.06]} color={wood} />
        <Block position={[0, 0, span / 2 - 0.03]} size={[0.14, rise, 0.06]} color={wood} />
        <Block position={[0, rise / 2 - 0.03, 0]} size={[0.14, 0.06, span - 0.12]} color={wood} />
        <Block position={[0, -rise / 2 + 0.03, 0]} size={[0.14, 0.06, span - 0.12]} color={wood} />
        <Block position={[0, 0, 0]} size={[0.1, rise - 0.12, 0.04]} color={wood} />
        {/* Leave the glass out of the shadow map so sunlight passes through. */}
        <mesh>
          <boxGeometry args={[0.01, rise - 0.12, span - 0.12]} />
          <meshStandardMaterial color="#91afc0" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      </group>
      <Block position={[0.135, bottom - 0.03, offset]} size={[0.15, 0.06, span + 0.12]} color={wood} />
    </group>
  )
}

function Walls({ doorDistance, windowDistance, width, depth, height, backFinish, leftFinish }) {
  const colors = usePalette()
  const kind = backFinish === 'paint' ? leftFinish : backFinish
  const tile = useMemo(() => kind === 'paint' ? null : makeTile(kind, colors), [kind, colors])
  return (
    <group>
      <BackWall doorDistance={doorDistance} tile={backFinish === 'paint' ? null : tile} width={width} depth={depth} height={height} />
      <LeftWall windowDistance={windowDistance} tile={leftFinish === 'paint' ? null : tile} width={width} depth={depth} height={height} />
    </group>
  )
}

function Daylight({ light }) {
  return (
    <>
      <hemisphereLight color={light.sky} groundColor={light.ground} intensity={1.65} />
      {/* The sun points toward the origin from outside the left wall. */}
      <directionalLight
        castShadow
        position={[-12, 9, 2]}
        color={light.sun}
        intensity={3}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-normalBias={0.012}
      />
    </>
  )
}

function Selectable({ name, position, rotation, scale, selected, onSelect, children }) {
  const group = useRef(null)
  const invalidate = useThree(state => state.invalidate)

  // Tint every part of the selected item, including nested drawer handles.
  useLayoutEffect(() => {
    group.current.traverse(part => {
      if (part.isMesh) part.material.emissive.set(selected === name ? '#39799b' : '#000000')
    })
    invalidate()
  }, [selected, name, invalidate])

  function handleClick(event) {
    event.stopPropagation()
    if (event.delta <= 2) onSelect(name)
  }

  return <group ref={group} position={position} rotation={rotation} scale={scale} userData={{ furniture: name }} onClick={handleClick}>{children}</group>
}

export default function Room({
  demo=false, tones, enabled=[], lighting, setIncluded, included, rug, wallTarget, wallpaper, panel, showPanel, match, update, instructions, colors, light, backFinish, leftFinish,
  brief, style, doorDistance, windowDistance, width, depth, height, showBed, showTable, showWardrobe, showDesk,
  positions, setPositions, turns, setTurns, sizes, setSizes,
}) {
  const studio = useRef(null)
  const [selected, setSelected] = useState(null)
  const visible = { Bed: showBed, 'Bedside table': showTable, Wardrobe: showWardrobe, Desk: showDesk }
  const added = Object.keys(extras).filter(name=>included?.includes(name) && positions[name])
  for(const name of added) visible[name]=true
  if (selected && !visible[selected]) setSelected(null)
  function clearSelection(event) {
    event.stopPropagation()
    if (event.delta <= 2) setSelected(null)
  }

  const holes = demo ? {window:{side:true,position:[-1.975,1.5,-.414],span:1.22,rise:1.72,sill:.64,offset:-.414,wall:"left"}} : match ? openings({width,depth,height},match) : {}
  const doorway = demo ? null : holes.door ? clearance(holes.door) : match ? null : doorZone(width, depth, doorDistance)
  const [warning, setWarning] = useState(null)
  const layoutKey = JSON.stringify([selected, positions, width, depth, height, doorDistance])
  if (warning && warning.key !== layoutKey) setWarning(null)

  function tryEdit(nextSize, nextTurn, target) {
    const proposed = placement(selected, nextSize, nextTurn, target)
    const box = projectedBox(furniture[selected], proposed)
    if (doorway && overlaps(box, doorway)) {
      setWarning({ key: layoutKey, message: 'Doorway blocked.' })
      return
    }
    const blocker = Object.keys(visible).find(name =>
      visible[name] && name !== selected &&
      overlaps(box, projectedBox(furniture[name], placement(name)))
    )
    if (blocker) {
      setWarning({ key: layoutKey, message: `Not enough space near the ${blocker.toLowerCase()}.` })
      return
    }

    setWarning(null)
    if (target) setPositions(previous => ({ ...previous, [selected]: proposed.position }))
    if (nextTurn !== undefined) setTurns(previous => ({ ...previous, [selected]: nextTurn }))
    if (nextSize) setSizes(previous => ({ ...previous, [selected]: nextSize }))
  }

  function rotate(direction) {
    tryEdit(undefined, ((turns[selected] ?? 0) + direction + 4) % 4)
  }

  function dimensions(name) {
    const requested = sizes[name] ?? furniture[name].size
    return sizeLimits(name, width, depth, height).map((max, i) => Math.min(requested[i], max))
  }

  function resize(axis, value) {
    const next = dimensions(selected)
    next[axis] = value
    tryEdit(next)
  }

  function placement(name, size = dimensions(name), turn = turns[name] ?? 0, target) {
    const count = furniture[name].start + turn
    const scale = size.map((value, i) => value / furniture[name].size[i])
    return {
      position: keepInside(name, target ?? positions[name] ?? initial[name], width, depth, count, scale),
      scale,
      // Clockwise from above is negative around the Y axis.
      rotation: [0, -count * Math.PI / 2, 0],
    }
  }

  const bedX = -0.65
  const bedZ = -depth / 2 + 1.1
  // Move left by half the bed width, a 6 cm gap and half the table width.
  const tableX = bedX - 0.81 - 0.06 - 0.2
  const initial = {
    'Bed': [bedX, 0, bedZ],
    'Bedside table': [tableX, 0, bedZ - 0.75],
    'Wardrobe': [-width / 2 + 0.3, 0, depth / 2 - 0.7],
    'Desk': [width / 2 - 0.4, 0, depth / 2 - 0.8],
  }
  const [showRoute, setShowRoute] = useState(false)
  const boxes = {}
  const heights = {}
  for (const name of Object.keys(visible)) {
    if (!visible[name]) continue
    boxes[name] = projectedBox(furniture[name], placement(name))
    heights[name] = dimensions(name)[1] / 100
  }
  const [spaceError,setSpaceError]=useState('')
  function addExtra(name) {
    for(let z=-depth/2;z<=depth/2;z+=.25) for(let x=-width/2;x<=width/2;x+=.25){
      const next=placement(name,undefined,undefined,[x,0,z])
      const box=projectedBox(furniture[name],next)
      if((doorway && overlaps(box,doorway))||Object.values(boxes).some(b=>overlaps(b,box))) continue
      if(!demo && boxes.Bed && !walkingRoute(width,depth,{...boxes,[name]:box},turns.Bed,doorDistance).length) continue
      setPositions({...positions,[name]:next.position})
      setIncluded([...(included??['Bed','Bedside table','Wardrobe','Desk']),name])
      setSelected(name)
      setSpaceError('')
      return
    }
    setSpaceError('Not enough space for the '+name.toLowerCase()+'.')
  }
  const styling=accents({tones,width,height,depth,style,colors,holes:match||demo?holes:null,boxes,heights,placement,doorDistance,windowDistance,enabled})
  const missing=enabled.filter(key=>!styling.some(item=>key==='objects'?item.kind==='vase':item.kind===key))
  const obstruction = doorway && Object.keys(boxes).find(name => overlaps(boxes[name], doorway))
  const route = match || demo ? null : walkingRoute(width, depth, boxes, turns.Bed, doorDistance)
  const layout = {
    width, depth, doorDistance, windowDistance, boxes, heights, bedTurn: turns.Bed, route, obstruction,
    deskTurn: turns.Desk ?? 0,
  }
  const advice = match || demo ? [] : personalAdvice(recommendations(layout), brief, style, dimensions, route)
  const score = match || demo ? null : layoutScore(layout)
  const [result, setResult] = useState(null)
  const roomKey = JSON.stringify([boxes, heights, turns, width, depth])
  const [lastMove, setLastMove] = useState(null)
  const geometryKey = JSON.stringify([width, depth, height, sizes, turns, visible, doorDistance, windowDistance])
  if (lastMove && !canUndoMove(lastMove, positions, geometryKey)) setLastMove(null)

  function undoMove() {
    setPositions(lastMove.before)
    setLastMove(null)
    setResult(null)
  }

  function improve() {
    const move = improveLayout(layout, (name, target) => {
      const item = placement(name, undefined, undefined, target)
      return { position: item.position, box: projectedBox(furniture[name], item) }
    })
    if (!move) {
      setResult({ key: roomKey, message: 'No better single move found in the positions tried.' })
      return
    }
    setResult(null)
    setSelected(move.name)
    const after = { ...positions, [move.name]: move.position }
    setLastMove({ before: positions, after, geometryKey, name: move.name, score: score.total })
    setPositions(after)
  }
  return (
    <>
      <div className="stage" aria-label="Bedroom preview" role="region">
        <div className="stage-actions">
        {match && <button className="view-mode" onClick={()=>update({...match,active:!match.active})}>
          {match.active ? 'Orbit 3D' : 'Photo angle'}
        </button>}
        {missing.length>0 && panel!=='Room' && <small className="unplaced" role="status">No suitable spot · {missing.join(', ')}</small>}
        {demo||import.meta.env.MODE==="portfolio"?<strong>Editable 3D layout</strong>:<LayoutRender colors={colors} wallpaper={wallpaper} pieces={{...Object.fromEntries(Object.keys(boxes).map(name=>[name,placement(name)])),
          ...(rug==='none'?{}:{Rug:{position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}})}} match={match?.active ? match : null} key={match?.url ?? 'free'} studio={studio} walls={colors.walls} room={{ width, height, depth, style, instructions, styling, rug, wallpaper, wallTarget, lighting:lighting==='auto'?null:lighting+' light' }} />}
        </div>
      <div className="room" style={match?.active ? {aspectRatio:match.aspect, maxWidth:'calc(var(--view-height) * '+match.aspect+')', justifySelf:'center'} : undefined} role="group" aria-label="3D bedroom">
        <Canvas
          shadows
          onPointerMissed={() => setSelected(null)}
          camera={{ position: [6, 7, 8], fov: 38 }}
          frameloop="demand"
        >
          <CameraControls studio={studio} match={match} width={width} depth={depth} height={height} onSelect={setSelected} setPositions={setPositions} />
          <Daylight light={light} />
          {showRoute && route?.map(([x, z]) => (
            <mesh userData={{ editorOnly: true }} key={x + ',' + z} position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
              <circleGeometry args={[0.035, 12]} />
              <meshBasicMaterial color="#a9ebdf" />
            </mesh>
          ))}
          {doorway && (selected || obstruction) && (
            <mesh userData={{ editorOnly: true }} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}
              position={[(doorway.left + doorway.right) / 2, 0.005, (doorway.back + doorway.front) / 2]}>
              <planeGeometry args={[doorway.right - doorway.left, doorway.front - doorway.back]} />
              <meshBasicMaterial color={obstruction ? '#db615a' : '#f1be82'} transparent opacity={0.48} depthWrite={false} />
            </mesh>
          )}
          <PaletteContext.Provider value={colors}>
            <group onClick={clearSelection}>
              <Floor doorway={doorway} doorDistance={doorDistance} width={width} depth={depth} />
              {demo || match ? <PhotoShell {...{width,depth,height,holes,backFinish,leftFinish}} inside={!!match?.active} />
                : <Walls doorDistance={doorDistance} windowDistance={windowDistance} backFinish={backFinish} leftFinish={leftFinish} width={width} depth={depth} height={height} />}
            </group>
            <Accents items={styling} colors={colors} style={style}/>
            {rug!=='none' && <group userData={{floorCovering:true}}>
              {parts('Rug',colors,rug,width,depth).map((part,i)=><Block key={i} {...part} />)}
            </group>}
            {added.map(name=><Selectable key={name} name={name} selected={selected} onSelect={setSelected} {...placement(name)}>
              <Furnishing name={name} colors={colors} style={style}/>
            </Selectable>)}
            {showBed && (
              <Selectable name="Bed" selected={selected} onSelect={setSelected}
                {...placement('Bed')}>
                <Bed style={style} position={[0, 0, 0]} />
              </Selectable>
            )}
            {showTable && (
              <Selectable name="Bedside table" selected={selected} onSelect={setSelected}
                {...placement('Bedside table')}>
                <BedsideTable position={[0, 0, 0]} />
              </Selectable>
            )}
            {showWardrobe && (
              <Selectable name="Wardrobe" selected={selected} onSelect={setSelected}
                {...placement('Wardrobe')}>
                <Wardrobe style={style} position={[0, 0, 0]} rotationY={0} />
              </Selectable>
            )}
            {showDesk && (
              <Selectable name="Desk" selected={selected} onSelect={setSelected}
                {...placement('Desk')}>
                <Desk position={[0, 0, 0]} rotationY={0} />
              </Selectable>
            )}
          </PaletteContext.Provider>
        </Canvas>
        {match?.active && <img className="fit-overlay" alt="" src={match.url} style={{opacity:match.opacity/100}} />}
        {selected && <div className="selection">
          <button onClick={()=>showPanel('Furniture')}>Edit {selected.toLowerCase()} · {(turns[selected] ?? 0) * 90}°</button>
            <>
              <button aria-label="Rotate left 90 degrees" onClick={() => rotate(-1)}>↶</button>
              <button aria-label="Rotate right 90 degrees" onClick={() => rotate(1)}>↷</button>
              <button onClick={() => setSelected(null)}>Done</button>
            </>
        </div>}
      </div>
      </div>
      <div className="size-panel" hidden={panel!=='Furniture'}>
        {!match && <label className="size-picker">Add furniture
          <select value="" onChange={event=>addExtra(event.target.value)}>
            <option value="" disabled>Choose a piece</option>
            {Object.keys(extras).filter(name=>!visible[name]).map(name=><option key={name}>{name}</option>)}
          </select>
        </label>}
        {!match && spaceError && <small role="alert">{spaceError}</small>}
        {selected && extras[selected] && <div className="size-heading"><button onClick={()=>{
          const remaining={...positions}
          delete remaining[selected]
          setPositions(remaining)
          setIncluded(included.filter(name=>name!==selected))
          setSelected(null)
          setSpaceError('')
        }}>Remove {selected.toLowerCase()}</button></div>}
        {!match && score && (
          <details className="score">
            <summary>Layout score <strong>{score.total}/100</strong></summary>
            {score.checks.map(check => (
              <div className="score-row" key={check.label}>
                <span>{check.label}</span>
                <span>{check.passed ? check.weight : 0} / {check.weight}</span>
              </div>
            ))}
          </details>
        )}
        {lastMove && (
          <div className="size-heading">
            <small role="status">Moved {lastMove.name.toLowerCase()} · {lastMove.score} → {score?.total}/100</small>
            <button onClick={undoMove}>Undo move</button>
          </div>
        )}
        {!match && score && score.total < 100 && (
          <div className="size-heading">
            <button onClick={improve}>Improve layout</button>
            {result?.key === roomKey && <small role="status">{result.message}</small>}
          </div>
        )}
        {!match && route && !obstruction && (
          <div className="size-heading">
            <small role="status">{route.length ? '60 cm path to bed available' : 'No 60 cm path to bed found'}</small>
            {route.length > 0 && (
              <button aria-pressed={showRoute} onClick={() => setShowRoute(!showRoute)}>
                {showRoute ? 'Hide path' : 'Show path'}
              </button>
            )}
          </div>
        )}
        <label className="size-picker">
          Edit furniture
          <select value={selected ?? ''} onChange={event => setSelected(event.target.value || null)}>
            <option value="">Choose furniture</option>
            {showBed && <option>Bed</option>}
            {showTable && <option>Bedside table</option>}
            {showWardrobe && <option>Wardrobe</option>}
            {showDesk && <option>Desk</option>}
            {added.map(name=><option key={name}>{name}</option>)}
          </select>
        </label>
        {selected && (
          <>
            {warning && (
              <div role="status">{warning.message}</div>
            )}
            <div className="size-heading">
              <strong>{selected} size</strong>
              <button onClick={() => tryEdit(furniture[selected].size)}>
                Reset size
              </button>
            </div>
            {[0,2].map(axis=>{
              const point=placement(selected).position
              const span=axis===0 ? width : depth
              const limit=sign=>placement(selected,undefined,undefined,[sign*width,0,sign*depth]).position[axis]+span/2
              const label=axis===0 ? 'From left' : 'From back'
              return <label className="dimension" key={axis}>{label}
                <input type="range" aria-label={selected+' '+label} min={limit(-1)} max={limit(1)} step=".01"
                  value={point[axis]+span/2} onChange={event=>{
                    const target=[...point]
                    target[axis]=event.target.valueAsNumber-span/2
                    tryEdit(undefined,undefined,target)
                  }} />
                <span>{(point[axis]+span/2).toFixed(2)} m</span>
              </label>
            })}
            {['Width', 'Height', 'Depth'].map((label, i) => (
              <label className="dimension" key={label}>
                {label}
                <input type="range" aria-label={selected + ' ' + label}
                  min={Math.ceil(furniture[selected].size[i] / 2)}
                  max={sizeLimits(selected, width, depth, height)[i]}
                  value={dimensions(selected)[i]}
                  onChange={event => resize(i, event.target.valueAsNumber)} />
                <span>{dimensions(selected)[i]} cm</span>
              </label>
            ))}
          </>
        )}
        {!match && advice.length>0 && <details className="placement-tips">
          <summary>Recommendations</summary>
          {advice.map(({ name, action }) => (
            <div className="recommendation" key={name}>
              <span data-action={action}>{action}</span>
              <b>{name}</b>
            </div>
          ))}
        </details>}
      </div>
    </>
  )
}

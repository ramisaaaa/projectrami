import { openings } from './photoScene.js'

export default function CameraFit({ match, update, room, refit }) {
  const { pose, original, corrections } = match
  const estimates = openings(room, match)
  function change(key, value) {
    update({ ...match, pose: { ...pose, [key]: value } })
  }
  function correct(name, values) {
    update({ ...match, corrections: { ...corrections, [name]:values } })
  }
  return <details className="camera-fit">
    <summary>Camera &amp; openings</summary>
    <label>Photo overlay · {match.opacity}%
      <input type="range" value={match.opacity} onChange={e=>update({...match,opacity:+e.target.value})} />
    </label>
    <div>
      {[
        ['x','Side position',-.48,.48,.01,room.width,'m'],
        ['z','Front / back',-.48,.485,.005,room.depth,'m'],
        ['eye','Camera height',.5,room.height-.1,.01,1,'m'],
        ['yaw','Pan',-85,85,.5,1,'°'],['down','Tilt down',-40,60,.5,1,'°'],
        ['fov','Field of view',30,110,.5,1,'°'],
      ].map(([key,label,min,max,step,scale,unit])=><label key={key}>
        {label} · {(pose[key]*scale).toFixed(2)}{unit}
        <input type="range" {...{min,max,step}} value={pose[key]} onChange={e=>change(key,+e.target.value)} />
      </label>)}
      {['door','window'].map(name=>{
        const item = estimates[name]
        return <div key={name}>
          <label>{name} wall
            <select value={corrections[name]?.wall ?? 'auto'} onChange={e=>correct(name,e.target.value==='auto'?{}:{wall:e.target.value,offset:0,span:1})}>
              <option value="auto">Detected · {match.regions[name] ? item?.wall ?? 'review' : 'unseen'}</option>
              {['back','left','right','front','none'].map(w=><option key={w}>{w}</option>)}
            </select>
          </label>
          {item && <>
            <label>Offset · {item.offset.toFixed(2)} m<input type="range" min={-item.limit} max={item.limit} step=".01" value={item.offset}
              onChange={e=>correct(name,{...corrections[name],offset:+e.target.value})} /></label>
            <label>Width · {item.span.toFixed(2)} m<input type="range" min=".45" max={(item.side?room.depth:room.width)-.1} step=".01" value={item.span}
              onChange={e=>correct(name,{...corrections[name],span:+e.target.value})} /></label>
          </>}
        </div>
      })}
      <button type="button" onClick={()=>update({...match,pose:original,corrections:{}})}>Reset camera fit</button>
      <button type="button" onClick={()=>refit(match)}>Refit furniture from detections</button>
      <img src={match.depth} alt="Estimated depth, lighter surfaces are closer" />
      <small>Depth map</small>
    </div>
  </details>
}

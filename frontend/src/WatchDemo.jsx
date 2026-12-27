import {useRef} from 'react'
import './WatchDemo.css'

export default function WatchDemo(){
  const dialog=useRef(null)
  const player=useRef(null)
  function watch(){
    dialog.current.showModal()
    const video=player.current
    video.src='/tour.mp4'
    video.play().catch(()=>{/* Native controls remain available if playback is blocked. */})
  }
  function stop(){
    const video=player.current
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  return <>
    <button className="watch-demo" type="button" aria-haspopup="dialog" onClick={watch}>
      <span aria-hidden="true">▶</span> Watch demo
    </button>
    <dialog className="tour-dialog" ref={dialog} onClose={stop} aria-label="Bedroom studio walkthrough">
      <div>Bedroom studio · 36s
        <button type="button" onClick={()=>dialog.current.close()}>Close ×</button>
      </div>
      <video ref={player} playsInline controls preload="none" aria-label="Bedroom walkthrough with 3D orbit, camera view and AI render"/>
    </dialog>
  </>
}

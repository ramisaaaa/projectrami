import { extras } from './decor.js'
import { doorZone, footprint, slide } from './collision.js'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'

// Local dimensions in centimetres, including handles. Angles use clockwise quarter turns.
export const furniture = {
  ...Object.fromEntries(Object.entries(extras).map(([name,size])=>[name,{size,start:0,reach:size[2]/2}])) ,
  Bed: { size: [162, 110, 212], start: 0, reach: 106 },
  'Bedside table': { size: [40, 55, 38], start: 0, reach: 20 },
  Wardrobe: { size: [120, 195, 62], start: -1, reach: 34 },
  Desk: { size: [120, 75, 60], start: 1, reach: 30 },
}

export function sizeLimits(name, width, depth, height) {
  const { size, reach } = furniture[name]
  // Reserve enough space for either orientation, even after the next turn.
  const span = Math.min(width, depth) * 100
  const roomLimits = [span, height * 100, span * size[2] / (2 * reach)]
  return size.map((value, i) => Math.floor(Math.min(value * 1.5, roomLimits[i]) + 1e-8))
}

export function keepInside(name, [x, , z], width, depth, turns, scale) {
  const { size, reach } = furniture[name]
  const a = size[0] * scale[0] / 200
  const b = reach * scale[2] / 100
  // At 90° and 270° the long and short edges swap axes.
  const [halfX, halfZ] = turns % 2 === 0 ? [a, b] : [b, a]
  const limitX = width / 2 - halfX
  const limitZ = depth / 2 - halfZ
  return [Math.max(-limitX, Math.min(limitX, x)), 0, Math.max(-limitZ, Math.min(limitZ, z))]
}

export function connectDrag(controls, scene, onSelect, setPositions) {
  const canvas = controls.domElement
  const raycaster = new Raycaster()
  let drag = null

  function pointerRay(event) {
    const rect = canvas.getBoundingClientRect()
    const pointer = new Vector2(
      2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height,
    )
    raycaster.setFromCamera(pointer, controls.object)
    return raycaster.ray
  }

  function start(event) {
    if (drag || !event.isPrimary || event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey) return
    pointerRay(event)
    const [hit] = raycaster.intersectObjects(scene.children)
    if (!hit) return

    // Walk up from the clicked part to its furniture group.
    let item = hit.object
    while (item && !item.userData.furniture) item = item.parent
    if (!item) return

    const name = item.userData.furniture
    const obstacles = scene.children
      .filter(child => child !== item && child.userData.furniture)
      .map(footprint)
    const floor = scene.getObjectByName('room-floor')
    const room = floor.geometry.parameters
    if (floor.userData?.doorway !== null) obstacles.push(floor.userData?.doorway ?? doorZone(room.width, room.depth, floor.userData?.doorDistance))
    drag = {
      obstacles,
      box: footprint(item),
      centre: item.position.clone(),
      room,
      turns: Math.round(-item.rotation.y / (Math.PI / 2)),
      scale: item.scale.toArray(),
      id: event.pointerId,
      name,
      plane: new Plane(new Vector3(0, 1, 0), -hit.point.y),
      offset: item.position.clone().sub(hit.point),
    }
    canvas.setPointerCapture(event.pointerId)
    controls.enabled = false
    canvas.style.cursor = 'grabbing'
    onSelect(name)
  }

  function move(event) {
    if (event.pointerId !== drag?.id) return
    const point = pointerRay(event).intersectPlane(drag.plane, new Vector3())
    if (!point) return
    point.add(drag.offset)
    const { name, box, obstacles, centre, room, turns, scale } = drag
    const [x, , z] = keepInside(name, point.toArray(), room.width, room.depth, turns, scale)
    const [dx, dz] = slide(box, obstacles, x - centre.x, z - centre.z)
    centre.x += dx
    centre.z += dz
    box.left += dx
    box.right += dx
    box.back += dz
    box.front += dz
    const position = centre.toArray()
    setPositions(previous => ({ ...previous, [name]: position }))
  }

  function finish(event) {
    if (!drag || (event.pointerId != null && event.pointerId !== drag.id)) return
    const { id } = drag
    drag = null
    controls.enabled = true
    canvas.style.cursor = ''
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }

  // Capture phase runs before OrbitControls handles the same press.
  canvas.addEventListener('pointerdown', start, true)
  canvas.addEventListener('pointermove', move)
  const endings = ['pointerup', 'pointercancel', 'lostpointercapture']
  endings.forEach(type => canvas.addEventListener(type, finish))
  window.addEventListener('blur', finish)
  return () => {
    finish({})
    canvas.removeEventListener('pointerdown', start, true)
    canvas.removeEventListener('pointermove', move)
    endings.forEach(type => canvas.removeEventListener(type, finish))
    window.removeEventListener('blur', finish)
  }
}

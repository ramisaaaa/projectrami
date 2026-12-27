import {protectPixels} from './renderBrief.js'
import { photoCamera } from './photoScene.js'
import {
  BoxGeometry, Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  ShaderMaterial, SRGBColorSpace, WebGLRenderTarget,
} from 'three'

export function interiorCamera({ width, depth, height }) {
  const camera = new PerspectiveCamera(68, 4 / 3, 0.03, 40)
  camera.position.set(width * 0.12, Math.min(1.55, height * 0.7), depth / 2 - 0.04)
  camera.lookAt(0, 0.9, -depth / 4)
  return camera
}

export function pixels(gl, scene, camera, width, height, depth) {
  const target = new WebGLRenderTarget(width, height)
  if (!depth) target.texture.colorSpace = SRGBColorSpace
  const previous = gl.getRenderTarget()
  const data = new Uint8Array(width * height * 4)
  try {
    gl.setRenderTarget(target)
    gl.render(scene, camera)
    gl.readRenderTargetPixels(target, 0, 0, width, height, data)
  } finally {
    gl.setRenderTarget(previous)
    target.dispose()
  }

  // WebGL starts at the bottom left. PNG starts at the top left.
  const output = new Uint8ClampedArray(data.length)
  let low = 255, high = 0
  if (depth) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i]) low = Math.min(low, data[i])
      high = Math.max(high, data[i])
    }
    if (low >= high) throw new Error('Aim the camera at the room to capture depth.')
  }
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % width
    const y = height - 1 - Math.floor(i / (4 * width))
    const j = (y * width + x) * 4
    if (depth) {
      const value = data[i] ? 32 + 223 * (data[i] - low) / (high - low) : 0
      output[j] = output[j + 1] = output[j + 2] = value
    } else {
      output.set(data.subarray(i, i + 3), j)
    }
    output[j + 3] = 255
  }
  return output
}

export function png(data, width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0)
  return canvas.toDataURL()
}

export function captureRoom(state, room, inside, match, additionsOnly = false) {
  if (!state) throw new Error('Wait for the room to load and retry.')
  const { gl, scene } = state
  const camera = match ? photoCamera(room,match) : inside ? interiorCamera(room) : state.camera.clone()
  const size = ratio => Math.max(128, 8 * Math.round(72 * Math.min(1, ratio)))
  const width = size(camera.aspect), height = size(1 / camera.aspect)
  if (match && (camera.aspect > 4 || camera.aspect < .25)) throw Error('Use a less panoramic photo.')
  const background = scene.background, override = scene.overrideMaterial
  const hidden = [], highlights = new Map(), panels = []
  const depthMaterial = new ShaderMaterial({
    uniforms: { range: { value: camera.position.length() + Math.hypot(room.width, room.depth, room.height) } },
    vertexShader: `varying float distanceZ;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        distanceZ = -p.z;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying float distanceZ;
      uniform float range;
      void main() { gl_FragColor = vec4(vec3(1. - distanceZ / range), 1.); }`,
  })
  function panel(dimensions, position) {
    const mesh = new Mesh(new BoxGeometry(...dimensions), new MeshStandardMaterial({ color: room.walls }))
    mesh.position.set(...position)
    panels.push(mesh)
    scene.add(mesh)
  }
  try {
    scene.traverse(node => {
      if (node.visible && node.userData.editorOnly) {
        hidden.push(node)
        node.visible = false
      }
      const glow = node.material?.emissive
      if (glow && glow.getHex() === 0x39799b) {
        highlights.set(glow, glow.clone())
        glow.set(0)
      }
    })
    if (inside) {
      panel([0.1, room.height, room.depth], [room.width / 2 + 0.05, room.height / 2, 0])
      panel([room.width, 0.1, room.depth], [0, room.height + 0.05, 0])
    }
    scene.background = new Color(0xe2ebef)
    const photo = png(pixels(gl, scene, camera, width, height, false), width, height)
    scene.background = new Color(0)
    scene.overrideMaterial = depthMaterial
    const depth_map = png(pixels(gl, scene, camera, width, height, true), width, height)
    if (!match) return { photo, depth_map }
    // Render the same depth-tested geometry. Black objects still occlude the rug.
    const materials = new Map()
    const masks = [0x000000,0xffffff,0x606060,0x303030,0xa0a0a0,0xb4b4b4,0xc8c8c8].map(color=>
      new MeshBasicMaterial({color,toneMapped:false}))
    try {
      scene.overrideMaterial = null
      scene.traverse(node=>{
        if(!node.isMesh) return
        let parent=node
        while(parent && !parent.userData.accentMask && !parent.userData.furniture && !parent.userData.floorCovering) parent=parent.parent
        const name=parent?.userData.floorCovering?'Rug':parent?.userData.furniture
        const existing=name && match.items.some(item=>item.box && item.name===name.toLowerCase())
        const side=node.userData.wall
        const wall=side && room.wallpaper && (room.wallTarget===side || room.wallTarget==='both')
        const index=wall ? 3 : name==='Rug' ? 2 : name && !(existing && (additionsOnly || room.keep?.includes(name.toLowerCase()))) ? 1 : 0
        materials.set(node,node.material)
        const accessory=parent?.userData.accentMask
        node.material=masks[accessory ? (accessory===160?4:accessory===180?5:6) : index]
      })
      const silhouette = png(pixels(gl, scene, camera, width, height, false), width, height)
      return { photo, depth_map, silhouette }
    } finally {
      materials.forEach((material,node)=>{node.material=material})
      masks.forEach(material=>material.dispose())
    }
  } finally {
    scene.background = background
    scene.overrideMaterial = override
    hidden.forEach(node => { node.visible = true })
    highlights.forEach((color, glow) => glow.copy(color))
    panels.forEach(mesh => {
      scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
    depthMaterial.dispose()
  }
}


export async function photoLayers(pair, match, additionsOnly,keep=[]) {
  const frame = new Image()
  frame.src = pair.photo
  await frame.decode()
  async function scale(url, smooth) {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = frame.naturalWidth
    canvas.height = frame.naturalHeight
    const context = canvas.getContext('2d')
    context.imageSmoothingEnabled = smooth
    context.drawImage(image,0,0,canvas.width,canvas.height)
    if (url === match.surfaces && (additionsOnly || keep.length)) {
      const patch = context.getImageData(0,0,canvas.width,canvas.height)
      protectPixels(patch.data,additionsOnly,keep)
      context.putImageData(patch,0,0)
    }
    return canvas.toDataURL()
  }
  const [relative, surfaces] = await Promise.all([
    scale(match.depth,true), scale(match.surfaces,false),
  ])
  return {...pair, source:match.url, relative, surfaces}
}

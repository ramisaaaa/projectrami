import { Headboard, Linen } from './Furnishings.jsx'
import { mix, usePalette } from './paletteContext.js'
import { useMemo } from 'react'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import Block from './Block.jsx'

function SoftLayer({position,size,radius,color}){
  const [width,height,depth]=size
  const geometry=useMemo(()=>{
    const geo=new RoundedBoxGeometry(width,height,depth,8,radius)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),y=p.getY(i)
      if(y<=0) continue
      const folds=Math.sin(x*24+z*3)+.4*Math.sin(x*63-z*9)+.45*Math.cos(z*27+x*3)
      const edge=(x*2/width)**4
      p.setY(i,y+(y/height)*(.008*folds+.017*(1-edge)-.035*edge))
    }
    geo.computeVertexNormals()
    return geo
  },[width,height,depth,radius])
  return (
    <mesh geometry={geometry} position={position} castShadow receiveShadow>
      <Linen color={color} />
    </mesh>
  )
}

function Bedding() {
  const { walls, bedding, accent } = usePalette()
  return (
    <group position={[0, 0.33, 0]}>
      {/* Heights here are measured from the top of the slats. */}
      <SoftLayer position={[0, 0.11, 0]} size={[1.5, 0.22, 2]} radius={0.05} color="#fffaf0" />
      {[-0.36, 0.36].map(x => (
        <SoftLayer key={x} position={[x, 0.31, -0.735]} size={[0.67, 0.18, 0.42]} radius={0.09} color="#fffdf8" />
      ))}

      {/* Duvet, folded edge and a throw at the foot. */}
      <SoftLayer position={[0, 0.28, 0.26]} size={[1.58, 0.12, 1.5]} radius={0.06} color={bedding} />
      <SoftLayer position={[0, 0.365, -0.36]} size={[1.56, 0.05, 0.24]} radius={0.025} color={mix(bedding, walls, 0.4)} />
      <SoftLayer position={[0, 0.37, 0.68]} size={[1.6, 0.06, 0.43]} radius={0.03} color={accent} />
    </group>
  )
}

// The origin is on the floor, halfway between the four legs.
export default function Bed({ position, style }) {
  const colors = usePalette()
  const {wood}=colors
  const legs = [[-0.74, -0.94], [0.74, -0.94], [-0.74, 0.94], [0.74, 0.94]]

  return (
    <group position={position}>
      {legs.map(([x, z]) => (
        <Block key={`${x},${z}`} position={[x, 0.09, z]} size={[0.08, 0.18, 0.08]} color={wood} />
      ))}

      {/* Side rails, footboard and headboard */}
      <Block position={[-0.78, 0.26, 0]} size={[0.06, 0.16, 2]} color={wood} />
      <Block position={[0.78, 0.26, 0]} size={[0.06, 0.16, 2]} color={wood} />
      <Block position={[0, 0.26, 1.03]} size={[1.62, 0.16, 0.06]} color={wood} />
      <Headboard style={style} colors={colors}/>

      {/* Fourteen evenly spaced mattress supports. */}
      {Array.from({ length: 14 }, (_, i) => (
        <Block key={i} position={[0, 0.31, (i - 6.5) * 0.14]} size={[1.5, 0.04, 0.1]} color={mix(wood, '#ffffff', 0.15)} />
      ))}
      <Bedding />
    </group>
  )
}

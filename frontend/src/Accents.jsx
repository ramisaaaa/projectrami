import {useMemo} from 'react'
import {LatheGeometry,Vector2,DoubleSide} from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {Linen} from './Furnishings.jsx'
import Block from './Block.jsx'

function Cushion({color}){
  const geometry=useMemo(()=>{
    const g=new RoundedBoxGeometry(1,1,1,6,.22)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      p.setXYZ(i,x*(.91+.34*y*y),y*(.91+.34*x*x),z*(1-.78*(x*x+y*y)))
    }
    g.computeVertexNormals()
    return g
  },[])
  return <mesh geometry={geometry} rotation={[-.16,0,0]} castShadow receiveShadow><Linen color={color}/></mesh>
}
function Vase({color}){
  const geometry=useMemo(()=>new LatheGeometry([[0,-.5],[.33,-.5],[.46,-.33],[.5,-.03],[.45,.14],[.2,.33],[.18,.49],[.13,.49],[.12,.28]].map(([x,y])=>new Vector2(x,y)),40),[])
  return <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial side={DoubleSide} color={color} roughness={.34}/></mesh>
}
function Panel({color}){
  return Array.from({length:9},(_,i)=><mesh key={i} castShadow receiveShadow position={[(i-4)/9,0,0]}>
    <cylinderGeometry args={[.053,.067,1,12]}/><Linen color={color}/>
  </mesh>)
}
function Artwork({colors,style,color}){
  const dark=style==='industrial'
  return <>
    <Block size={[1,1,.7]} color={color}/>
    <Block position={[0,0,.36]} size={[.95,.93,.07]} color={dark?'#42413d':'#f6f1e6'}/>
    <mesh position={[-.105,.067,.414]}><circleGeometry args={[.225,48]}/><meshStandardMaterial color={style==='boho'?'#bd7650':colors.accent}/></mesh>
    <mesh position={[.087,-.078,.43]} rotation={[0,0,-.48]}>
      <planeGeometry args={[.36,.42]}/><meshStandardMaterial color={colors.bedding}/>
    </mesh>
    {Array.from({length:6},(_,i)=><mesh key={i} position={[.105,.04,.45]}>
      <ringGeometry args={[.13+i*.021,.136+i*.021,60,1,-.38,Math.PI*1.36]}/>
      <meshStandardMaterial color={dark?'#eadfcc':color}/>
    </mesh>)}
  </>
}
export default function Accents({items,colors,style}){
  return items.map(({kind,mask,position,size,color,rotation},i)=>
    <group key={kind+i} userData={{accentMask:mask}} position={position} scale={size} rotation={[0,rotation,0]}>
      {kind==='art'?<Artwork {...{colors,style,color}}/>:
        kind==='mirror'?<>
          <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.5,.5,.85,64]}/><meshStandardMaterial color={color} metalness={.36}/></mesh>
          <mesh position={[0,0,.44]}><circleGeometry args={[.452,64]}/><meshStandardMaterial color="#b3cbd4" roughness={.1} metalness={.28}/></mesh>
          <mesh position={[0,0,.46]} rotation={[0,0,-.55]}><planeGeometry args={[.075,.8]}/><meshStandardMaterial color="#dde8ed"/></mesh>
        </>:kind==='curtains'?<Panel color={color}/>:kind==='vase'?<Vase color={color}/>:
        kind==='cushions'?<Cushion color={color}/>:<Block size={[1,1,1]} color={color}/>}
    </group>)
}

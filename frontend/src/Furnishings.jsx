import { extend } from '@react-three/fiber'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RepeatWrapping } from 'three'
import Block from './Block.jsx'
import { parts } from './decor.js'
import { mix } from './paletteContext.js'

const Rounded = extend(RoundedBoxGeometry)
// A repeating warp and weft height map, in local UV coordinates.
const yarn=new Uint8Array(64*64*4)
for(let y=0;y<64;y++) for(let x=0;x<64;x++){
  const i=(y*64+x)*4
  const phase=(Math.floor(x/4)+Math.floor(y/4))%2?x:y
  yarn[i]=yarn[i+1]=yarn[i+2]=Math.round(125+85*Math.sin(phase*Math.PI/2)+18*Math.cos((x+y)*Math.PI/4))
  yarn[i+3]=255
}

export function Linen({color}){
  return <meshStandardMaterial color={color} roughness={.92} bumpScale={.003}>
    <dataTexture attach="bumpMap" args={[yarn,64,64]} repeat={[10,10]}
      wrapS={RepeatWrapping} wrapT={RepeatWrapping} needsUpdate />
  </meshStandardMaterial>
}

function Round({position,size,color,radius=.024,fabric}){
  return <mesh position={position} castShadow receiveShadow>
    <Rounded args={[...size,2,radius]}/>
    {fabric?<Linen color={color}/>:<meshStandardMaterial color={color} roughness={.56}/>}
  </mesh>
}

function Turned({position,top,base=top,height,color,metal=false,lit=false}){
  return <mesh position={position} castShadow receiveShadow>
    <cylinderGeometry args={[top,base,height,36]}/>
    <meshStandardMaterial color={color} roughness={metal ? .32:.77} metalness={metal ? .6:0}
      emissive={lit?'#ffc274':'#000000'} emissiveIntensity={.36}/>
  </mesh>
}

export function Headboard({style,colors}){
  const {wood,accent,bedding}=colors
  if(style==='modern')return <group>
    {Array.from({length:9},(_,i)=><Round key={i} position={[(i-4)*.18,.64,-1.03]}
      size={[.179,.92,.06]} color={mix(accent,bedding,.34)} fabric />)}
  </group>
  if(style==='minimalist')return <Round position={[0,.55,-1.03]} size={[1.62,.74,.06]} color={wood}/>
  const metal=style==='industrial',cane=style==='boho'
  const count=metal?9:cane?32:16
  return <group>
    {[-.775,.775].map(x=><Turned key={x} position={[x,.64,-1.03]} top={.03} height={.92}
      color={metal?'#343438':wood} metal={metal}/>)}
    {[.36,1.055].map(y=><Round key={y} position={[0,y,-1.03]} size={[1.6,.08,.06]} color={metal?'#363533':wood}/>)}
    {Array.from({length:count},(_,i)=><Turned key={i} position={[(i/(count-1)-.5)*1.41,.7,-1.03]}
      top={metal ? .012:cane ? .018:.022} height={.66} color={metal?'#343438':wood} metal={metal}/>)}
    {cane&&Array.from({length:10},(_,i)=><Block key={i} position={[0,.42+i*.062,-1.009]}
      size={[1.5,.014,.01]} color={mix(wood,bedding,.4)}/>)}
  </group>
}

export function Furnishing({name,colors,style}){
  const {wood,accent,bedding}=colors
  const hardware=style==='industrial'?'#333337':'#95714e'
  if(name==='Plant')return <group>
    <Turned position={[0,.16,0]} top={.157} base={.113} height={.32} color="#b77555"/>
    <Turned position={[0,.31,0]} top={.172} height={.05} color="#c68967"/>
    <Turned position={[0,.337,0]} top={.15} height={.008} color="#473327"/>
    <Turned position={[0,.67,0]} top={.005} base={.015} height={.68} color="#566939"/>
    {Array.from({length:16},(_,i)=><group key={i} rotation={[0,i*2.4,0]} position={[0,.39+i*.039,0]}>
      <mesh position={[.109,.045,0]} rotation={[.23,.1,.38]} scale={[.139,.012,.059]} castShadow>
        <sphereGeometry args={[1,18,10]}/><meshStandardMaterial color={['#477047','#75905a','#386344'][i%3]}/>
      </mesh>
    </group>)}
  </group>
  if(name==='Floor lamp')return <group>
    <Turned position={[0,.022,0]} top={.14} base={.16} height={.044} color={hardware} metal/>
    <Turned position={[0,.72,0]} top={.012} height={1.41} color={hardware} metal/>
    <Turned position={[0,1.43,0]} top={style==='modern' ? .22:.145} base={.22} height={.3} color="#fff0cd" lit/>
    <pointLight color="#ffc588" position={[0,1.24,0]} intensity={1.8} distance={2.4}/>
  </group>
  if(name==='Ottoman') return <group>
    <Turned position={[0,.035,0]} top={.25} height={.07} color={wood}/>
    <Turned position={[0,.195,0]} top={.31} height={.29} color={accent}/>
    <Turned position={[0,.343,0]} top={.311} height={.014} color={mix(accent,bedding,.5)}/>
    <Turned position={[0,.395,0]} top={.303} base={.31} height={.09} color={accent}/>
  </group>
  if(name==='Sideboard')return <group>
    {[-.58,.58].flatMap(x=>[-.15,.15].map(z=><Turned key={x+','+z} position={[x,.09,z]} top={.028} base={.017} height={.18} color={hardware}/>))}
    <Round position={[0,.47,-.02]} size={[1.4,.6,.4]} color={wood}/>
    {[-1,0,1].map(i=><group key={i} position={[i*.456,.47,.19]}>
      <Round size={[.45,.55,.025]} color={style==='modern'?bedding:wood} radius={.008}/>
      <Block position={[0,.18,.019]} size={[.13,.013,.02]} color={hardware}/>
    </group>)}
  </group>
  return parts(name,colors).map((part,i)=><Round key={i} {...part} fabric={part.color===accent} radius={.016}/>)
}

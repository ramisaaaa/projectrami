import { usePalette } from './paletteContext.js'
import Block from './Block.jsx'

export default function Wardrobe({ position, rotationY, style }) {
  const { wood, walls } = usePalette()

  const panel=style==='industrial'||style==='boho'?wood:walls
  const hardware=style==='industrial'?'#292728':style==='modern'?'#b2955f':'#78523c'
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Recessed oak base and full-height cabinet */}
      <Block position={[0, 0.05, 0]} size={[1.12, 0.1, 0.5]} color={wood} />
      <Block position={[0, 1.025, 0]} size={[1.2, 1.85, 0.56]} color={wood} />

      {/* The doors face local +Z before the group rotates. */}
      {[-1, 1].map(side => (
        <group key={side}>
          <Block position={[side * 0.293, 1.025, 0.29]} size={[0.576, 1.81, 0.02]} color={panel} />
          {style==='boho'&&Array.from({length:14},(_,i)=><Block key={i}
            position={[side*.293+(i-6.5)*.036,1.025,.306]} size={[.014,1.67,.012]} color={wood}/>)}
          {style==='industrial'&&[-.25,.25].map(x=><Block key={x}
            position={[side*.293+x,1.025,.302]} size={[.022,1.81,.014]} color={hardware}/>)}
          <Block position={[side * 0.045, 1, 0.32]} size={[0.022, 0.26, 0.04]} color={hardware} />
        </group>
      ))}
    </group>
  )
}

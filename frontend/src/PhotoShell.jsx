import Block from './Block.jsx'
import { usePalette } from './paletteContext.js'
import { useMemo } from 'react'
import { makeTile } from './finishes.js'
import WallSection from './WallSection.jsx'

export default function PhotoShell({ width, depth, height, holes, backFinish, leftFinish, inside }) {
  const colors = usePalette()
  const kind = backFinish === 'paint' ? leftFinish : backFinish
  const tile = useMemo(()=>kind==='paint' ? null : makeTile(kind, colors),[kind,colors])
  return <>
    <WallSection position={[0,height/2,-depth/2-.06]} size={[width,height,.12]} tile={backFinish==='paint'?null:tile} />
    <WallSection left position={[-width/2-.06,height/2,0]} size={[.12,height,depth]} tile={leftFinish==='paint'?null:tile} />
    {inside && <>
      <Block position={[0,height/2,depth/2+.06]} size={[width,height,.12]} />
      <Block position={[width/2+.06,height/2,0]} size={[.12,height,depth]} />
      <Block position={[0,height+.06,0]} size={[width,.12,depth]} color="#fffaf4" />
    </>}
    {Object.entries(holes).map(([name, {side,position,span,rise,wall}])=>{
      if (!inside && ['right','front'].includes(wall)) return null
      const door = name==='door'
      return <group key={name} position={position} rotation={[0,side ? Math.PI/2 : 0,0]}>
        <Block size={[span,rise,.035]} color={colors.wood} />
        <Block size={[span-.09,rise-.09,.046]} color={door ? colors.accent : '#d2e6ee'} />
        {door ? <Block position={[span*.34,0,0]} size={[.08,.05,.11]} color={colors.wood} />
          : <Block size={[.045,rise,.05]} color={colors.wood} />}
      </group>
    })}
  </>
}

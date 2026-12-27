import { mix, usePalette } from './paletteContext.js'
import Block from './Block.jsx'

export default function Desk({ position, rotationY }) {
  const { wood, bedding } = usePalette()
  const legs = [[-0.54, -0.24], [0.54, -0.24], [-0.54, 0.24], [0.54, 0.24]]

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {legs.map(([x, z]) => (
        <Block key={`${x},${z}`} position={[x, 0.355, z]} size={[0.05, 0.71, 0.05]} color={wood} />
      ))}
      <Block position={[0, 0.73, 0]} size={[1.2, 0.04, 0.6]} color={mix(wood, '#ffffff', 0.15)} />

      {/* Keep the drawer on the right to leave knee space on the left. */}
      <group position={[0.32, 0.635, 0]}>
        <Block position={[0, 0, 0]} size={[0.36, 0.15, 0.5]} color={wood} />
        <Block position={[0, 0, 0.26]} size={[0.34, 0.13, 0.02]} color={bedding} />
        <Block position={[0, 0, 0.285]} size={[0.1, 0.015, 0.03]} color="#78523c" />
      </group>
    </group>
  )
}

import { mix, usePalette } from './paletteContext.js'
import Block from './Block.jsx'

export default function BedsideTable({ position }) {
  const { wood, accent } = usePalette()
  const legs = [[-0.15, -0.13], [0.15, -0.13], [-0.15, 0.13], [0.15, 0.13]]

  return (
    <group position={position}>
      {legs.map(([x, z]) => (
        <Block key={`${x},${z}`} position={[x, 0.15, z]} size={[0.035, 0.3, 0.035]} color={wood} />
      ))}
      {/* Cabinet, drawer front, pull and overhanging top */}
      <Block position={[0, 0.41, -0.01]} size={[0.38, 0.22, 0.32]} color={wood} />
      <Block position={[0, 0.41, 0.16]} size={[0.35, 0.18, 0.02]} color={accent} />
      <Block position={[0, 0.43, 0.185]} size={[0.1, 0.015, 0.03]} color="#524337" />
      <Block position={[0, 0.535, 0]} size={[0.4, 0.03, 0.36]} color={mix(wood, '#ffffff', 0.15)} />
    </group>
  )
}

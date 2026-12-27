import { grainMap } from './grain.js'
import { usePalette } from './paletteContext.js'

export default function Block({ position, size, color }) {
  const { walls,wood } = usePalette()
  return (
    <mesh castShadow receiveShadow position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color ?? walls} map={color===wood?grainMap:null} roughness={color===wood ? .52:.83} />
    </mesh>
  )
}

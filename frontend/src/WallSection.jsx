import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'
import { tileUV } from './finishes.js'
import { usePalette } from './paletteContext.js'

export default function WallSection({ position, size, tile, left = false }) {
  const { walls } = usePalette()
  // BoxGeometry face 0 points along +X and face 4 along +Z.
  const inside = left ? 0 : 4
  return (
    <mesh userData={{wall:left?'left':'back'}} position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      {[0, 1, 2, 3, 4, 5].map(face => (
        <meshStandardMaterial key={tile && face === inside ? 'pattern' : face} attach={`material-${face}`}
          color={tile && face === inside ? '#ffffff' : walls}>
          {tile && face === inside && (
            <dataTexture attach="map" args={tile} {...tileUV(position, size, left)}
              colorSpace={SRGBColorSpace} wrapS={RepeatWrapping} wrapT={RepeatWrapping}
              generateMipmaps minFilter={LinearMipmapLinearFilter} magFilter={LinearFilter} needsUpdate />
          )}
        </meshStandardMaterial>
      ))}
    </mesh>
  )
}

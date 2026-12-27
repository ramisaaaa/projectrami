import { createContext, useContext } from 'react'
import { Color } from 'three'
import { themes } from './themes.js'

export const PaletteContext = createContext(themes.scandinavian.palette)

export function usePalette() {
  return useContext(PaletteContext)
}

// Mix two material colours in the same colour space used by Three.js.
export function mix(a, b, amount) {
  return new Color(a).lerp(new Color(b), amount)
}

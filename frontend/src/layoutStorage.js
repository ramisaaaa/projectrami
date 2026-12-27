import { finishes } from './finishes.js'
import { lightingMode } from './lighting.js'
import { themes, themeKey } from './themes.js'
import { furniture } from './furnitureDrag.js'

const key = 'bedroom-studio:layout:v1'

function validItems(items, check) {
  return items && typeof items === 'object' && !Array.isArray(items) &&
    Object.entries(items).every(([name, value]) =>
      Object.hasOwn(furniture, name) && check(value, furniture[name].size))
}

function validLayout({ width, depth, height, positions, sizes, turns, included }) {
  const roomValue = (n, max) => Number.isInteger(n * 10) && n >= 2 && n <= max
  if (included !== undefined && (!Array.isArray(included) || !included.includes('Bed') ||
    !included.every(name => typeof name === 'string' && Object.hasOwn(furniture, name)))) return false
  return roomValue(width, 8) && roomValue(depth, 8) && roomValue(height, 4) &&
    validItems(positions, p => Array.isArray(p) && p.length === 3 &&
      p.every(Number.isFinite) && p[1] === 0 && Math.abs(p[0]) <= 4 && Math.abs(p[2]) <= 4) &&
    validItems(turns, n => Number.isInteger(n) && n >= 0 && n <= 3) &&
    validItems(sizes, (values, original) => Array.isArray(values) && values.length === 3 &&
      values.every((n, i) => Number.isInteger(n) && n >= original[i] / 2 && n <= original[i] * 1.5))
}

export function loadLayout() {
  const defaults = { finish: 'auto', wall: 'back', lighting: 'auto', style: 'scandinavian', paletteId: themes.scandinavian.palettes[0].id, width: 4, depth: 5, height: 2.7, positions: {}, sizes: {}, turns: {} }
  try {
    const text = window.localStorage.getItem(key)
    if (text === null) return { layout: defaults, status: 'Autosave on' }
    const layout = JSON.parse(text)
    if (validLayout(layout)) {
      if (!Number.isFinite(layout.doorDistance)) delete layout.doorDistance
      if (!Number.isFinite(layout.windowDistance)) delete layout.windowDistance
      const lists = ['owned', 'requested', 'replace']
      if (!lists.every(key => Array.isArray(layout.brief?.[key]) &&
        layout.brief[key].every(name => typeof name === 'string' && /^[a-z ]{1,30}$/.test(name)))) {
        delete layout.brief
      }
      if(layout.tones) layout.tones=Object.fromEntries(Object.entries(layout.tones).filter(([,value])=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)))
      if(layout.accents) layout.accents=Object.fromEntries(Object.entries(layout.accents).filter(([,value])=>typeof value==='boolean'))
      const style = themeKey(layout.style)
      const options = themes[style].palettes
      const roles = ['walls', 'bedding', 'wood', 'accent']
      const validPhoto = roles.every(role => typeof layout.photoPalette?.[role] === 'string' &&
        /^#[0-9a-f]{6}$/i.test(layout.photoPalette[role]))
      if (!validPhoto) delete layout.photoPalette
      const paletteId = validPhoto && layout.paletteId === 'photo' ? 'photo' : options.find(p => p.id === layout.paletteId)?.id ?? options[0].id
      const finish = typeof layout.finish === 'string' && Object.hasOwn(finishes, layout.finish) ? layout.finish : 'auto'
      if(!['woven','runner','border'].includes(layout.rug)) delete layout.rug
      const wall = ['back', 'left', 'both'].includes(layout.wall) ? layout.wall : 'back'
      return { layout: { ...layout, style, paletteId, finish, wall, lighting: lightingMode(layout.lighting) }, status: 'Restored from this browser' }
    }
  } catch {
    // Storage may be unavailable or the stored JSON may be damaged.
  }
  return { layout: defaults, status: 'Could not load layout. Showing defaults.' }
}

export function saveLayout(layout) {
  try {
    window.localStorage.setItem(key, JSON.stringify(layout))
    return { saved: true, status: 'Saved in this browser' }
  } catch {
    return { saved: false, status: 'Changes unsaved. Check browser storage settings.' }
  }
}

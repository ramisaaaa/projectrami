// Keys match the dataset's style folders. These palettes are hand-picked.
const palette = (id, name, walls, bedding, accent, wood) => ({
  id,
  name,
  colors: { walls, bedding, accent, wood },
})

const theme = (name, description, palettes) => ({
  name,
  description,
  palettes,
  palette: palettes[0].colors, // default, for existing code
})

export const themes = {
  scandinavian: theme('Scandinavian', 'Light, airy colours with pale woods.', [
    palette('rose-sky', 'Rose & Sky', '#fffdf8', '#dfb0ac', '#91afc0', '#c69d77'),
    palette('sage-mist', 'Sage Mist', '#f7f8f4', '#b7c4b1', '#d8b48f', '#cfae85'),
    palette('nordic-blue', 'Nordic Blue', '#f4f6f7', '#8fa6b8', '#2f4a5f', '#d2b08c'),
    palette('butter-oat', 'Butter & Oat', '#fbf7ee', '#ecd59a', '#a9a293', '#c8a27a'),
    palette('blush-grey', 'Blush Grey', '#eeedeb', '#e8c6bd', '#7d8287', '#bf9a78'),
  ]),
  boho: theme('Boho', 'Earthy, layered colours with warm woods.', [
    palette('terracotta-olive', 'Terracotta & Olive', '#f5e8d5', '#bf7154', '#81875c', '#b98147'),
    palette('desert-sunset', 'Desert Sunset', '#f8e3cf', '#d9825b', '#8e4a5f', '#a86f42'),
    palette('jungle', 'Jungle', '#efe9d8', '#4f6b4a', '#d29a3a', '#9c6b3f'),
    palette('indigo-market', 'Indigo Market', '#f3ead9', '#3f4f7a', '#c5673f', '#ad7a48'),
    palette('mustard-clay', 'Mustard Clay', '#f4e4c9', '#cf9b3c', '#9d4f3a', '#8d5c36'),
  ]),
  industrial: theme('Industrial', 'Raw neutrals with metal tones and dark woods.', [
    palette('rust-concrete', 'Rust & Concrete', '#c9c6c0', '#42464b', '#ac5636', '#694636'),
    palette('steel-blue', 'Steel Blue', '#bfc3c5', '#3e5566', '#b87945', '#5a4234'),
    palette('brick-loft', 'Brick Loft', '#d8cfc6', '#8c4a3c', '#2f3033', '#6f4b35'),
    palette('olive-iron', 'Olive Iron', '#cbc8bd', '#5b5f45', '#a7622f', '#4f3a2b'),
    palette('monochrome', 'Monochrome', '#b9b9b7', '#2b2c2e', '#7e8083', '#3d302a'),
  ]),
  minimalist: theme('Minimalist', 'Quiet, close tones with light woods.', [
    palette('linen-stone', 'Linen & Stone', '#fafaf7', '#e3ddd2', '#97948c', '#d5c5ae'),
    palette('warm-sand', 'Warm Sand', '#f8f4ed', '#d9c8b0', '#a68e73', '#c9ad8b'),
    palette('cool-cloud', 'Cool Cloud', '#f7f9fa', '#d6dde1', '#8b969e', '#d8cbb8'),
    palette('soft-sage', 'Soft Sage', '#f6f7f2', '#cfd6c6', '#848d7a', '#d2bd9c'),
    palette('ink-paper', 'Ink & Paper', '#fbfbf9', '#e8e6e1', '#333437', '#cdb694'),
  ]),
  modern: theme('Modern', 'Bold accents on clean bases with rich woods.', [
    palette('teal-brass', 'Teal & Brass', '#f3efe8', '#24545a', '#c09955', '#544036'),
    palette('navy-copper', 'Navy & Copper', '#eef0f2', '#263654', '#b87352', '#5c4033'),
    palette('emerald-gold', 'Emerald Gold', '#f2f0e9', '#1f5a46', '#c7a14a', '#4a352a'),
    palette('plum-blush', 'Plum & Blush', '#f4eeee', '#5d3550', '#d59c92', '#493631'),
    palette('graphite-coral', 'Graphite Coral', '#f1f1ef', '#3a3d42', '#e0705a', '#6a5042'),
  ]),
}

export function themeKey(value) {
  return typeof value === 'string' && Object.hasOwn(themes, value) ? value : 'scandinavian'
}

export function paletteFor(themeValue, paletteId) {
  const { palettes } = themes[themeKey(themeValue)]
  return (palettes.find((p) => p.id === paletteId) ?? palettes[0]).colors
}
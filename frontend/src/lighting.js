// Artistic tints for comparing the same scene under different lighting.
export const lightingPresets = {
  warm: { label: 'Warm', sky: '#fff0db', ground: '#e8c9ad', sun: '#ffd6a4' },
  neutral: { label: 'Neutral', sky: '#fffefa', ground: '#e3dfdb', sun: '#fff8ed' },
  cool: { label: 'Cool', sky: '#dbeaff', ground: '#ccd5df', sun: '#e1efff' },
}

export const lightingAdvice = {
  scandinavian: { preset: 'warm', reason: 'Warm light brings out the grain in pale wood.' },
  boho: { preset: 'warm', reason: 'Warm light deepens the earthy tones of the textiles.' },
  industrial: { preset: 'cool', reason: 'Cool light emphasises steel and concrete tones.' },
  minimalist: { preset: 'neutral', reason: 'Neutral light keeps subtle differences between whites visible.' },
  modern: { preset: 'neutral', reason: 'Neutral light keeps bold accents close to their palette colours.' },
}

export function lightingMode(value) {
  return typeof value === 'string' && Object.hasOwn(lightingPresets, value) ? value : 'auto'
}

export function lightFor(style, mode) {
  return lightingPresets[mode === 'auto' ? lightingAdvice[style].preset : mode]
}

export const finishes = {
  paint: 'Plain paint',
  sprigs: 'Nordic sprigs',
  arches: 'Woven arches',
  concrete: 'Soft concrete',
  lines: 'Fine stripes',
}

export const recommended = {
  scandinavian: 'sprigs', boho: 'arches', industrial: 'concrete',
  minimalist: 'paint', modern: 'lines',
}

export function finishFor(style, choice, target, wall) {
  if (target !== 'both' && target !== wall) return 'paint'
  return choice === 'auto' ? recommended[style] : choice
}

// One repeating tile covers 80 cm. Use local coordinates shared by the wall sections.
export function tileUV([x, y, z], [width, height, depth], left) {
  const span = left ? depth : width
  const centre = left ? -z : x
  return {
    repeat: [span / 0.8, height / 0.8],
    offset: [(centre - span / 2) / 0.8, (y - height / 2) / 0.8],
  }
}

function pattern(kind, x, y) {
  if (kind === 'lines') return x % 64 < 4 ? 0.42 : 0
  if (kind === 'concrete') {
    const wave = Math.PI * 2 / 256
    const grain = Math.sin(x * 73 + y * 199) * Math.cos(y * 31 - x * 17)
    return 0.13 + 0.05 * grain + 0.04 * Math.sin(wave * (x + y)) + 0.04 * Math.cos(wave * (3*x - 2*y))
  }
  // Stagger alternating rows by half a motif.
  const u = (x + 64 * Math.floor(y / 128)) % 128 - 64
  const v = y % 128 - 64
  if (kind === 'arches') {
    const radius = Math.hypot(u, Math.max(0, v + 8))
    return v > -46 && radius > 14 && radius < 55 && radius % 12 < 5 ? 0.45 : 0
  }
  if (Math.abs(u) < 2 && v > -43 && v < 40) return 0.45
  for (const base of [-34, -9, 16]) {
    const leaf = ((Math.abs(u) - 14) / 14) ** 2 + ((v - base - Math.abs(u) * 0.7) / 8) ** 2
    if (leaf < 1) return 0.32
  }
  return 0
}

export function makeTile(kind, colors) {
  const base = parseInt(colors.walls.slice(1), 16)
  const ink = parseInt((kind === 'concrete' ? colors.bedding : colors.accent).slice(1), 16)
  const pixels = new Uint8ClampedArray(256 * 256 * 4)
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const mix = pattern(kind, x, y)
      const i = (y * 256 + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        const shift = 16 - channel * 8
        pixels[i + channel] = ((base >> shift) & 255) * (1 - mix) + ((ink >> shift) & 255) * mix
      }
      pixels[i + 3] = 255
    }
  }
  return [new Uint8Array(pixels.buffer), 256, 256]
}

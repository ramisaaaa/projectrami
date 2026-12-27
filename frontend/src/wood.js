// One seamless 2 m square of walnut boards, stored as red, green, blue, alpha.
const size = 1024
const pixels = new Uint8ClampedArray(size * size * 4)

for (let y = 0; y < size; y++) {
  const row = Math.floor(y * 10 / size)
  const across = (y * 10 / size) % 1
  for (let x = 0; x < size; x++) {
    // Shift the end joint in each row and wrap the grain across the tile edge.
    const along = (x / size + row * 0.37) % 1
    const phase = along * 2 * Math.PI
    const bend = Math.sin(phase + row) + 0.4 * Math.sin(phase * 3)
    const grain = across * 35 + bend + 2 * Math.sin(across * 5 + row)
    const fibres = Math.sin(grain * 3) + Math.sin(grain * 9 + bend)
    const variation = 9 * Math.cos(row * 7.8) + 4 * fibres + 3 * Math.sin(grain)
    const seam = across < 0.016 || along < 0.0016
    const tone = seam ? -30 : variation + 8 * Math.sin(phase * 197 + y * 71)
    const i = (y * size + x) * 4
    pixels[i] = 93 + tone
    pixels[i + 1] = 67 + tone * 0.85
    pixels[i + 2] = 48 + tone * 0.7
    pixels[i + 3] = 255
  }
}

export const woodTextureArgs = [new Uint8Array(pixels.buffer), size, size]

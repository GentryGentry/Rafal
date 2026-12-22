/**
 * Beräknar linskartan för Liquid Glass: hur bakgrunden ska brytas nära glasets kant.
 *
 * Varje pixel kodar: R = förskjutning i x, G = förskjutning i y (128 = ingen),
 * B = hur mycket av glasets matta mitt som gäller (0 = klar kant, 255 = matt mitt).
 * SVG-filtret i GlassLayer läser kartan.
 */
export type LensShape = { width: number; height: number; radius: number; bezel: number }

/** Avstånd in till närmaste kant (negativt utanför formen) och normalen som pekar inåt. */
export function edgeAt(x: number, y: number, { width, height, radius }: LensShape) {
  const r = Math.min(radius, width / 2, height / 2)
  const px = x - width / 2
  const py = y - height / 2
  const qx = Math.abs(px) - (width / 2 - r)
  const qy = Math.abs(py) - (height / 2 - r)
  const sx = px < 0 ? 1 : -1
  const sy = py < 0 ? 1 : -1
  if (qx > 0 && qy > 0) {
    const len = Math.hypot(qx, qy)
    return { depth: r - len, nx: (sx * qx) / len, ny: (sy * qy) / len }
  }
  return qx > qy ? { depth: r - qx, nx: sx, ny: 0 } : { depth: r - qy, nx: 0, ny: sy }
}

export function buildLensMap(shape: LensShape): Uint8ClampedArray<ArrayBuffer> {
  const { width, height, bezel } = shape
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const { depth, nx, ny } = edgeAt(x + 0.5, y + 0.5, shape)
      const t = Math.min(1, Math.max(0, depth / bezel))
      const bend = (1 - t) ** 2
      const i = (y * width + x) * 4
      data[i] = 128 + 127 * nx * bend
      data[i + 1] = 128 + 127 * ny * bend
      data[i + 2] = 255 * t * t * (3 - 2 * t)
      data[i + 3] = 255
    }
  }
  return data
}

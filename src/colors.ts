// Shared by the worker (pixels) and the interface (legend, tree).
type RGB = [number, number, number]
const STOPS: RGB[] = [[232, 240, 236], [255, 214, 74], [255, 142, 60], [255, 82, 108], [206, 92, 255]]

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

export function micColor(mic: number): RGB {
  const t = Math.max(0, Math.min(3.999, Math.log10(mic)))
  const i = Math.floor(t)
  return mix(STOPS[i], STOPS[i + 1], t - i)
}

export function familyColor(id: number): RGB {
  if (id === 0) return [150, 160, 160]
  const h = (id * 137.508) % 360
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return 255 * (0.64 - 0.3 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return [f(0), f(8), f(4)]
}

export const doseColor = (dose: number): RGB => mix([13, 17, 21], [44, 62, 168], Math.log10(dose + 1) / 3.5)
export const css = (c: RGB) => `rgb(${c.map(Math.round).join(' ')})`

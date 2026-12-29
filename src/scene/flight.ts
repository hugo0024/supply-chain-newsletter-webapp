import * as T from 'three'
import { deckX, deckY, deckScale } from './market'

// Original motion study: progress, eye XYZ, focus XYZ, vertical field of
// view and the position of the focus on screen. +Z points toward the bow.
const stops = [
  [0, 65, 49, 77, 0, 3, 5, 26, 0.685, 0.522],
  [0.39, 21, 25, 45, 0, 5, 9, 34, 0.61, 0.53],
  [0.71, 5, 13, 30, 0, 6.8, 11.5, 41, 0.61, 0.51],
  [1, 3.55, 11.52, 19.6, 0.16, 8.55, 11.55, 44, 0.723, 0.504],
  [1.34, 0.07, 6.52, 10.3, 0, 5.75, 3, 63, 0.55, 0.54],
  [1.68, -0.12, 5.82, 4.9, 0, 5.7, 0, 58, 0.63, 0.53],
  [2, 0.038, 5.74, 2.85, 0, 5.74, 0.33, 54, 0.732, 0.502],
]
const vertical = stops.map((s, i) =>
  i === 0 ? [0, 62, 57, 78, 0, 3, 4, 36, 0.5, 0.677] : [...s.slice(0, 7), s[7] * 1.48, 0.5, 0.698],
)
const { lerp, smoothstep, degToRad, radToDeg } = T.MathUtils

export function flight(time: number, portrait: boolean, aspect: number, eye: T.Vector3, at: T.Vector3) {
  const path = portrait ? vertical : stops
  let n = 0
  while (n < path.length - 2 && time > path[n + 1][0]) n++
  const p = path[n],
    next = path[n + 1],
    before = path[Math.max(0, n - 1)],
    after = path[Math.min(path.length - 1, n + 2)]
  const k = T.MathUtils.clamp((time - p[0]) / (next[0] - p[0]), 0, 1)
  function sample(i: number) {
    const a = p[i],
      b = next[i],
      c = before[i],
      d = after[i]
    return a + 0.5 * k * (b - c + k * (2 * c - 5 * a + 4 * b - d + k * (3 * (a - b) + d - c)))
  }
  eye.set(deckX(sample(3)), deckY(sample(2)), sample(1) * deckScale)
  at.set(deckX(sample(6)), deckY(sample(5)), sample(4) * deckScale)

  // Keep the panel and both support feet framed as the screen narrows.
  const ratio = portrait ? 0.69 : 1.61
  const framing = Math.max(ratio / aspect, portrait ? 0.88 : 0.87)
  const extraRoom = lerp(portrait ? 1.205 : 1.106, 1, smoothstep(time, 0, 0.71))
  const fov = radToDeg(2 * Math.atan(Math.tan(degToRad(sample(7) / 2)) * framing * extraRoom))
  return { fov, x: sample(8) + (portrait ? 0.039 * (1 - smoothstep(time, 0, 0.62)) : 0), y: sample(9) }
}

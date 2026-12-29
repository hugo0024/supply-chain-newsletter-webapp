import * as T from 'three'
import { Assembly, group, decal, orange, ink, pewter, pearl, type Point } from './model'
import { issue } from '../issue'

// The transverse container on two telescoping supports spans the centre aisle.
// All distances here use the model coordinates from the motion study.
export const deckScale = 0.64
export const deckX = (z: number) => 1.7475 - z * deckScale
export const deckY = (y: number) => 4.102 + (y - 3.28) * deckScale

export function marketLift(scene: T.Scene, [seam, roof, row]: Point) {
  const base = group(scene, seam, roof, 0)
  base.scale.setScalar(deckScale)
  base.rotation.y = -Math.PI / 2
  const carriage = group(base, 0, 0, 0)
  const footHeight = 0.155
  const capHeight = 0.16
  const posts = group(base, 0, footHeight, 0)
  const feet = new Assembly()
  const legs = new Assembly()
  const panel = new Assembly()
  const red = '#bb3d0d'
  panel.box([0, 0.655, 0], [5.48, 1.31, 1.16], red)
  for (let k = -21; k <= 21; k++) {
    panel.box([k * 0.124, 0.655, 0.588], [0.084, 1.23, 0.026], orange)
    panel.box([k * 0.124, 1.316, 0], [0.084, 0.016, 1.1], orange)
  }
  for (const side of [-1, 1]) {
    const x = side * 2.48
    const seat = (side * row) / deckScale
    // A fixed spreader rests on the corner rails. Only the column extends.
    feet.box([seat, 0.035, 0], [1.15, 0.07, 1.04], ink)
    feet.box([seat, 0.096, 0], [1.13, 0.052, 1.02], '#ffad20')
    feet.box([x, 0.1385, 0], [0.56, 0.033, 0.74], pewter)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        feet.box([seat + a * 0.47, 0.14, b * 0.417], [0.087, 0.036, 0.087], pearl)
      }
    legs.box([x, 0.5, 0], [0.3, 1, 0.48], '#344f63')
    legs.box([x, 0.5, 0.242], [0.162, 1, 0.012], pewter)
    panel.box([x, -capHeight / 2, 0], [0.51, capHeight, 1.1], '#ffaf21')
    panel.box([x, 1.37, 0], [0.29, 0.12, 1.1], ink)
    panel.box([0, 0.655 + side * 0.625, 0.591], [5.49, 0.06, 0.05], orange)
    panel.box([side * 2.707, 0.655, 0], [0.066, 1.31, 1.22], orange)
    for (const z of [-0.38, 0, 0.38]) panel.box([side * 2.75, 0.65, z], [0.025, 1.19, 0.042], ink)
  }
  feet.mount(base)
  legs.mount(posts)
  panel.mount(carriage, 0.6, 0.04)
  const market = issue.market
  const type = decal(carriage, [5.46, 1.29], [0, 0.655, 0.619], (g, w, h) => {
    g.scale(w / 950, h / 235)
    g.fillStyle = '#ffffff'
    g.font = 'bold 142px Arial'
    g.fillText(market.volume.toFixed(2) + market.unit, 45, 169, 486)
    g.font = 'bold 45px Arial'
    g.fillText(market.measure, 544, 104, 154)
    g.fillText(market.year, 544, 164, 154)
    g.fillStyle = '#142941'
    g.fillRect(734, 40, 165, 156)
    g.fillStyle = 'white'
    g.font = 'bold 54px Arial'
    g.fillText(market.code, 749, 106, 140)
    g.font = 'bold 22px Arial'
    g.fillText(market.place.toUpperCase(), 750, 156, 139)
  })
  type.material.emissive.set(0xffffff)
  type.material.emissiveMap = type.material.map
  type.material.emissiveIntensity = 0.21
  return (t: number) => {
    const height =
      0.405 + 0.78 * T.MathUtils.smoothstep(t, 0.74, 1) + 0.8 * T.MathUtils.smoothstep(t, 1, 1.23)
    carriage.position.y = height
    posts.scale.y = height - footHeight - capHeight
  }
}

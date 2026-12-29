import * as T from 'three'
import { Assembly, group, clay, cool, pewter, paint, part, pearl, orange } from './model'
import { makeStacks } from './containers'

const hull = '#102c47',
  glass = '#15354d',
  deckPaint = '#657d82'
export const waterline = 1.16

// Keel, bilge, waterline and sheer are faired independently to give the bow
// its flare and keep the parallel mid-body flat under the container bays.
const stations = [
  // keel X, beam below, upper X, half-beam, deck height
  [-19.25, 0.01, -22.1, 0.015, 4.55],
  [-18.8, 0.42, -21.55, 0.91, 4.54],
  [-18.05, 1.3, -20.3, 2.19, 4.45],
  [-16.8, 2.34, -18.4, 3.14, 4.23],
  [-14.9, 3.13, -16, 3.62, 3.96],
  [-12.2, 3.62, -12.8, 3.79, 3.91],
  [-9.0, 3.73, -9.0, 3.81, 3.91],
  [0, 3.74, 0, 3.81, 3.91],
  [11.7, 3.68, 12, 3.81, 3.91],
  [15.3, 3.26, 16, 3.78, 3.91],
  [18.4, 1.92, 19.7, 3.64, 3.91],
  [19.4, 0.8, 21.2, 3.22, 3.91],
  [19.75, 0.09, 21.46, 2.7, 3.91],
]
const curves = [
  [waterline, 0.21, 1],
  [1.85, 0.414, 1],
  [1.93, 0.44, 1],
  [3.2, 0.8, 1],
  [4, 1, 1],
].map(
  ([height, f, r]) =>
    new T.CatmullRomCurve3(
      stations.map(
        ([x, z, topX, topZ, top]) =>
          new T.Vector3(
            T.MathUtils.lerp(x, topX, f),
            T.MathUtils.lerp(waterline, top, (height - waterline) / (4 - waterline)),
            T.MathUtils.lerp(z, topZ, f) * r,
          ),
      ),
      false,
      'catmullrom',
      0.38,
    ),
)
const deck = curves[curves.length - 1]
function strip(parent: T.Object3D, points: T.Vector3[][], color: string) {
  const face = new T.BufferGeometry()
  const n = points[0].length,
    idx: number[] = []
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j,
        b = a + n
      idx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  face.setFromPoints(points.flat()).setIndex(idx)
  face.computeVertexNormals()
  const mat = paint(color)
  mat.side = T.DoubleSide
  return part(parent, face, mat)
}
function buildHull(root: T.Group, a: Assembly) {
  const shell = curves.map((c) => c.getPoints(156))
  const flip = (v: T.Vector3) => new T.Vector3(v.x, v.y, -v.z)
  // Cut the hull at its loaded draft and lay the paint bands along its curves.
  for (let i = 0; i < shell.length - 1; i++) {
    const strake = [shell[i], shell[i + 1]]
    const color = i === 0 ? '#cd361d' : i === 1 ? '#fa5727' : hull
    strip(root, strake, color)
    strip(
      root,
      strake.map((row) => row.map(flip).reverse()),
      color,
    )
    strip(
      root,
      strake.map((row) => [flip(row.at(-1)!), row.at(-1)!]),
      color,
    )
  }
  const top = shell[shell.length - 1]
  const bottom = shell[0]
  strip(root, [top, top.map(flip)], deckPaint)
  strip(root, [bottom.map(flip), bottom], hull)
  const band = top.map((p) => p.clone().add(new T.Vector3(0, 0.09, 0)))
  for (const f of [1, -1]) {
    const side = (v: T.Vector3) => new T.Vector3(v.x, v.y, v.z * f)
    strip(root, [top.map(side), band.map(side)], pearl)
    const railing = deck.getSpacedPoints(117)
    for (let i = 0; i < railing.length; i++) {
      const { x, y, z } = side(railing[i])
      a.box([x, y + 0.19, z], [0.035, 0.38, 0.035], pearl)
      if (i > 0) {
        const b = side(railing[i - 1])
        for (const h of [0.2, 0.38]) a.rod([b.x, b.y + h, b.z], [x, y + h, z], 0.018, pearl)
      }
    }
    for (let i = 0; i < 10; i++) {
      const x = -13.95 + 3.85 * i
      if (x > 19) break
      a.box([x, 3.61, 3.805 * f], [0.35, 0.14, 0.072], '#061522')
      a.box([x, 3.7, 3.833 * f], [0.4, 0.035, 0.1], pearl)
      a.box([x, 3.05, 3.81 * f], [0.08, 0.075, 0.073], '#7e92a0')
    }
    for (const t of [0.064, 0.085, 0.106, 0.127, 0.162, 0.187, 0.225, 0.85, 0.87, 0.895, 0.918, 0.935]) {
      const p = deck.getPoint(t),
        yaw = -f * Math.atan2(deck.getTangent(t).z, deck.getTangent(t).x)
      a.box([p.x + 0.11, p.y - 0.32, (p.z - 0.05) * f], [0.41, 0.21, 0.095], glass, [0, yaw, 0])
      a.box([p.x + 0.07, p.y - 0.45, (p.z - 0.02) * f], [0.47, 0.04, 0.14], pearl, [0, yaw, 0])
    }
    const eye = group(root, -19.63, 3.14, 2.04 * f)
    eye.rotation.y = -0.64 * f
    const ring = part(eye, new T.TorusGeometry(0.21, 0.064, 8, 24), paint(pearl))
    ring.position.z = 0.105 * f
    a.rod([-19.52, 3.14, 1.82 * f], [-19.67, 3.14, 2.125 * f], 0.19, glass)
    // Mooring gear, deck winches and bollards.
    for (let i = 0; i < 3; i++) {
      const x = -19.75 + i * 1.36,
        y = 4.44 - i * 0.128
      a.box([x, y, 0.94 * f], [0.77, 0.16, 0.82], hull)
      a.rod([x, y + 0.29, 0.58 * f], [x, y + 0.29, 1.3 * f], 0.18, glass)
      for (let k = 0; k < 3; k++) {
        a.rod([x, y + 0.29, (0.6 + k * 0.3) * f], [x, y + 0.29, (0.66 + k * 0.3) * f], 0.28, pearl)
      }
      a.box([x, y + 0.12, (1.97 + 0.33 * i) * f], [0.57, 0.2, 0.32], i === 2 ? orange : pewter)
    }
    for (const x of [-12, -4, 4, 12]) {
      a.box([x, 4.14, 3.65 * f], [0.115, 0.45, 0.125], cool)
    }
    for (const x of [-12.53, 8.61])
      for (let i = 0; i < 12; i++)
        a.box([x, waterline + 0.08 + i * 0.14, 3.797 * f], [i % 2 ? 0.065 : 0.14, 0.029, 0.046], pearl)
  }
  a.rod([-20.86, 4.48, 0], [-20.86, 7.27, 0], 0.061, pearl)
  a.rod([-20.86, 6.45, -0.63], [-20.86, 6.45, 0.63], 0.045, pearl)
  a.rod([-20.86, 7.25, 0], [-20.86, 7.72, 0], 0.027, pearl)
  for (let i = 0; i < 2; i++) {
    a.box([-20.86, 6.55, (i - 0.5) * 1.13], [0.11, 0.17, 0.09], glass)
    a.rod([-20.86, 6, 0], [-19.7, 4.43, (i - 0.5) * 2.7], 0.019, cool)
  }
  a.box([-20.86, 5.08, 0], [0.22, 1.15, 0.22], clay)
}
function bridge(root: T.Group, a: Assembly) {
  const x = 14.68
  a.soft([x, 6.54, 0], [2.93, 5.24, 5.26], 0.088, clay)
  for (let i = 0; i < 6; i++) {
    const y = 4.2 + i * 0.83
    a.box([x, y, 0], [3.24, 0.115, 5.92], pearl)
    for (let k = 0; k < 10; k++) {
      a.box([x - 1.485, y + 0.41, (k - 4.5) * 0.5], [0.066, 0.24, 0.26], glass)
    }
    for (const f of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        a.box([x - 1.14 + 0.55 * k, y + 0.41, 2.65 * f], [0.3, 0.22, 0.06], glass)
      }
      for (let j = 0; j < 6; j++)
        a.box([x - 1.56 + j * 0.617, y + 0.138, 2.91 * f], [0.031, 0.29, 0.031], pearl)
      a.box([x, y + 0.28, f * 2.91], [3.18, 0.029, 0.029], pearl)
      a.box([x + 1.17, y + 0.41, 2.88 * f], [0.21, 0.85, 0.21], cool)
    }
  }
  for (const f of [-1, 1]) {
    a.soft([x, 6.19, 3.09 * f], [1.94, 0.59, 0.46], 0.215, orange)
    a.box([x - 1.01, 6.25, 3.03 * f], [0.1, 1.16, 0.11], cool)
    a.box([x + 1.01, 6.25, 3.03 * f], [0.1, 1.16, 0.11], cool)
    a.rod([x - 0.36, 7.43, 2.53 * f], [x - 1.04, 9.04, 3.78 * f], 0.075, pearl)
  }
  a.box([x - 0.3, 9.07, 0], [2.92, 0.24, 7.95], pearl)
  a.box([x - 0.71, 9.54, 0], [1.93, 0.77, 7.47], glass)
  for (let i = 0; i <= 20; i++) {
    a.box([x - 1.7, 9.54, (i - 10) * 0.37], [0.115, 0.8, 0.052], pearl, [0, 0, 0.145])
  }
  for (let i = 0; i < 5; i++)
    for (const f of [-1, 1]) a.box([x - 1.63 + i * 0.453, 9.5, 3.74 * f], [0.055, 0.8, 0.045], pearl)
  a.box([x - 0.68, 9.96, 0], [2.43, 0.155, 7.86], pearl)
  a.box([x - 0.68, 10.08, 0], [2.1, 0.12, 7.56], clay)
  a.soft([x + 1.24, 9.72, 0], [1.47, 3.32, 2.23], 0.1, '#f35c21')
  a.soft([x + 1.24, 11.31, 0], [1.47, 0.46, 2.23], 0.07, hull)
  for (let i = 0; i < 4; i++)
    a.rod([x + 1.1, 11.44, (i - 1.5) * 0.44], [x + 1.1, 11.81, (i - 1.5) * 0.44], 0.165, glass)
  for (const sign of [-1, 1]) {
    a.rod([x - 0.32, 10.1, 2.68 * sign], [x - 0.32, 10.84, 2.68 * sign], 0.067, pewter)
    part(root, new T.SphereGeometry(0.275, 18, 12), paint(pearl), [x - 0.32, 10.83, 2.68 * sign])
    for (const i of [1.4, 3.44]) {
      a.rod([x - 0.73, 10.1, i * sign], [x - 0.73, 11.31, i * sign], 0.025, pearl)
    }
  }
  a.rod([x - 0.97, 10.14, 0], [x - 0.97, 12.89, 0], 0.073, pearl)
  for (const h of [10.9, 11.62, 12.32]) {
    const w = (13.8 - h) * 0.44
    a.box([x - 0.97, h, 0], [0.115, 0.082, w * 2], pearl)
    a.rod([x - 0.97, h + 0.1, -w * 0.8], [x - 0.97, h + 0.1, w * 0.8], 0.051, cool)
  }
  a.box([21.42, 4.12, 0], [0.08, 0.43, 5.3], pearl)
  a.rod([21, 4.2, 0], [21, 6.73, 0], 0.056, pearl)
  a.box([20.99, 6.63, 0], [0.09, 0.11, 1.4], clay)
}
export function makeShip(scene: T.Scene) {
  const ship = group(scene, 0, 0, 0)
  const core = new Assembly()
  buildHull(ship, core)
  bridge(ship, core)
  core.mount(ship)
  const stacks = makeStacks(ship)
  return { ship, stacks }
}

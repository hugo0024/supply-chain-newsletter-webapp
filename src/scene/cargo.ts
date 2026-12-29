import * as T from 'three'
import {
  type Point,
  group,
  Assembly,
  part,
  paint,
  cool,
  pearl,
  pewter,
  glass,
  orange,
  ink,
} from './model'

// The brake assembly is an illustrative part. All dimensions are in ship coordinates.
export function makeCargo(container: T.Group, end: number) {
  const pallet = group(container, end - 0.44, -0.336, 0)
  const planks = new Assembly()
  for (let i = -1; i < 2; i++) {
    planks.box([0, 0.01, i * 0.23], [0.574, 0.017, 0.086], '#a07752')
    for (let j = -1; j < 2; j++)
      planks.box([j * 0.247, 0.035, i * 0.23], [0.075, 0.047, 0.086], '#be9161')
  }
  for (let i = -3; i <= 3; i++)
    planks.box([i * 0.085, 0.067, 0], [0.076, 0.017, 0.61], i % 2 ? '#d8b484' : '#dbab78')
  for (const s of [-1, 1]) planks.box([-0.065, 0.121, s * 0.118], [0.163, 0.089, 0.063], pewter)
  planks.mount(pallet)
  const hub = group(pallet, -0.056, 0.353, 0)
  hub.rotation.y = Math.PI / 2
  const casting = new Assembly()
  const point = (a: number, r: number, z: number): Point => [Math.cos(a) * r, Math.sin(a) * r, z]
  const chrome = paint('#dde1e4', 0.47, 0.32)
  // Two vented rotor plates, machined lips and a central mounting hat.
  function annulus(
    parent: T.Group,
    outer: number,
    inner: number,
    len: number,
    z: number,
    mat: T.Material,
  ) {
    const contour = [
      [inner, -len / 2],
      [outer - 0.002, -len / 2],
      [outer, -len / 2 + 0.002],
      [outer, len / 2 - 0.002],
      [outer - 0.002, len / 2],
      [inner, len / 2],
      [inner, -len / 2],
    ]
    const shape = new T.LatheGeometry(
      contour.map(([r, y]) => new T.Vector2(r, y)),
      96,
    )
    const ring = part(parent, shape, mat, [0, 0, z])
    ring.rotation.x = Math.PI / 2
  }
  for (const s of [-1, 1]) annulus(hub, 0.252, 0.139, 0.017, s * 0.025, chrome)
  annulus(hub, 0.145, 0.056, 0.08, 0.019, paint(cool, 0.6, 0.15))
  annulus(hub, 0.114, 0.052, 0.025, 0.067, paint(pearl, 0.64, 0.13))
  annulus(hub, 0.062, 0.044, 0.046, 0.077, paint(pewter))
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30
    casting.box(point(a, 0.207, 0), [0.081, 0.006, 0.039], pewter, [0, 0, a + 0.25])
  }
  for (let i = 0; i < 24; i++) {
    const theta = (i * Math.PI) / 12
    for (let j = 0; j < 4; j++) {
      const a = theta + 0.028 * j * j * 0.5,
        r = 0.166 + j * 0.021
      casting.rod(point(a, r, 0.033), point(a, r, 0.0341), 0.005, glass)
    }
  }
  for (const r of [0.155, 0.162, 0.239, 0.247]) {
    part(hub, new T.TorusGeometry(r, 0.00077, 4, 96), paint(pewter), [0, 0, 0.0334])
  }
  const fasteners = group(hub, 0, 0, 0)
  const studs = new Assembly()
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5
    casting.rod(point(a, 0.089, 0.077), point(a, 0.089, 0.08), 0.017, glass)
    studs.rod(point(a, 0.089, 0.079), point(a, 0.089, 0.111), 0.011, cool)
    studs.form(
      new T.CylinderGeometry(0.017, 0.017, 0.012, 6),
      pearl,
      point(a, 0.089, 0.114),
      [1, 1, 1],
      new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, a)),
    )
  }
  casting.mount(hub, 0.48, 0.28)
  studs.mount(fasteners, 0.5, 0.18)
  const caliper = group(hub, 0, 0, 0)
  const clamp = new Assembly()
  const red = '#d83e0d'
  for (const s of [-1, 1]) {
    clamp.soft([0.216, 0, 0.061 * s], [0.088, 0.236, 0.043], 0.014, red)
    for (let i = -1; i < 2; i++) {
      clamp.soft([0.222, 0.072 * i, 0.068 * s], [0.091, 0.056, 0.045], 0.015, orange)
    }
    for (const y of [-0.097, 0.097]) {
      clamp.rod([0.217, y, s * 0.079], [0.217, y, s * 0.085], 0.0085, ink)
    }
    clamp.soft([0.251, 0.079 * s, 0], [0.056, 0.063, 0.151], 0.016, orange)
  }
  clamp.soft([0.265, 0, 0], [0.047, 0.159, 0.148], 0.015, orange)
  clamp.mount(caliper, 0.45, 0.14)
  return { pallet, hub, caliper, fasteners }
}

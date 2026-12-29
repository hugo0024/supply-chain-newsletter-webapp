import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type Point = [number, number, number]
type Paint = string | T.Color
const cube = new T.BoxGeometry()
const round = new T.CylinderGeometry(1, 1, 1, 12)
const up = new T.Vector3(0, 1, 0)
export const clay = '#e5e3db'
export const pearl = '#f5f4f1'
export const cool = '#bdc4c8'
export const pewter = '#808992'
export const glass = '#354350'
export const ink = '#242c35'
export const orange = '#ff5818'
export const paint = (color: Paint, roughness = 0.81, metalness = 0.03) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, side: T.FrontSide })

export function part<M extends T.Material>(
  parent: T.Object3D,
  geo: T.BufferGeometry,
  mat: M,
  pos: Point = [0, 0, 0],
) {
  const mesh = new T.Mesh(geo, mat)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.position.set(...pos)
  parent.add(mesh)
  return mesh
}
export function group(parent: T.Object3D, ...xyz: Point) {
  const g = new T.Group()
  g.position.set(...xyz)
  parent.add(g)
  return g
}

// Bake static fittings once. Each moving assembly can then have its own local pivot.
export class Assembly {
  private readonly pieces: T.BufferGeometry[] = []
  form(
    geometry: T.BufferGeometry,
    c: Paint,
    pos: Point,
    scale: Point = [1, 1, 1],
    rotation = new T.Quaternion(),
  ) {
    const geom = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    geom.deleteAttribute('uv')
    geom.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), rotation, new T.Vector3(...scale)))
    const count = geom.attributes.position.count
    const colors = new Float32Array(count * 3)
    const tint = new T.Color(c)
    for (let i = 0; i < count; i++) tint.toArray(colors, i * 3)
    geom.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.pieces.push(geom)
  }
  box(pos: Point, size: Point, c: Paint = clay, rot?: Point) {
    this.form(cube, c, pos, size, rot && new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  }
  soft(pos: Point, size: Point, radius: number, c: Paint = clay, rot?: Point) {
    this.form(
      new RoundedBoxGeometry(...size, 2, radius),
      c,
      pos,
      undefined,
      rot && new T.Quaternion().setFromEuler(new T.Euler(...rot)),
    )
  }
  rod(from: Point, to: Point, r: number, c: Paint = clay) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to)
    const dir = b.clone().sub(a)
    this.form(
      round,
      c,
      a.lerp(b, 0.5).toArray(),
      [r, dir.length(), r],
      new T.Quaternion().setFromUnitVectors(up, dir.normalize()),
    )
  }
  geometry() {
    const merged = mergeGeometries(this.pieces)
    this.pieces.length = 0
    return merged
  }
  mount(parent: T.Object3D, roughness = 0.85, metalness = 0.035) {
    return part(
      parent,
      this.geometry(),
      new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness }),
    )
  }
}
export function decal(
  parent: T.Object3D,
  size: [number, number],
  position: Point,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  angle = 0,
) {
  const el = document.createElement('canvas')
  el.width = 1024
  el.height = Math.round((1024 * size[1]) / size[0])
  draw(el.getContext('2d')!, el.width, el.height)
  const texture = new T.CanvasTexture(el)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const mat = new T.MeshStandardMaterial({
    map: texture,
    transparent: true,
    roughness: 1,
    depthWrite: false,
  })
  const item = part(parent, new T.PlaneGeometry(...size), mat, position)
  item.castShadow = false
  item.rotation.y = angle
  return item
}

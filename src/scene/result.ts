import * as T from 'three'
import { Font } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import bold from 'three/examples/fonts/helvetiker_bold.typeface.json'
import { group, paint } from './model'

// Fit the issue's amount between the two rails, keeping each character on its
// own pivot so the reveal can play in either direction with the camera.
export function makeResult(interior: T.Group, amount: string) {
  const result = group(interior, 1.52, -0.025, 0)
  const font = new Font(bold)
  const face = paint('#fffaf0', 0.39, 0.12)
  const bevel = paint('#94aec7', 0.3, 0.42)
  const accent = paint('#ff6520', 0.37, 0.1)
  const amber = paint('#e9440b', 0.32, 0.21)
  const gap = 0.123
  let width = 0
  const letters = Array.from(amount).map((char) => {
    const geometry = new TextGeometry(char, {
      font,
      size: 1,
      depth: 0.34,
      curveSegments: 12,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelThickness: 0.021,
      bevelSize: 0.014,
    })
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    const span = max.x - min.x
    geometry.translate(-(min.x + max.x) / 2, char === '+' ? -(min.y + max.y) / 2 : -0.49, -0.17)
    const mesh = new T.Mesh(geometry, char === '+' ? [accent, amber] : [face, bevel])
    mesh.castShadow = mesh.receiveShadow = true
    result.add(mesh)
    mesh.position.x = width + span / 2
    width += span + gap
    return mesh
  })
  width -= gap
  for (const mesh of letters) mesh.position.x -= width / 2
  result.scale.setScalar(Math.min(0.22, 0.552 / width))

  function pose(progress: number) {
    const settle = T.MathUtils.smoothstep(progress, 1.73, 2)
    result.rotation.y = Math.PI / 2 - 0.145 * settle
    letters.forEach((mesh, i) => {
      const delay = (0.065 * i) / Math.max(1, letters.length - 1)
      const travel = 1 - T.MathUtils.smoothstep(progress, 1.72 + delay, 1.93 + delay)
      mesh.rotation.y = -travel * 1.08
      mesh.position.z = -travel * 2.75
      mesh.position.y = -travel * 0.49
    })
  }
  return { result, pose }
}

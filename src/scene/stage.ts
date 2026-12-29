import * as T from 'three'
import { makeFinish } from './finish'
import { makeShip, waterline } from './ship'
import { makeOcean } from './ocean'
import { makeContainer } from './containers'
import { makeResult } from './result'
import { issue } from '../issue'

const { lerp, smoothstep, degToRad } = T.MathUtils
type View = {
  at: T.Vector3
  heading: number
  pitch: number
  fov: number
  distance: number
  orbit: number
  x: number
  y: number
}

function studioLights(scene: T.Scene, renderer: T.WebGLRenderer) {
  const key = new T.DirectionalLight(0xfff6e9, 3.03)
  key.position.set(-18, 26, 17)
  key.castShadow = true
  key.shadow.mapSize.setScalar(2048)
  key.shadow.bias = -0.00036
  key.shadow.normalBias = 0.019
  key.shadow.radius = 1
  const rim = new T.DirectionalLight(0xe3eeff, 1.57)
  rim.position.set(3, 6, -10)
  const fill = new T.HemisphereLight(0xedf3ff, 0xa1acb8, 1.09)
  scene.add(fill, key, rim, key.target)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  return key
}

export function makeStage(canvas: HTMLCanvasElement, drawStill = false, zoom = 1) {
  const renderer = new T.WebGLRenderer({
    canvas,
    // The geometry pass already does multisampling before the final full-screen pass.
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: drawStill,
  })
  renderer.setClearColor(0, 0)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(27, 1, 0.2, 220)
  camera.zoom = zoom
  const key = studioLights(scene, renderer)
  const finish = makeFinish(renderer)
  const sea = document.createElement('canvas')
  sea.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  const ocean = makeOcean(sea, drawStill)
  canvas.parentElement?.querySelector('.studio')?.append(sea)
  const ship = makeShip(scene)
  const { box, doors, doorX, cargo, lamps } = makeContainer(scene)
  const amount = makeResult(cargo, issue.outcome.amount)
  const door = box.localToWorld(new T.Vector3(doorX, 0, 0))
  const focus = amount.result.getWorldPosition(new T.Vector3())
  const warm = new T.PointLight(0xffe3bf, 0, 1.55, 1.6)
  warm.position.set(-0.39, 0.082, 0.046)
  const cool = new T.PointLight(0xaadfff, 0, 1.15, 1.6)
  cool.position.set(-1.24, 0.17, 0.165)
  // Keep light count constant to avoid compiling new shaders as the doors open.
  box.add(warm, cool)
  let w = 1,
    h = 1,
    portrait = false,
    aspect = 1,
    dirty = true
  let previous = -1,
    previousYaw = 0,
    previousTilt = 0
  const view: View = {
    at: new T.Vector3(),
    heading: 0,
    pitch: 0,
    x: 0.5,
    y: 0.5,
    distance: 1,
    fov: 27,
    orbit: 1,
  }

  function resize() {
    w = Math.max(1, canvas.clientWidth)
    h = Math.max(1, canvas.clientHeight)
    portrait = w / h <= 1.05 || (w < 761 && h > 540)
    aspect = w / h
    const ratio = Math.min(window.devicePixelRatio, portrait ? 2 : 1.65, Math.sqrt(3456000 / (w * h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    ocean.resize(w, h)
    camera.aspect = aspect
    dirty = true
  }
  resize()
  function pose(progress: number) {
    const board = smoothstep(progress, 0, 1)
    const approach = smoothstep(progress, 1, 2)
    const align = smoothstep(progress, 2, 2.42)
    const enter = smoothstep(progress, 2.2, 3)
    const reveal = smoothstep(progress, 2.66, 3)
    const through = smoothstep(progress, 2.22, 2.58)
    const bow = Math.sin(board * Math.PI)

    // Sweep over the bow, then bank along the outboard row. The focal point
    // stays on the same physical container from the deck to the doorway.
    const coverAngle = portrait ? 0.47 : 0.326 - 0.057 * smoothstep(aspect, 1.26, 1.65)
    const axial = -Math.PI / 2
    const deckHeading = lerp(portrait ? -0.924 : -0.8, portrait ? -0.58 : -0.64, board) - bow * 0.477
    view.heading = lerp(lerp(deckHeading, axial + 0.245, approach), axial, align) + 0.127 * reveal
    view.pitch =
      lerp(lerp(coverAngle, 0.384, board) + bow * 0.147, 0.065, approach) - align * 0.065 + enter * 0.104
    view.at.set(0, 4.8, 0).lerp(box.position, board).lerp(door, approach).lerp(focus, enter)
    view.at.x -= bow * 3.5
    view.orbit = lerp(lerp(1, 0.61, board), 0.31, approach) - align * 0.215 + reveal * 0.08

    // Interpolate the size of the view logarithmically over the long approach.
    // After the doors open the lens moves forward at a fixed field of view.
    const coverWidth = portrait ? Math.max(35.4, aspect * 58.8) : Math.max(44.4, 30.7 * aspect)
    const deckWidth = portrait ? Math.max(5.75, aspect * 10.6) : Math.max(10.7, 6 * aspect)
    const doorwayHeight = portrait ? Math.max(2.34, 1.07 / aspect) : Math.max(1.26, 2.03 / aspect)
    const resultHeight = portrait ? Math.max(1.15, 0.696 / aspect) : Math.max(0.614, 1.3 / aspect)
    const width = coverWidth * Math.pow(deckWidth / coverWidth, board)
    const height = (width / aspect) * Math.pow((doorwayHeight * aspect) / deckWidth, approach)
    view.fov = lerp(lerp(portrait ? 34 : 27, portrait ? 55 : 42, board), portrait ? 66 : 51, approach)
    view.distance = lerp(height, resultHeight, enter) / (2 * Math.tan(degToRad(view.fov / 2)))

    // Leave room for the article on the left or above the subject on phones.
    view.x =
      lerp(lerp(portrait ? 0.531 : 0.558, 0.5, board), portrait ? 0.5 : 0.71, approach) +
      enter * (portrait ? -0.029 : -0.006)
    const coverY = portrait ? 0.548 - 0.023 * smoothstep(aspect, 0.6, 0.83) : 0.539
    view.y = lerp(lerp(coverY, portrait ? 0.627 : 0.657, board), portrait ? 0.65 : 0.52, approach)

    // Swing the leaves outwards on their real hinges before crossing the sill.
    doors.forEach(({ hinge, s }) => {
      const delay = s === 1 ? 0.06 : 0
      hinge.rotation.y = -s * 1.59 * smoothstep(progress, 2.01 + delay, 2.41 + delay)
    })
    cargo.visible = progress > 2
    const lit = smoothstep(progress, 2.14, 2.56)
    warm.intensity = 1.55 * lit
    cool.intensity = 0.26 * lit
    lamps.color.setScalar(lit)
    amount.pose(progress)

    // Tighten the sun's shadow frustum with the shot. Only cull the exterior
    // once the door frame is behind the camera and the opaque liner fills it.
    ship.visible = progress < 2.78
    key.target.position.copy(view.at)
    key.position.set(-31, 22, 12).add(view.at)
    const ortho = key.shadow.camera
    const r = lerp(lerp(24, 8.5, board), 2, approach)
    ortho.left = ortho.bottom = -r
    ortho.right = ortho.top = r
    ortho.far = 85
    ortho.updateProjectionMatrix()
    key.shadow.normalBias = 0.022 * (r / 24)
    key.intensity = 3.03 * (1 - through)
    renderer.shadowMap.needsUpdate = through < 1
    previous = progress
    dirty = false
  }

  function render(progress: number, yaw: number, tilt: number, seconds = 0) {
    if (
      !dirty &&
      previous === progress &&
      Math.abs(yaw - previousYaw) + Math.abs(tilt - previousTilt) < 0.00006
    ) {
      if (ship.visible) ocean.draw(camera, waterline, progress, seconds, false)
      return
    }
    previousYaw = yaw
    previousTilt = tilt
    if (previous !== progress || dirty) pose(progress)
    const angle = view.heading + yaw * view.orbit
    const elevation = view.pitch + tilt * view.orbit
    camera.position.setFromSphericalCoords(view.distance, Math.PI / 2 - elevation, angle).add(view.at)
    // A drag on a tall phone must stay between the container walls.
    if (progress >= 2.5)
      camera.position.z = T.MathUtils.clamp(camera.position.z, door.z - 0.26, door.z + 0.26)
    camera.lookAt(view.at)
    camera.fov = view.fov
    camera.near = Math.min(1, view.distance * 0.048, lerp(1, 0.009, smoothstep(progress, 1.3, 2)))
    camera.far = view.distance + 86
    camera.setViewOffset(w, h, (0.5 - view.x) * w, (0.5 - view.y) * h, w, h)
    camera.updateMatrixWorld()
    if (ship.visible) ocean.draw(camera, waterline, progress, seconds, true)
    // Once on deck, the distant bridge recedes behind the nearer stacks.
    const horizon = lerp(32, 1.45, smoothstep(progress, 0.15, 1)) + view.distance
    finish(scene, camera, horizon, horizon + 6.7)
  }
  return { render, resize, sea }
}

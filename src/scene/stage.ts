import * as T from 'three'
import { makeFinish } from './finish'
import { makeShip, waterline } from './ship'
import { makeOcean } from './ocean'
import { liftSeat, makeContainer } from './containers'
import { makeResult } from './result'
import { issue } from '../issue'

import { marketLift } from './market'
import { flight } from './flight'
const { lerp, smoothstep } = T.MathUtils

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
  makeShip(scene)
  const lift = marketLift(scene, liftSeat())
  const { box, doors, cargo, lamps } = makeContainer(scene)
  const amount = makeResult(cargo, issue.outcome.amount)
  const eye = new T.Vector3(),
    at = new T.Vector3()
  const warm = new T.PointLight(0xffe3bf, 0, 1.55, 1.6)
  warm.position.set(2.08, 0.082, 0.056)
  const cool = new T.PointLight(0xaadfff, 0, 1.15, 1.6)
  cool.position.set(1.11, 0.15, 0.16)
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
  function resize() {
    w = Math.max(1, canvas.clientWidth)
    h = Math.max(1, canvas.clientHeight)
    portrait = w / h <= 1.05 || (w < 761 && h > 540)
    aspect = w / h
    const ratio = Math.min(window.devicePixelRatio, portrait ? 2 : 1.65, Math.sqrt(3456000 / (w * h)))
    renderer.setPixelRatio(drawStill ? 1 : ratio)
    renderer.setSize(w, h, false)
    ocean.resize(w, h)
    camera.aspect = aspect
    dirty = true
  }
  resize()
  function pose(progress: number) {
    lift(progress)
    doors.forEach(({ hinge, s }) => {
      hinge.rotation.y = -s * 1.44 * smoothstep(progress, 1.71, 2)
    })
    cargo.visible = progress > 1.71
    const lit = smoothstep(progress, 1.71, 1.93)
    warm.intensity = 1.32 * lit
    cool.intensity = 0.28 * lit
    lamps.color.setScalar(lit)
    amount.pose(progress)

    const onDeck = smoothstep(progress, 0.35, 1)
    const inLane = smoothstep(progress, 1.22, 1.92)
    key.target.position.copy(at)
    key.position.set(-31, 22, 12).add(at)
    const ortho = key.shadow.camera
    const r = lerp(lerp(27, 11, onDeck), 3.65, inLane)
    ortho.left = ortho.bottom = -r
    ortho.right = ortho.top = r
    ortho.far = 86
    ortho.updateProjectionMatrix()
    key.shadow.normalBias = (0.022 * r) / 24
    renderer.shadowMap.needsUpdate = true
    previous = progress
    dirty = false
  }

  const orbit = new T.Spherical()
  function render(progress: number, yaw: number, tilt: number, seconds = 0) {
    if (
      !dirty &&
      previous === progress &&
      Math.abs(yaw - previousYaw) + Math.abs(tilt - previousTilt) < 0.00006
    ) {
      ocean.draw(camera, waterline, progress, seconds, false)
      return
    }
    previousYaw = yaw
    previousTilt = tilt
    const view = flight(progress, portrait, aspect, eye, at)
    if (previous !== progress || dirty) pose(progress)
    const follow = lerp(
      lerp(0.74, 0.36, smoothstep(progress, 0, 1)),
      0.154,
      smoothstep(progress, 1, 1.35),
    )
    orbit.setFromVector3(eye.sub(at))
    orbit.theta += yaw * follow
    orbit.phi -= tilt * follow
    camera.position.setFromSpherical(orbit).add(at)
    if (progress > 1.33) camera.position.z = T.MathUtils.clamp(camera.position.z, -0.38, 0.38)
    camera.lookAt(at)
    camera.fov = view.fov
    camera.near = Math.min(1, orbit.radius * 0.048, lerp(1, 0.014, smoothstep(progress, 0.71, 1.2)))
    camera.far = orbit.radius + 86
    camera.setViewOffset(w, h, (0.5 - view.x) * w, (0.5 - view.y) * h, w, h)
    camera.updateMatrixWorld()
    ocean.draw(camera, waterline, progress, seconds, true)
    finish(scene, camera)
  }
  return { render, resize, sea }
}

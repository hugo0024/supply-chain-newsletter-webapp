import * as T from 'three'
import { makeFinish } from './finish'
import { makeShip, waterline } from './ship'
import { makeOcean } from './ocean'
import { makeContainer, featured } from './containers'

const { lerp, smoothstep, degToRad } = T.MathUtils
type View = {
  at: T.Vector3
  heading: number
  pitch: number
  span: number // width of the field of view at the focus point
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

function shadow(scene: T.Scene) {
  // Small, soft contact footprint below the keel, layered under the cast shadow.
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { strength: { value: 0.7 } },
    vertexShader: `
      varying vec2 st;
      void main(){ st=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader: `
      uniform float strength;
      varying vec2 st;
      void main(){
        float d = pow(abs(st.x), 4.) + pow(abs(st.y), 2.0);
        gl_FragColor=vec4(0.004,0.009,0.02, strength*pow(max(0.,1.-d),2.6));
      }
    `,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat)
  mesh.rotation.x = -Math.PI / 2
  scene.add(mesh)
  return mesh
}

export function makeStage(canvas: HTMLCanvasElement, drawStill = false) {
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
  const key = studioLights(scene, renderer)
  const finish = makeFinish(renderer)
  const sea = document.createElement('canvas')
  sea.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  const ocean = makeOcean(sea, drawStill)
  canvas.parentElement?.querySelector('.studio')?.append(sea)
  const { ship, stacks } = makeShip(scene)
  const { box, shipment, doors } = makeContainer(scene)
  const { pallet, hub, caliper, fasteners } = shipment
  const start = new T.Vector3(...featured)
  const ground = new T.Mesh(
    new T.PlaneGeometry(180, 180),
    new T.ShadowMaterial({ color: 0x000513, opacity: 0.45, transparent: true, depthWrite: false }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const contact = shadow(scene)
  let w = 1,
    h = 1,
    portrait = false,
    aspect = 1,
    dirty = true
  let previous = -1,
    previousYaw = 0,
    previousTilt = 0
  const view: View = { at: new T.Vector3(), heading: 0, pitch: 0, x: 0.5, y: 0.5, span: 55 }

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
    const open = smoothstep(progress, 0, 1)
    const select = smoothstep(progress, 1.01, 2)
    const inside = smoothstep(progress, 2, 3)
    const lift = smoothstep(progress, 1.03, 1.68)
    const drift = smoothstep(progress, 1.19, 1.99)
    // Top tiers move first. Each bay follows in turn, with the selected box
    // tracking its neighbours exactly until it leaves the stack.
    const tierLift = (tier: number, bay: number) => {
      const lag = (2 - tier) * 0.12 + bay * 0.033
      return smoothstep(progress, lag, lag + 0.58) * tier * 1.32
    }
    stacks.forEach((tier, i) => tier.children.forEach((bay, j) => (bay.position.y = tierLift(i, j))))
    box.position.copy(start)
    box.position.y += tierLift(2, 4) + lift * 7.3
    box.position.z += drift * 6.23
    // Carry the last bays below the frame as the camera follows the lift.
    // Keep the hull in view until it clears even the tall phone composition.
    ship.position.y = -24 * smoothstep(progress, 1.37, 1.93)
    ship.visible = progress < 1.95
    // The lens travels from a low bow view to broadside, then tracks the selected box.
    const heroSpan = portrait ? Math.max(35.4, aspect * 58.8) : Math.max(44.4, 30.7 * aspect)
    const broadSpan = portrait ? Math.max(46.5, aspect * 51) : Math.max(53, 32.9 * aspect)
    const faceSpan = portrait ? Math.max(3.65, aspect * 5.3) : Math.max(7.32, 3.75 * aspect)
    view.heading = lerp(lerp(lerp(portrait ? -0.924 : -0.8, -0.08, open), 0.919, select), 1.335, inside)
    const heroAngle = portrait ? 0.47 : 0.326 - 0.057 * smoothstep(aspect, 1.26, 1.65)
    view.pitch = lerp(lerp(lerp(heroAngle, 0.228, open), 0.243, select), 0.14, inside)
    const focus = smoothstep(progress, 1, 1.86)
    const zoom = smoothstep(progress, 1.13, 2)
    const portWidth = lerp(heroSpan, broadSpan, open)
    const subjectWidth = lerp(
      faceSpan,
      portrait ? Math.max(1.69, aspect * 3.38) : Math.max(2.5, 1.33 * aspect),
      inside,
    )
    view.span = portWidth * Math.pow(subjectWidth / portWidth, zoom)
    view.at.set(0, lerp(4.8, 5.6, open), 0).lerp(box.position, focus)
    view.at.x += inside * (1.73 + smoothstep(progress, 2.3, 3) * 1.04)
    view.at.y -= inside * 0.025
    view.x =
      lerp(lerp(portrait ? 0.531 : 0.558, 0.515, open), portrait ? 0.475 : 0.707, select) -
      inside * (portrait ? -0.126 : 0.024)
    view.y =
      lerp(
        lerp(
          portrait ? 0.548 - 0.023 * smoothstep(aspect, 0.6, 0.83) : 0.539,
          portrait ? 0.61 : 0.658,
          open,
        ),
        portrait ? 0.642 : 0.52,
        select,
      ) +
      inside * (portrait ? 0.026 : 0.005)
    const release = smoothstep(progress, 2.3, 2.945)
    pallet.position.x = 1.38 + release * 1.575
    hub.rotation.y = Math.PI / 2 - 0.68 * smoothstep(progress, 2.56, 3)
    hub.rotation.z = -0.35 * release
    caliper.position.x = smoothstep(progress, 2.76, 3) * 0.082
    fasteners.position.z = smoothstep(progress, 2.76, 3) * 0.095
    doors.forEach(({ hinge, s }) => {
      hinge.rotation.y = s * 2.41 * smoothstep(progress, 2.01 + (s === 1 ? 0.052 : 0), 2.422)
    })
    // Let the floor fall out of view between the wide stage and the product close-up.
    const near = smoothstep(progress, 1.61, 2)
    const scale = lerp(1, 0.085, near)
    ground.position.set(view.at.x, (box.position.y - 0.391) * near - 0.009, view.at.z)
    ground.scale.setScalar(scale)
    const alpha = near
    ground.visible = contact.visible = near > 0
    ground.material.opacity = 0.47 * alpha
    contact.position.set(lerp(0, view.at.x, near), ground.position.y + 0.006, view.at.z)
    contact.scale.set(
      lerp(50, lerp(4.6, 1.15, inside), near),
      lerp(13, lerp(1.65, 1.02, inside), near),
      1,
    )
    contact.material.uniforms.strength.value = 0.82 * alpha
    key.target.position.copy(view.at)
    key.position.set(lerp(-31, 5.5, near), lerp(22, 3.35, near), lerp(12, 1.6, near)).add(view.at)
    const ortho = key.shadow.camera
    const r = lerp(24, 2.6, near)
    ortho.left = ortho.bottom = -r
    ortho.right = ortho.top = r
    ortho.far = lerp(85, 15, near)
    ortho.updateProjectionMatrix()
    key.shadow.normalBias = 0.022 * scale
    renderer.shadowMap.needsUpdate = true
    previous = progress
    dirty = false
  }

  function render(progress: number, yaw: number, tilt: number, seconds = 0) {
    if (
      !dirty &&
      previous === progress &&
      Math.abs(yaw - previousYaw) + Math.abs(tilt - previousTilt) < 0.00006
    ) {
      ocean.draw(camera, waterline + ship.position.y, progress, seconds, false)
      return
    }
    previousYaw = yaw
    previousTilt = tilt
    if (previous !== progress || dirty) pose(progress)
    const angle = view.heading + yaw,
      elevation = view.pitch + tilt
    const fov = portrait ? 34 : 27
    const distance = (view.span * 0.5) / (aspect * Math.tan(degToRad(fov / 2)))
    camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, angle).add(view.at)
    camera.lookAt(view.at)
    camera.fov = fov
    camera.near = Math.min(1, distance * 0.048)
    camera.far = distance + 86
    camera.setViewOffset(w, h, (0.5 - view.x) * w, (0.5 - view.y) * h, w, h)
    camera.updateMatrixWorld()
    ocean.draw(camera, waterline + ship.position.y, progress, seconds, true)
    finish(scene, camera)
  }
  return { render, resize, sea }
}

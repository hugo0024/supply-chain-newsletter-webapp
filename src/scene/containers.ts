import * as T from 'three'
import { deckX, deckY } from './market'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  Assembly,
  type Point,
  group,
  clay,
  cool,
  pewter,
  glass,
  ink,
  orange,
  pearl,
  part,
  decal,
} from './model'

const length = 3.64,
  height = 0.78,
  beam = 0.738
const L = length / 2,
  H = height / 2,
  B = beam / 2
const pitch = 3.723
const location = (bay: number, row: number, tier: number): Point => [
  bay === 8 ? 18.53 : -14.92 + bay * pitch,
  4.102 + H + tier * (height + 0.023),
  row * (beam + 0.032) + Math.sign(row) * 0.156,
]
const featured: Point = [deckX(0.35) + L, deckY(5.71), 0]

// Bridge the two facing end rails in bays 2 and 3. Derive both the top
// surface and the seam from the same slots as the instanced containers.
export function liftSeat(): Point {
  const [aft, y, z] = location(2, 2, 2)
  const [fore] = location(3, 2, 2)
  return [(aft + fore) / 2, y + H, z]
}

// Derive the paint from the actual slot. The ends, roof and ribs are instanced
// separately, and their instance indices differ when a box is missing.
const palette = [
  '#194875',
  '#e55721',
  '#174362',
  '#148698',
  '#c64320',
  '#275d8c',
  '#ef802a',
  '#163653',
  '#269496',
  '#e9af4f',
  '#c7d1ca',
  '#1d5581',
]
function slotColor([x, y, z]: Point) {
  if (x < -14 && y > 5) {
    const bows = ['#145783', '#184676', '#d47835', '#148096', '#e76c23', '#155375', '#263d5d']
    return new T.Color(bows[Math.round(z / (beam + 0.032)) + 3])
  }
  const seed = Math.sin(x * 7.41 + y * 19.72 + z * 43.43) * 3415.23
  const idx = Math.floor((seed - Math.floor(seed)) * palette.length)
  return new T.Color(palette[idx]).multiplyScalar(1.08)
}
function layers(bay: number, row: number) {
  if (bay === 8 || bay === 0) return 2
  if (bay === 2 || bay === 3 || (row === 1 && bay === 4)) return 3
  return (bay * 3 + (row + 5) * 5) % 11 < 2 ? 2 : 3
}

function crates() {
  const body = new Assembly()
  body.box([0, 0, 0], [length - 0.02, height - 0.035, beam - 0.035], clay)
  for (const dir of [-1, 1]) {
    body.box([0, H - 0.023, dir * (B - 0.017)], [length, 0.046, 0.034], pearl)
    body.box([0, -H + 0.023, dir * (B - 0.017)], [length, 0.046, 0.034], cool)
    body.box([dir * (L - 0.021), 0, 0], [0.042, height, beam - 0.015], clay)
    body.box([dir * (L + 0.003), 0, 0], [0.012, 0.64, 0.65], cool)
    for (let i = -2; i <= 2; i++) body.box([dir * (L + 0.01), 0, i * 0.132], [0.014, 0.65, 0.023], pearl)
    for (let k = -1; k <= 1; k++) body.box([dir * (L + 0.016), k * 0.21, 0], [0.008, 0.035, 0.66], clay)
  }
  const ribs = new Assembly()
  for (let i = 0; i < 31; i++)
    ribs.box([(i - 15) * 0.113, 0, B - 0.013], [0.057, height - 0.102, 0.026], pearl)
  for (const s of [-1, 1]) ribs.box([s * (L - 0.034), 0, B - 0.013], [0.068, height, 0.028], pearl)
  const roof = new Assembly()
  for (let i = -15; i <= 15; i++) roof.box([i * 0.11, H - 0.012, 0], [0.054, 0.02, beam - 0.145], pearl)
  return [body.geometry(), ribs.geometry(), roof.geometry()]
}
function instance(
  parent: T.Group,
  geo: T.BufferGeometry,
  mat: T.Material,
  locations: Point[],
  paintBySlot = true,
) {
  const mesh = new T.InstancedMesh(geo, mat, locations.length)
  const m = new T.Matrix4()
  locations.forEach((v, i) => {
    mesh.setMatrixAt(i, m.makeTranslation(...v))
    if (paintBySlot) mesh.setColorAt(i, slotColor(v))
  })
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
}
export function makeStacks(ship: T.Group) {
  const [sides, ribs, tops] = crates()
  const bars = new Assembly()
  for (const k of [-1, 1]) {
    for (const inset of [0.087, 0.272]) {
      bars.box([-L - 0.023, 0, inset * k], [0.018, 0.684, 0.017], '#9aabb2')
      bars.box([-L - 0.033, -0.093, inset * k], [0.018, 0.034, 0.074], '#cfd5d1')
    }
  }
  bars.box([-L - 0.02, 0.129, 0.174], [0.018, 0.064, 0.085], '#ffbf42')
  const endLocks = bars.geometry()
  const stencil = new Assembly()
  stencil.box([1.51, 0.244, B + 0.006], [0.195, 0.04, 0.01], '#e6ebdf')
  stencil.box([1.48, 0.191, B + 0.006], [0.132, 0.024, 0.01], '#e6ebdf')
  stencil.box([-1.63, 0.224, B + 0.006], [0.082, 0.081, 0.01], '#fbe1a6')
  const marks = stencil.geometry()
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 })
  const stack: Point[] = [],
    outer: Point[] = [],
    inner: Point[] = [],
    roofs: Point[] = [],
    locks: Point[] = []
  const feet = new Assembly()
  for (let tier = 0; tier < 3; tier++) {
    for (let bay = 0; bay <= 8; bay++) {
      const end = bay === 8,
        n = bay === 0 || end ? 3 : 4
      if (!tier) {
        const [x] = location(bay, 0, 0)
        feet.box([x, 4.008, 0], [3.68, 0.175, n * 1.54 + 1.08], pewter)
        feet.box([x, 4.099, 0], [3.68, 0.033, n * 1.54 + 1.09], '#445668')
      }
      if ((end || bay === 0) && tier === 2) continue
      for (let row = -n; row <= n; row++) {
        if (!row || tier >= layers(bay, row)) continue
        const at = location(bay, row, tier)
        stack.push(at)
        if (row === n || row === -1 || tier >= layers(bay, row + 1)) outer.push(at)
        if (row === -n || row === 1 || tier >= layers(bay, row - 1)) inner.push(at)
        if (tier === layers(bay, row) - 1) roofs.push(at)
        if (bay <= 1 || end || tier >= layers(bay - 1, row)) locks.push(at)
      }
    }
  }
  // The stowed containers are stationary throughout the flight. Batch like parts across bays.
  instance(ship, sides, mat, stack)
  instance(ship, ribs, mat, outer)
  instance(ship, marks, mat, outer, false)
  instance(ship, ribs.clone().rotateY(Math.PI), mat, inner)
  instance(ship, endLocks, mat, locks, false)
  instance(ship, tops, mat, roofs)
  // Stow the customer container on a navy box at the far end of the aisle.
  feet.box([featured[0], 4.61, 0], [length, 1.02, 1.02], '#133455')
  for (const s of [-1, 1]) {
    const x = featured[0] - L
    feet.box([x, 4.61, s * 0.245], [0.04, 0.97, 0.473], '#1d5076')
    for (const z of [0.09, 0.403])
      feet.rod([x - 0.032, 4.17, z * s], [x - 0.032, 5.06, z * s], 0.014, pewter)
    feet.box([x - 0.046, 4.44, s * 0.13], [0.03, 0.046, 0.127], cool)
  }
  feet.mount(ship)
}

export function makeContainer(scene: T.Scene) {
  const box = group(scene, ...featured)
  box.rotation.y = Math.PI
  box.scale.set(1, 1.36, 1.39)
  const body = new Assembly()
  const paprika = '#df4215'
  for (const sign of [-1, 1]) {
    body.box([0, sign * (H - 0.022), 0], [length, 0.036, beam - 0.016], sign > 0 ? orange : paprika)
    body.box([0, 0, sign * (B - 0.026)], [length - 0.02, height - 0.052, 0.027], paprika)
    for (let j = -16; j <= 16; j++) {
      body.box([j * 0.104, 0, sign * (B - 0.013)], [0.06, height - 0.091, 0.022], orange)
    }
    for (const dy of [-1, 1]) {
      body.box([0, dy * (H - 0.019), sign * (B - 0.015)], [length, 0.038, 0.03], orange)
      body.box([dy * (L - 0.02), 0, sign * (B - 0.014)], [0.04, height, 0.028], orange)
      body.box([dy * (L - 0.016), 0, sign * (B - 0.045)], [0.021, height - 0.051, 0.017], paprika)
      for (const top of [-1, 1]) {
        body.box(
          [dy * (L - 0.022), top * (H - 0.02), sign * (B - 0.019)],
          [0.046, 0.043, 0.045],
          paprika,
        )
        body.box([dy * (L - 0.023), top * (H - 0.02), sign * (B + 0.004)], [0.022, 0.013, 0.001], glass)
      }
    }
  }
  for (let j = -14; j <= 14; j++) {
    body.box([j * 0.118, H - 0.004, 0], [0.067, 0.008, 0.59], orange)
  }
  body.box([-L + 0.02, 0, 0], [0.04, height - 0.02, beam - 0.02], orange)
  body.mount(box, 0.63, 0.07)
  // Unbranded equipment. Small handling stencils stay legible in the close-up.
  decal(
    box,
    [0.25, 0.14],
    [-1.58, 0.219, -B - 0.001],
    (g, w, h) => {
      g.fillStyle = '#f9e7bd'
      g.fillRect(0, 0, w * 0.6, h)
      g.fillStyle = '#122a39'
      for (let i = 0; i < 25; i++) g.fillRect(44 + i * 21, 70, i % 3 ? 11 : 4, 239)
      g.font = 'bold 120px monospace'
      g.fillText('130126', 45, 463)
      g.fillStyle = '#ffc731'
      g.fillRect(w * 0.7, 0, w * 0.3, w * 0.3)
      g.fillStyle = '#17252f'
      g.font = 'bold 220px sans-serif'
      g.fillText('!', w * 0.81, 235)
    },
    Math.PI,
  )
  decal(
    box,
    [0.24, 0.095],
    [1.6, 0.244, -B - 0.002],
    (g, w) => {
      g.fillStyle = '#fffae6'
      g.font = 'bold 119px monospace'
      g.fillText('130126  7', 5, 131, w - 10)
      g.fillText('42G1', 5, 298)
    },
    Math.PI,
  )
  for (const side of [-1, 1]) {
    decal(box, [0.157, 0.036], [L + 0.001, H - 0.022, side * 0.24], hazard, Math.PI / 2)
    decal(box, [0.157, 0.036], [side * 1.68, H - 0.022, -B - 0.002], hazard, Math.PI)
  }
  const doors = [-1, 1].map((s) => {
    const hinge = group(box, L, 0, s * (B - 0.022))
    const panel = group(hinge, 0, 0, (-s * (B - 0.022)) / 2)
    const d = new Assembly()
    d.box([0, 0, 0], [0.026, 0.696, 0.342], paprika)
    for (let j = -2; j <= 2; j++) d.box([0.012, j * 0.124, 0], [0.021, 0.085, 0.329], orange)
    for (let i = -2; i <= 2; i++) {
      d.box([-0.013, 0.126 * i, 0], [0.015, 0.069, 0.283], orange)
    }
    for (const side of [-1, 1]) {
      d.box([-0.018, 0, side * 0.154], [0.019, 0.692, 0.031], orange)
      d.box([-0.018, side * 0.323, 0], [0.019, 0.052, 0.332], orange)
      d.box([0.018, 0, side * 0.154], [0.019, 0.692, 0.031], orange)
      d.box([0.018, side * 0.323, 0], [0.019, 0.052, 0.332], orange)
      const z = 0.104 * side
      d.rod([0.034, -0.341, z], [0.034, 0.341, z], 0.009, cool)
      for (let j = -1; j <= 1; j++) {
        d.box([0.036, 0.247 * j, z], [0.016, 0.023, 0.054], pewter)
        d.box([0.046, 0.247 * j, z], [0.009, 0.027, 0.013], clay)
      }
      d.rod([0.05, -0.15, z], [0.05, -0.15, z * 0.23], 0.009, glass)
      d.box([0.046, -0.15, z * 0.66], [0.014, 0.042, 0.013], cool)
    }
    for (const y of [-0.28, -0.1, 0.1, 0.28]) {
      d.box([0.018, y, s * 0.151], [0.034, 0.033, 0.09], cool)
      d.rod([0.024, y - 0.024, s * 0.169], [0.024, y + 0.024, s * 0.169], 0.016, pewter)
    }
    if (s === 1) {
      decal(
        panel,
        [0.158, 0.182],
        [0.026, 0.136, 0],
        (g, w) => {
          g.fillStyle = '#fff4e2'
          g.font = 'bold 142px monospace'
          g.fillText('130126  7', 5, 162, w - 10)
          g.fillText('42G1', 5, 336)
          g.font = 'bold 84px monospace'
          ;[
            'MAX GR.  30 480 KG',
            'TARE      3 750 KG',
            'NET      26 730 KG',
            'CU. CAP.  67.7 M³',
          ].forEach((s, i) => g.fillText(s, 5, 611 + 112 * i, w - 10))
        },
        Math.PI / 2,
      )
    } else {
      d.box([0.026, -0.233, 0], [0.01, 0.067, 0.127], ink)
      decal(
        panel,
        [0.133, 0.125],
        [0.026, 0.134, 0],
        (g, w, h) => {
          g.fillStyle = '#ffc342'
          g.fillRect(0, 0, w, h)
          g.fillStyle = '#192b3a'
          g.textAlign = 'center'
          g.font = 'bold 153px sans-serif'
          g.fillText('CAUTION', w / 2, 192)
          g.font = 'bold 244px monospace'
          g.fillText('2.6 M', w / 2, 469)
          g.fillText('8′ 6″', w / 2, 712)
          g.fillRect(0, 810, w, h - 810)
          g.fillStyle = '#ffc342'
          g.font = 'bold 114px sans-serif'
          g.fillText('HEIGHT', w / 2, 928)
        },
        Math.PI / 2,
      )
    }
    d.mount(panel, 0.57, 0.16)
    return { hinge, s }
  })
  const cargo = group(box, 0, 0, 0)
  const lamps = interior(cargo)
  return { box, doors, cargo, lamps, doorX: L }
}

function hazard(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#ffe45c'
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#1e2129'
  g.transform(1, 0, -0.74, 1, 0, 0)
  for (let i = 0; i < 7; i++) g.fillRect(i * 192, 0, 95, h)
}

// Recessed work lights, lashing rails and the corrugated steel liner run continuously
// from the front sill to the rear bulkhead.
function interior(parent: T.Group) {
  const liner = new Assembly()
  const strips = new Assembly()
  const steel = '#2b4357',
    edge = '#45637a',
    dark = '#142334'
  liner.box([-L + 0.045, 0, 0], [0.012, 0.708, 0.66], steel)
  liner.box([0, 0.345, 0], [3.58, 0.014, 0.661], dark)
  for (let i = -5; i <= 5; i++) {
    liner.box([-L + 0.058, 0, i * 0.057], [0.022, 0.68, 0.029], edge)
  }
  for (let j = -16; j <= 16; j++) {
    liner.box([j * 0.105, 0.334, 0], [0.052, 0.016, 0.625], steel)
  }
  for (const s of [-1, 1]) {
    liner.box([0, 0, s * 0.326], [3.56, 0.691, 0.009], steel)
    for (let j = -16; j <= 16; j++) {
      liner.box([j * 0.105, 0, s * 0.317], [0.043, 0.64, 0.021], edge)
    }
    for (const y of [-0.31, 0.301]) {
      liner.box([0, y, s * 0.304], [3.54, 0.048, 0.039], dark)
      liner.box([0, y + 0.01, s * 0.282], [3.54, 0.004, 0.005], pewter)
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.508
      liner.box([x, 0, s * 0.305], [0.036, 0.658, 0.03], glass)
      liner.box([x, 0.303, s * 0.25], [0.474, 0.049, 0.07], dark)
      strips.box([x, 0.284, s * 0.249], [0.443, 0.016, 0.034], '#ffe7bd')
      strips.box([x, -0.307, s * 0.282], [0.354, 0.006, 0.011], '#ff781f')
      liner.box([x, 0.311, s * 0.135], [0.036, 0.03, 0.27], glass)
      for (const y of [-0.244, 0.247]) liner.box([x, y, s * 0.288], [0.01, 0.01, 0.009], pewter)
    }
  }
  liner.mount(parent, 0.72, 0.16)
  const lamps = new T.MeshBasicMaterial({ vertexColors: true })
  part(parent, strips.geometry(), lamps).castShadow = false
  parent.add(floor())
  return lamps
}

// A low-resolution, brushed metal reflection anchors the figure as it turns.
function floor() {
  const surface = new Reflector(new T.PlaneGeometry(3.6, 0.66), {
    textureWidth: 384,
    textureHeight: 384,
    multisample: 0,
    color: '#203448',
    shader: {
      uniforms: { color: { value: null }, textureMatrix: { value: null }, tDiffuse: { value: null } },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 mirror;
        varying vec2 st;
        void main(){
          st=uv;
          mirror=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec3 color;
        varying vec4 mirror;
        varying vec2 st;
        void main(){
          vec2 uv=mirror.xy/mirror.w;
          float grain=fract(sin(dot(floor(st*vec2(220.,750.)),vec2(45.2,81.1)))*413.62);
          vec3 reflection=vec3(0.);
          for(int i=-4; i<=4; ++i){
            vec2 stepUV=vec2((grain-.5)*.007,(float(i)+grain-.5)*.005);
            reflection+=texture2D(tDiffuse,uv+stepUV).rgb;
          }
          float seam=smoothstep(.01,.034,abs(fract(st.y*11.)-.5));
          vec3 base=color*(.9+.2*grain)+reflection*.013;
          gl_FragColor=vec4(base*(.64+.36*seam),1.);
        }`,
    },
  })
  surface.getRenderTarget().texture.type = T.UnsignedByteType
  surface.position.y = -0.336
  surface.rotation.x = -Math.PI / 2
  return surface
}

import './style.css'
import { chapters, issue } from './issue'
import { mount, number, fillArticle } from './layout'
import { makeSound } from './sound'
import type { makeStage } from './scene/stage'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
mount($('#app'))
const root = $('#stage')
const canvas = $<HTMLCanvasElement>('#model')
const index = $<HTMLDialogElement>('#index'),
  reader = $<HTMLDialogElement>('#reader')
const sound = makeSound()
const posters = import.meta.glob<string>('./fallback/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const sheets = [...document.querySelectorAll<HTMLElement>('.chapter')]
const pointer = $('.pointer')
const fromURL = () =>
  Math.max(
    0,
    chapters.findIndex((c) => c.id === location.hash.slice(1)),
  )
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const curve = (t: number) => t * t * (3 - 2 * t)
const reducedQuery = matchMedia('(prefers-reduced-motion:reduce)')
let reduced = reducedQuery.matches
let stage: ReturnType<typeof makeStage> | undefined
let chapter = fromURL(),
  progress = chapter
let raf = 0,
  prev = 0
let yaw = 0,
  pitch = 0,
  desiredYaw = 0,
  desiredPitch = 0
let intro = 0,
  dragging = false,
  active = false
let motion: { from: number; to: number; start: number; duration: number } | undefined
let statTime = 0
let oceanSeconds = 0
const overlay = () => index.open || reader.open
const portrait = () => innerWidth / innerHeight <= 1.05 || (innerWidth < 761 && innerHeight > 540)
const descriptions = [
  'Navy container ship with multicolored cargo and a foaming wake on blue water.',
  'Looking down the deck toward an orange container in the outer row.',
  'Close-up of the locking bars and twin doors of the orange container on deck.',
  `The open container reveals ${issue.outcome.amount} in savings on expedited shipments.`,
]
function title() {
  const headline = $('h1')
  for (const word of headline.querySelectorAll('span')) {
    const letters = [...word.textContent!]
    word.replaceChildren(
      ...letters.map((letter, i) => {
        const el = document.createElement('i')
        el.textContent = letter
        el.style.setProperty('--delay', (i + (word === headline.firstElementChild ? 0 : 6)) * 33 + 'ms')
        return el
      }),
    )
  }
}
function fit() {
  const node = $('h1')
  const width = innerWidth - parseFloat(getComputedStyle($('header')).left) * 1.68
  node.style.setProperty('--width', String(width / node.offsetWidth))
}
function grain() {
  const noise = document.createElement('canvas')
  noise.width = noise.height = 168
  const g = noise.getContext('2d')!
  const data = g.createImageData(168, 168)
  for (let i = 0; i < data.data.length; i += 4) {
    data.data[i] = data.data[i + 1] = data.data[i + 2] = Math.random() * 255
    data.data[i + 3] = 255
  }
  root.style.setProperty('--grain', 'url(' + noise.toDataURL() + ')')
}
function setMotion() {
  document.documentElement.classList.toggle('reduced', reduced)
  $('#motion').setAttribute('aria-pressed', String(reduced))
  if (reduced) {
    intro = 0
    desiredPitch = desiredYaw = pitch = yaw = 0
  }
  schedule()
}
function show(n: number, count = false) {
  for (let i = 0; i < sheets.length; i++) {
    sheets[i].classList.toggle('on', i === n)
    sheets[i].inert = i !== n
  }
  if (n === 1 && count && !reduced) statTime = performance.now()
  if (!statTime || reduced) $('.value').textContent = issue.market.volume.toFixed(2)
  $('#announcement').textContent = chapters[n].title
  canvas.setAttribute('aria-label', descriptions[n])
}
function nav(n: number) {
  root.dataset.chapter = String(n)
  root.style.setProperty('--progress', (100 * (n + 1)) / chapters.length + '%')
  $('.counter b').textContent = number(n)
  for (const button of document.querySelectorAll('nav button, .index-main button')) {
    if ((button as HTMLElement).dataset.goto === String(n)) button.setAttribute('aria-current', 'step')
    else button.removeAttribute('aria-current')
  }
  const cta = [
    matchMedia('(pointer:coarse)').matches ? 'Swipe to explore' : 'Scroll to explore',
    'Follow the cargo',
    'Open container',
    'Back to cover',
  ][n]
  $('#prompt span').textContent = cta
  $('#next').setAttribute(
    'aria-label',
    n === 3 ? 'Back to cover' : 'Next chapter, ' + chapters[n + 1].label,
  )
}
function backup(n: number) {
  const poster = $('#backup')
  const prefix = './fallback/' + (portrait() ? 'narrow' : 'wide') + '-'
  const url = posters[prefix + n + '.webp']
  // The still and its sea use identical framing. Text stays between the layers.
  $('.studio').style.backgroundImage =
    'url("' + posters[prefix + 'water-' + Math.min(n, 2) + '.webp'] + '")'
  poster.style.backgroundImage = 'url("' + url + '")'
  poster.setAttribute('role', 'img')
  poster.setAttribute('aria-label', descriptions[n])
  poster.removeAttribute('aria-hidden')
  root.classList.add('fallback')
}
function schedule() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(frame)
}
function frame(now: number) {
  raf = 0
  const dt = Math.min(80, now - prev)
  prev = now
  let needsFrame = false
  if (motion) {
    const t = reduced ? 1 : clamp((now - motion.start) / motion.duration)
    progress = motion.from + (motion.to - motion.from) * (0.4 * t + 0.6 * curve(t))
    if (t > 0.61 && !sheets[chapter].classList.contains('on')) show(chapter, true)
    if (t >= 1) {
      motion = undefined
      progress = chapter
      root.classList.remove('moving')
    } else needsFrame = true
  }
  if (statTime) {
    const q = reduced ? 1 : clamp((now - statTime) / 1060)
    $('.value').textContent = (issue.market.volume * (1 - (1 - q) ** 4)).toFixed(2)
    if (q >= 1) statTime = 0
    else needsFrame = true
  }
  let glide = 0
  if (intro > 0 && !reduced) {
    const t = clamp((now - intro) / 1960)
    glide = (1 - t) ** 3
    if (t < 1) needsFrame = true
    else intro = 0
  }
  const follow = reduced ? 1 : 1 - Math.exp(-dt * (dragging ? 0.023 : 0.0072))
  yaw += (desiredYaw - yaw) * follow
  pitch += (desiredPitch - pitch) * follow
  if (Math.abs(yaw - desiredYaw) + Math.abs(pitch - desiredPitch) > 0.0004) needsFrame = true
  if (stage && progress < 3 && !reduced && !overlay()) {
    oceanSeconds += dt / 1000
    needsFrame = true
  }
  stage?.render(progress, yaw - glide * 0.24, pitch + glide * 0.082, oceanSeconds)
  if (needsFrame) schedule()
}
function jump(n: number, write = true) {
  if (n === chapter || n < 0 || n >= chapters.length || !Number.isInteger(n)) return
  const from = progress
  if (intro) {
    // Carry the opening angle into a swipe made before the cover settles.
    const glide = (1 - clamp((performance.now() - intro) / 1960)) ** 3
    yaw -= glide * 0.24
    pitch += glide * 0.082
    intro = 0
  }
  desiredPitch = desiredYaw = 0
  dragging = false
  root.classList.remove('dragging')
  pointer.hidden = true
  for (const a of sheets) {
    a.classList.remove('on')
    a.inert = true
  }
  if (write) {
    // Sandboxed document viewers can allow navigation but disallow history edits.
    try {
      history.pushState(null, '', '#' + chapters[n].id)
    } catch {
      /* Keep chapter links local. */
    }
  }
  chapter = n
  nav(n)
  sound.cue(n)
  if (!stage || reduced) {
    motion = undefined
    root.classList.remove('moving')
    progress = n
    show(n)
    if (!stage) backup(n)
  } else {
    root.classList.add('moving')
    const length = Math.abs(n - from)
    motion = {
      from,
      to: n,
      start: performance.now(),
      duration: length > 1.15 ? 1000 + length * 835 : Math.max(from, n) > 2 ? 2250 : 1950,
    }
  }
  schedule()
}
function advance() {
  if (!motion) jump((chapter + 1) % chapters.length)
}
function resetPointer() {
  dragging = false
  root.classList.remove('dragging')
  desiredYaw = desiredPitch = 0
  pointer.hidden = true
  schedule()
}
function read() {
  if (!chapter || overlay() || motion) return
  resetPointer()
  fillArticle(chapter)
  reader.showModal()
  $('.reading').scrollTop = 0
}
function closePanels() {
  index.close()
  reader.close()
}
document.addEventListener('click', (event) => {
  const el = event.target as HTMLElement
  if (el === reader && event.clientX < reader.getBoundingClientRect().left) {
    reader.close()
    return
  }
  const button = el.closest('button')
  if (!button) return
  const { goto, dismiss, next, read: article } = button.dataset
  if (goto !== undefined) {
    closePanels()
    jump(Number(goto))
  } else if (next !== undefined) advance()
  else if (article !== undefined) read()
  else if (dismiss !== undefined) closePanels()
  else if (button.id === 'contents') {
    resetPointer()
    index.showModal()
  } else if (button.id === 'previous' && !motion) jump(chapter - 1)
  else if (button.id === 'sound') {
    const on = sound.toggle()
    button.setAttribute('aria-pressed', String(on))
    $('#sound span').textContent = on ? 'on' : 'off'
    if (on) sound.cue(chapter)
  } else if (button.id === 'motion') {
    reduced = !reduced
    setMotion()
  }
})
window.addEventListener('popstate', () => {
  closePanels()
  jump(fromURL(), false)
})
document.addEventListener('keydown', (event) => {
  if (overlay() || event.altKey || event.metaKey || event.ctrlKey || event.repeat) return
  if (event.key === ' ' && (event.target as HTMLElement).closest('button,a')) return
  const step: Record<string, number> = {
    PageDown: 1,
    ArrowRight: 1,
    ArrowDown: 1,
    ' ': 1,
    ArrowLeft: -1,
    ArrowUp: -1,
    PageUp: -1,
  }
  if (event.key === 'Home') jump(0)
  else if (event.key === 'End') jump(3)
  else if (step[event.key]) {
    event.preventDefault()
    if (!motion) jump(chapter + step[event.key])
  }
})

// A whole trackpad gesture advances one chapter, including its inertial tail.
let scroll = 0,
  lastWheel = -1000,
  taken = false
root.addEventListener(
  'wheel',
  (event) => {
    if (event.ctrlKey || overlay() || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return
    event.preventDefault()
    const now = performance.now(),
      d = event.deltaY * (event.deltaMode ? 28 : 1)
    if (now - lastWheel > 165 || scroll * d < 0) {
      scroll = 0
      taken = false
    }
    lastWheel = now
    if (taken || motion) return
    scroll += d
    if (Math.abs(scroll) > 25) {
      jump(chapter + Math.sign(scroll))
      taken = true
    }
  },
  { passive: false },
)

let startPoint: { x: number; y: number; id: number; object: boolean } | undefined
function onModel(x: number, y: number) {
  const center = portrait() ? [0.522, 0.627, 0.65, 0.65][chapter] : [0.54, 0.657, 0.52, 0.52][chapter]
  const left = portrait() ? 0.04 : [0.105, 0.07, 0.48, 0.47][chapter]
  const extent = chapter >= 2 ? (portrait() ? 0.17 : 0.31) : portrait() ? 0.149 : 0.204
  return x > left && x < 0.93 && Math.abs(y - center) < extent
}
root.addEventListener('pointerdown', (e) => {
  if (
    !e.isPrimary ||
    e.button !== 0 ||
    motion ||
    overlay() ||
    (e.target as HTMLElement).closest('button,a')
  )
    return
  const object = !!stage && onModel(e.clientX / innerWidth, e.clientY / innerHeight)
  startPoint = { x: e.clientX, y: e.clientY, id: e.pointerId, object }
  root.setPointerCapture(e.pointerId)
})
root.addEventListener('pointermove', (e) => {
  if (!e.isPrimary || motion || overlay()) return
  const x = e.clientX / innerWidth,
    y = e.clientY / innerHeight
  if (startPoint && startPoint.object && startPoint.id === e.pointerId) {
    const dx = e.clientX - startPoint.x,
      dy = e.clientY - startPoint.y
    if (dragging || (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 5)) {
      dragging = true
      pointer.hidden = true
      root.classList.add('dragging')
      desiredYaw = clamp((-dx / innerWidth) * 2.4, -0.66, 0.66)
      desiredPitch = clamp((dy / innerHeight) * 0.5, -0.115, 0.25)
      schedule()
      return
    }
  }
  if (e.pointerType === 'mouse' && stage && !reduced) {
    pointer.hidden = !onModel(x, y) || !!(e.target as HTMLElement).closest('button')
    pointer.style.transform = 'translate3d(' + (e.clientX + 16) + 'px,' + (e.clientY + 16) + 'px,0)'
    desiredYaw = (x - 0.5) * 0.081
    desiredPitch = (0.5 - y) * 0.054
    schedule()
  }
})
root.addEventListener('pointerup', (e) => {
  if (!startPoint || startPoint.id !== e.pointerId) return
  const dx = e.clientX - startPoint.x,
    dy = e.clientY - startPoint.y
  if (!dragging && Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx)) jump(chapter - Math.sign(dy))
  else if (!dragging && startPoint.object && Math.hypot(dx, dy) < 6) {
    if (chapter === 3) read()
    else advance()
  }
  startPoint = undefined
  resetPointer()
})
root.addEventListener('pointercancel', () => {
  startPoint = undefined
  resetPointer()
})
root.addEventListener('pointerleave', () => {
  if (!dragging) resetPointer()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) schedule()
})
reducedQuery.addEventListener('change', () => {
  reduced = reducedQuery.matches
  setMotion()
})
function resize() {
  fit()
  if (stage) stage.resize()
  else if (active) backup(chapter)
  schedule()
}
window.addEventListener('resize', resize)
index.addEventListener('close', schedule)
reader.addEventListener('close', schedule)
function loseContext(event: Event) {
  event.preventDefault()
  backup(chapter)
  motion = undefined
  progress = chapter
  stage?.sea.remove()
  stage = undefined
  root.classList.remove('moving')
  show(chapter)
}
canvas.addEventListener('webglcontextlost', loseContext)
canvas.addEventListener('webglcontextrestored', () => location.reload())

async function init() {
  grain()
  title()
  nav(chapter)
  fit()
  setMotion()
  document.fonts.ready.then(fit)
  show(chapter)
  const gl =
    window.WebGL2RenderingContext &&
    canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'high-performance' })
  if (!gl) {
    active = true
    backup(chapter)
    return
  }
  try {
    const { makeStage } = await import('./scene/stage')
    root.classList.remove('fallback')
    stage = makeStage(canvas)
    stage.sea.addEventListener('webglcontextlost', loseContext)
    progress = chapter
    stage.render(chapter, 0, 0)
    if (chapter === 0 && !reduced) intro = performance.now()
  } catch (error) {
    console.warn('Using static ship views.', error)
    root.querySelector('.studio canvas')?.remove()
    stage = undefined
    backup(chapter)
  }
  active = true
  schedule()
}
void init()

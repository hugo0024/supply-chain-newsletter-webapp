// A filtered sea wash and short pitched mechanical sounds. No audio until opt-in.
export function makeSound() {
  let ctx: AudioContext | undefined, master: GainNode
  let enabled = false
  let sleep = 0
  function setup() {
    const c = new AudioContext()
    master = c.createGain()
    master.gain.value = 0
    master.connect(c.destination)
    const samples = c.createBuffer(1, c.sampleRate * 6, c.sampleRate)
    const buffer = samples.getChannelData(0)
    for (let i = 0; i < buffer.length; i++) buffer[i] = Math.random() * 2 - 1
    const swell = c.createOscillator(),
      rate = c.createGain(),
      waves = c.createBufferSource(),
      filter = c.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 390
    swell.frequency.value = 0.108
    rate.gain.value = 156
    swell.connect(rate).connect(filter.frequency)
    waves.loop = true
    waves.buffer = samples
    waves.connect(filter).connect(master)
    swell.start()
    waves.start()
    return c
  }
  function toggle() {
    ctx ??= setup()
    clearTimeout(sleep)
    enabled = !enabled
    if (enabled) void ctx.resume()
    else sleep = window.setTimeout(() => ctx?.suspend(), 420)
    master.gain.setTargetAtTime(enabled ? 0.125 : 0, ctx.currentTime, 0.065)
    return enabled
  }
  function cue(chapter: number) {
    if (!enabled || !ctx) return
    const c = ctx
    for (const k of [0, 1]) {
      const wave = c.createOscillator(),
        v = c.createGain()
      const t = c.currentTime + k * 0.18
      wave.frequency.value = [146.83, 164.81, 220, 196][chapter] * (k ? 1.5 : 1)
      v.gain.setValueAtTime(0, t)
      v.gain.linearRampToValueAtTime(0.115, t + 0.04)
      v.gain.exponentialRampToValueAtTime(0.0001, t + 1.5)
      wave.connect(v).connect(master)
      wave.start(t)
      wave.stop(t + 1.55)
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (enabled && ctx) void (document.hidden ? ctx.suspend() : ctx.resume())
  })
  return { toggle, cue }
}

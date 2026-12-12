/** Beeps (Web Audio API, no sound files) and vibration. All calls fail silently where unsupported. */

let ctx: AudioContext | null = null

/** Browsers only allow audio after a tap: call this from a click handler. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    ctx = null
  }
}

function tone(frequency: number, durationMs: number, volume: number, delayMs = 0): void {
  if (!ctx) return
  const start = ctx.currentTime + delayMs / 1000
  const end = start + durationMs / 1000
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(end + 0.02)
}

export const sounds = {
  tick: () => tone(880, 90, 0.25),
  guess: () => tone(1320, 70, 0.12),
  skip: () => tone(330, 80, 0.12),
  timeUp: () => {
    tone(523, 180, 0.35)
    tone(392, 180, 0.35, 200)
    tone(262, 420, 0.35, 400)
  },
  roundDone: () => {
    tone(523, 120, 0.3)
    tone(659, 120, 0.3, 130)
    tone(784, 300, 0.3, 260)
  },
}

export function vibrate(pattern: number | number[]): void {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Not supported (e.g. iOS Safari).
  }
}

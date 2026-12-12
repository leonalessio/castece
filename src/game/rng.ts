/**
 * Small seeded random number generator (mulberry32).
 * The game state stores the seed, so the reducer stays pure and every
 * shuffle can be reproduced in tests.
 */
export function nextRandom(seed: number): [value: number, nextSeed: number] {
  const nextSeed = (seed + 0x6d2b79f5) | 0
  let t = nextSeed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296
  return [value, nextSeed]
}

/** Fisher–Yates shuffle. Returns a new array and the advanced seed. */
export function shuffle<T>(items: readonly T[], seed: number): [T[], number] {
  const result = [...items]
  let s = seed
  for (let i = result.length - 1; i > 0; i--) {
    const [r, next] = nextRandom(s)
    s = next
    const j = Math.floor(r * (i + 1))
    const tmp = result[i] as T
    result[i] = result[j] as T
    result[j] = tmp
  }
  return [result, s]
}

/** Inserts each item at a random position. Returns a new array and the advanced seed. */
export function insertRandomly<T>(items: readonly T[], extra: readonly T[], seed: number): [T[], number] {
  const result = [...items]
  let s = seed
  for (const item of extra) {
    const [r, next] = nextRandom(s)
    s = next
    result.splice(Math.floor(r * (result.length + 1)), 0, item)
  }
  return [result, s]
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31)
}

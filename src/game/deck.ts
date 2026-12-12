import { shuffle } from './rng'
import type { Card, CategoryId, Difficulty } from './types'

/** Lowercase, no accents, single spaces: used to spot duplicate cards. */
export function normalizeText(text: string): string {
  return text
    .toLocaleLowerCase('sl')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function slugify(text: string): string {
  return normalizeText(text).replace(/ /g, '-')
}

export interface DeckFilter {
  categories: CategoryId[]
  difficulties: Difficulty[]
}

export function filterCards(cards: readonly Card[], filter: DeckFilter): Card[] {
  return cards.filter(
    (c) => c.category !== 'lastne' && filter.categories.includes(c.category) && filter.difficulties.includes(c.difficulty),
  )
}

/** Turns the players' own entries into cards, dropping blanks and duplicates. */
export function ownCardsFrom(texts: readonly string[]): Card[] {
  const seen = new Set<string>()
  const cards: Card[] = []
  for (const raw of texts) {
    const text = raw.trim().replace(/\s+/g, ' ')
    const key = normalizeText(text)
    if (key === '' || seen.has(key)) continue
    seen.add(key)
    cards.push({ id: `lastna-${cards.length + 1}-${slugify(text)}`, text, category: 'lastne', difficulty: 2 })
  }
  return cards
}

/**
 * Picks the cards for one game: all of the players' own cards, then cards from the pool
 * matching the filter until `size` is reached. Cards in `preferred` are picked before the
 * others. A pool card with the same text as an own card is left out.
 */
export function buildDeck(
  pool: readonly Card[],
  own: readonly Card[],
  filter: DeckFilter,
  size: number,
  seed: number,
  preferred: ReadonlySet<string> = new Set(),
): [Card[], number] {
  const ownKeys = new Set(own.map((c) => normalizeText(c.text)))
  const candidates = filterCards(pool, filter).filter((c) => !ownKeys.has(normalizeText(c.text)))
  const [first, seedAfterFirst] = shuffle(
    candidates.filter((c) => preferred.has(c.id)),
    seed,
  )
  const [rest, nextSeed] = shuffle(
    candidates.filter((c) => !preferred.has(c.id)),
    seedAfterFirst,
  )
  const needed = Math.max(0, size - own.length)
  return [[...own, ...[...first, ...rest].slice(0, needed)], nextSeed]
}

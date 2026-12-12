import type { CategoryId, Difficulty } from '../game/types'

export interface CategoryInfo {
  id: CategoryId
  label: string
  emoji: string
}

/** Categories of the built-in deck. */
export const CATEGORIES: CategoryInfo[] = [
  { id: 'osebnosti', label: 'Osebnosti in zgodovina', emoji: '🎩' },
  { id: 'sport', label: 'Šport', emoji: '⛷️' },
  { id: 'glasba', label: 'Glasba', emoji: '🪗' },
  { id: 'zabava', label: 'Film, TV in zabava', emoji: '📺' },
  { id: 'kraji', label: 'Kraji in znamenitosti', emoji: '🏔️' },
  { id: 'hrana', label: 'Hrana in pijača', emoji: '🥟' },
  { id: 'liki', label: 'Knjige, liki in pravljice', emoji: '📖' },
  { id: 'poslovensko', label: 'Po slovensko', emoji: '🐝' },
  { id: 'svet', label: 'Svet', emoji: '🌍' },
]

/** Extra category for cards the players create about their own circle of friends. */
export const CIRCLE_CATEGORY: CategoryInfo = { id: 'nasa', label: 'Naša druščina', emoji: '🍻' }

/** Every category a card can have. */
export const ALL_CATEGORIES: CategoryInfo[] = [CIRCLE_CATEGORY, ...CATEGORIES]

export const OWN_CATEGORY = { label: 'Lastna kartica', emoji: '✍️' }

export const DIFFICULTIES: { id: Difficulty; label: string; single: string }[] = [
  { id: 1, label: 'Lahke', single: 'Lahka' },
  { id: 2, label: 'Srednje', single: 'Srednja' },
  { id: 3, label: 'Težke', single: 'Težka' },
]

export function categoryInfo(id: CategoryId | 'lastne'): { label: string; emoji: string } {
  if (id === 'lastne') return OWN_CATEGORY
  return ALL_CATEGORIES.find((c) => c.id === id) ?? OWN_CATEGORY
}

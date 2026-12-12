import type { CategoryId, Difficulty } from '../game/types'

export interface CategoryInfo {
  id: CategoryId
  label: string
  emoji: string
}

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

export const OWN_CATEGORY = { label: 'Lastna kartica', emoji: '✍️' }

export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 1, label: 'Lahke' },
  { id: 2, label: 'Srednje' },
  { id: 3, label: 'Težke' },
]

export function categoryInfo(id: CategoryId | 'lastne'): { label: string; emoji: string } {
  if (id === 'lastne') return OWN_CATEGORY
  return CATEGORIES.find((c) => c.id === id) ?? OWN_CATEGORY
}

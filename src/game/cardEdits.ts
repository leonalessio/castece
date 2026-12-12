import { ALL_CATEGORIES } from '../data/categories'
import { normalizeText } from './deck'
import type { Card, CategoryId, Difficulty } from './types'

/*
 * The players' changes to the deck, kept apart from the built-in cards so that
 * every change can be undone and the built-in deck can grow in later versions.
 */

export const MAX_CARD_LENGTH = 60
export const EXPORT_FORMAT = 'castece-kartice'

export interface CardDraft {
  text: string
  category: CategoryId
  difficulty: Difficulty
}

export interface CardEdits {
  v: 1
  /** Cards the players created. */
  custom: Card[]
  /** Built-in cards the players changed, by card id. */
  overrides: Record<string, CardDraft>
  /** Ids of cards (built-in or custom) left out of games. */
  hidden: string[]
}

export interface EditorCard extends Card {
  custom: boolean
  edited: boolean
  hidden: boolean
  /** The built-in card as shipped; null for custom cards. */
  original: Card | null
}

export function emptyEdits(): CardEdits {
  return { v: 1, custom: [], overrides: {}, hidden: [] }
}

export function newCardId(): string {
  return `moja-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

export function cleanText(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

/** Every card with its edit status, custom cards first. Includes hidden cards. */
export function editorCards(builtIn: readonly Card[], edits: CardEdits): EditorCard[] {
  const hidden = new Set(edits.hidden)
  const custom = edits.custom.map(
    (card): EditorCard => ({ ...card, custom: true, edited: false, hidden: hidden.has(card.id), original: null }),
  )
  const base = builtIn.map((card): EditorCard => {
    const override = edits.overrides[card.id]
    return {
      ...card,
      ...override,
      custom: false,
      edited: override !== undefined,
      hidden: hidden.has(card.id),
      original: card,
    }
  })
  return [...custom, ...base]
}

/** The cards games are dealt from: edits applied, hidden cards left out. */
export function playableCards(builtIn: readonly Card[], edits: CardEdits): Card[] {
  return editorCards(builtIn, edits)
    .filter((c) => !c.hidden)
    .map(({ id, text, category, difficulty }) => ({ id, text, category, difficulty }))
}

/** Returns a message explaining what is wrong with the draft, or null when it can be saved. */
export function validateDraft(
  draft: CardDraft,
  builtIn: readonly Card[],
  edits: CardEdits,
  exceptId: string | null = null,
): string | null {
  const text = cleanText(draft.text)
  if (text === '') return 'Vpiši besedilo kartice.'
  if (text.length > MAX_CARD_LENGTH) return `Kartica ima lahko največ ${MAX_CARD_LENGTH} znakov.`
  const key = normalizeText(text)
  if (key === '') return 'Besedilo mora vsebovati vsaj eno črko ali številko.'
  const duplicate = editorCards(builtIn, edits).find((c) => c.id !== exceptId && normalizeText(c.text) === key)
  if (duplicate) return duplicate.hidden ? 'Takšna kartica že obstaja, a je skrita.' : 'Takšna kartica že obstaja.'
  return null
}

export function addCard(edits: CardEdits, draft: CardDraft, id: string): CardEdits {
  const card: Card = { id, text: cleanText(draft.text), category: draft.category, difficulty: draft.difficulty }
  return { ...edits, custom: [card, ...edits.custom] }
}

export function updateCard(edits: CardEdits, builtIn: readonly Card[], id: string, draft: CardDraft): CardEdits {
  const next: CardDraft = { text: cleanText(draft.text), category: draft.category, difficulty: draft.difficulty }
  if (edits.custom.some((c) => c.id === id)) {
    return { ...edits, custom: edits.custom.map((c) => (c.id === id ? { ...c, ...next } : c)) }
  }
  const original = builtIn.find((c) => c.id === id)
  if (!original) return edits
  const overrides = { ...edits.overrides }
  const unchanged =
    original.text === next.text && original.category === next.category && original.difficulty === next.difficulty
  if (unchanged) delete overrides[id]
  else overrides[id] = next
  return { ...edits, overrides }
}

/** Deletes a custom card. Built-in cards cannot be deleted, only hidden. */
export function deleteCard(edits: CardEdits, id: string): CardEdits {
  return {
    ...edits,
    custom: edits.custom.filter((c) => c.id !== id),
    hidden: edits.hidden.filter((h) => h !== id),
  }
}

export function setHidden(edits: CardEdits, id: string, hidden: boolean): CardEdits {
  const others = edits.hidden.filter((h) => h !== id)
  return { ...edits, hidden: hidden ? [...others, id] : others }
}

/** Restores a built-in card to how it was shipped. */
export function resetCard(edits: CardEdits, id: string): CardEdits {
  const overrides = { ...edits.overrides }
  delete overrides[id]
  return { ...edits, overrides }
}

export function changeCounts(edits: CardEdits): { custom: number; edited: number; hidden: number } {
  return { custom: edits.custom.length, edited: Object.keys(edits.overrides).length, hidden: edits.hidden.length }
}

export function hasChanges(edits: CardEdits): boolean {
  const counts = changeCounts(edits)
  return counts.custom + counts.edited + counts.hidden > 0
}

/* ---------- Export and import ---------- */

export function exportEdits(edits: CardEdits): string {
  return JSON.stringify(
    {
      format: EXPORT_FORMAT,
      v: 1,
      custom: edits.custom,
      overrides: edits.overrides,
      hidden: edits.hidden,
    },
    null,
    2,
  )
}

export type ImportResult =
  | { ok: true; edits: CardEdits; added: number; edited: number; hidden: number }
  | { ok: false; error: string }

const CATEGORY_IDS = new Set<string>(ALL_CATEGORIES.map((c) => c.id))

function asDraft(value: unknown): CardDraft | null {
  if (typeof value !== 'object' || value === null) return null
  const { text, category, difficulty } = value as Record<string, unknown>
  if (typeof text !== 'string' || typeof category !== 'string' || !CATEGORY_IDS.has(category)) return null
  if (difficulty !== 1 && difficulty !== 2 && difficulty !== 3) return null
  const clean = cleanText(text)
  if (clean === '' || clean.length > MAX_CARD_LENGTH || normalizeText(clean) === '') return null
  return { text: clean, category: category as CategoryId, difficulty }
}

/**
 * Adds the changes from an exported file to the current ones. New custom cards are added
 * (skipping any that would duplicate a card), changes to built-in cards and hidden cards
 * from the file are applied. Nothing already here is removed.
 */
export function importEdits(
  json: string,
  current: CardEdits,
  builtIn: readonly Card[],
  makeId: () => string = newCardId,
): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return { ok: false, error: 'Datoteke ni mogoče prebrati.' }
  }
  if (typeof data !== 'object' || data === null || (data as Record<string, unknown>).format !== EXPORT_FORMAT) {
    return { ok: false, error: 'To ni datoteka s karticami za Čas teče.' }
  }
  const file = data as Record<string, unknown>
  let edits = current
  let added = 0
  let edited = 0
  let hidden = 0

  // Custom cards. Keep the file's id unless it is taken, and remember the mapping for `hidden`.
  const idMap = new Map<string, string>()
  const takenIds = new Set([...builtIn.map((c) => c.id), ...current.custom.map((c) => c.id)])
  for (const item of Array.isArray(file.custom) ? file.custom : []) {
    const draft = asDraft(item)
    if (!draft || validateDraft(draft, builtIn, edits) !== null) continue
    const fileId = (item as Record<string, unknown>).id
    const id = typeof fileId === 'string' && fileId.startsWith('moja-') && !takenIds.has(fileId) ? fileId : makeId()
    takenIds.add(id)
    if (typeof fileId === 'string') idMap.set(fileId, id)
    edits = addCard(edits, draft, id)
    added++
  }

  // Changes to built-in cards.
  const overrides = file.overrides
  if (typeof overrides === 'object' && overrides !== null) {
    for (const [id, value] of Object.entries(overrides)) {
      const draft = asDraft(value)
      if (!draft || !builtIn.some((c) => c.id === id) || validateDraft(draft, builtIn, edits, id) !== null) continue
      const now = edits.overrides[id]
      if (now && now.text === draft.text && now.category === draft.category && now.difficulty === draft.difficulty) continue
      edits = updateCard(edits, builtIn, id, draft)
      edited++
    }
  }

  // Hidden cards.
  const known = new Set([...builtIn.map((c) => c.id), ...edits.custom.map((c) => c.id)])
  for (const raw of Array.isArray(file.hidden) ? file.hidden : []) {
    if (typeof raw !== 'string') continue
    const id = idMap.get(raw) ?? raw
    if (!known.has(id) || edits.hidden.includes(id)) continue
    edits = setHidden(edits, id, true)
    hidden++
  }

  return { ok: true, edits, added, edited, hidden }
}

/** Reads stored edits defensively; anything malformed is dropped. */
export function sanitizeEdits(value: unknown): CardEdits {
  const edits = emptyEdits()
  if (typeof value !== 'object' || value === null) return edits
  const data = value as Record<string, unknown>
  if (Array.isArray(data.custom)) {
    for (const item of data.custom) {
      const draft = asDraft(item)
      const id = (item as Record<string, unknown>).id
      if (draft && typeof id === 'string') edits.custom.push({ id, ...draft })
    }
  }
  if (typeof data.overrides === 'object' && data.overrides !== null) {
    for (const [id, item] of Object.entries(data.overrides)) {
      const draft = asDraft(item)
      if (draft) edits.overrides[id] = draft
    }
  }
  if (Array.isArray(data.hidden)) edits.hidden = data.hidden.filter((h): h is string => typeof h === 'string')
  return edits
}

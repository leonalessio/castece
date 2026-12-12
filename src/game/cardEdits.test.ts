import { describe, expect, it } from 'vitest'
import {
  addCard,
  deleteCard,
  editorCards,
  emptyEdits,
  exportEdits,
  importEdits,
  playableCards,
  resetCard,
  sanitizeEdits,
  setHidden,
  updateCard,
  validateDraft,
  type CardDraft,
} from './cardEdits'
import { buildDeck } from './deck'
import type { Card } from './types'

const builtIn: Card[] = [
  { id: 'hrana-potica', text: 'Potica', category: 'hrana', difficulty: 1 },
  { id: 'kraji-triglav', text: 'Triglav', category: 'kraji', difficulty: 1 },
  { id: 'liki-kekec', text: 'Kekec', category: 'liki', difficulty: 1 },
]

const draft = (text: string, category: CardDraft['category'] = 'nasa', difficulty: CardDraft['difficulty'] = 2) => ({
  text,
  category,
  difficulty,
})

describe('creating and editing cards', () => {
  it('adds a custom card in front, tidying the text', () => {
    const edits = addCard(emptyEdits(), draft('  Stric   Tone '), 'moja-1')
    const cards = playableCards(builtIn, edits)
    expect(cards[0]).toEqual({ id: 'moja-1', text: 'Stric Tone', category: 'nasa', difficulty: 2 })
    expect(cards).toHaveLength(4)
  })

  it('edits a custom card in place', () => {
    let edits = addCard(emptyEdits(), draft('Stric Tone'), 'moja-1')
    edits = updateCard(edits, builtIn, 'moja-1', draft('Teta Mici', 'nasa', 3))
    expect(edits.custom).toEqual([{ id: 'moja-1', text: 'Teta Mici', category: 'nasa', difficulty: 3 }])
  })

  it('stores a change to a built-in card as an override and can restore it', () => {
    let edits = updateCard(emptyEdits(), builtIn, 'liki-kekec', draft('Kekec in Pehta', 'liki', 2))
    const kekec = editorCards(builtIn, edits).find((c) => c.id === 'liki-kekec')!
    expect(kekec).toMatchObject({ text: 'Kekec in Pehta', difficulty: 2, edited: true, custom: false })
    expect(kekec.original?.text).toBe('Kekec')
    edits = resetCard(edits, 'liki-kekec')
    expect(edits.overrides).toEqual({})
  })

  it('drops the override when a built-in card is edited back to the original', () => {
    let edits = updateCard(emptyEdits(), builtIn, 'liki-kekec', draft('Kekec!', 'liki', 1))
    edits = updateCard(edits, builtIn, 'liki-kekec', draft('Kekec', 'liki', 1))
    expect(edits.overrides).toEqual({})
  })

  it('hides cards from games but keeps them in the editor', () => {
    const edits = setHidden(emptyEdits(), 'kraji-triglav', true)
    expect(playableCards(builtIn, edits).map((c) => c.id)).not.toContain('kraji-triglav')
    expect(editorCards(builtIn, edits).find((c) => c.id === 'kraji-triglav')?.hidden).toBe(true)
    expect(setHidden(edits, 'kraji-triglav', false).hidden).toEqual([])
  })

  it('deletes custom cards together with their hidden mark', () => {
    let edits = addCard(emptyEdits(), draft('Stric Tone'), 'moja-1')
    edits = setHidden(edits, 'moja-1', true)
    edits = deleteCard(edits, 'moja-1')
    expect(edits.custom).toEqual([])
    expect(edits.hidden).toEqual([])
  })
})

describe('validateDraft', () => {
  it('rejects empty, too long and duplicate cards', () => {
    const edits = setHidden(emptyEdits(), 'kraji-triglav', true)
    expect(validateDraft(draft('   '), builtIn, edits)).toMatch(/Vpiši/)
    expect(validateDraft(draft('x'.repeat(61)), builtIn, edits)).toMatch(/60/)
    expect(validateDraft(draft('!!!'), builtIn, edits)).toMatch(/črko/)
    expect(validateDraft(draft('POTICA'), builtIn, edits)).toBe('Takšna kartica že obstaja.')
    expect(validateDraft(draft('triglav'), builtIn, edits)).toMatch(/skrita/)
    expect(validateDraft(draft('Stric Tone'), builtIn, edits)).toBeNull()
  })

  it('allows a card to keep its own text when edited', () => {
    expect(validateDraft(draft('Potica', 'hrana', 3), builtIn, emptyEdits(), 'hrana-potica')).toBeNull()
  })
})

describe('export and import', () => {
  it('round-trips into an empty deck', () => {
    let edits = addCard(emptyEdits(), draft('Stric Tone'), 'moja-1')
    edits = updateCard(edits, builtIn, 'liki-kekec', draft('Kekec in Pehta', 'liki', 2))
    edits = setHidden(edits, 'kraji-triglav', true)
    edits = setHidden(edits, 'moja-1', true)
    const result = importEdits(exportEdits(edits), emptyEdits(), builtIn)
    expect(result).toMatchObject({ ok: true, added: 1, edited: 1, hidden: 2 })
    if (result.ok) expect(result.edits).toEqual(edits)
  })

  it('reports nothing new when the same file is imported again', () => {
    let edits = addCard(emptyEdits(), draft('Stric Tone'), 'moja-1')
    edits = updateCard(edits, builtIn, 'liki-kekec', draft('Kekec in Pehta', 'liki', 2))
    edits = setHidden(edits, 'kraji-triglav', true)
    const result = importEdits(exportEdits(edits), edits, builtIn)
    expect(result).toMatchObject({ ok: true, added: 0, edited: 0, hidden: 0 })
    if (result.ok) expect(result.edits).toEqual(edits)
  })

  it('merges without duplicating cards and remaps taken ids', () => {
    const mine = addCard(emptyEdits(), draft('Teta Mici'), 'moja-1')
    const theirs = addCard(addCard(emptyEdits(), draft('teta mici'), 'moja-9'), draft('Stric Tone'), 'moja-1')
    const hiddenTheirs = setHidden(theirs, 'moja-1', true)
    const result = importEdits(exportEdits(hiddenTheirs), mine, builtIn, () => 'moja-new')
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.added).toBe(1)
    expect(result.edits.custom.map((c) => [c.id, c.text])).toEqual([
      ['moja-new', 'Stric Tone'],
      ['moja-1', 'Teta Mici'],
    ])
    expect(result.edits.hidden).toEqual(['moja-new'])
  })

  it('skips invalid entries and rejects files that are not card exports', () => {
    const file = JSON.stringify({
      format: 'castece-kartice',
      custom: [{ text: 'Dobra', category: 'nasa', difficulty: 2 }, { text: 'Slaba', category: 'xx', difficulty: 2 }],
      overrides: { 'ni-je': { text: 'X', category: 'nasa', difficulty: 1 } },
      hidden: ['ni-je', 42],
    })
    const result = importEdits(file, emptyEdits(), builtIn, () => 'moja-x')
    expect(result).toMatchObject({ ok: true, added: 1, edited: 0, hidden: 0 })
    expect(importEdits('{"cards":[]}', emptyEdits(), builtIn)).toMatchObject({ ok: false })
    expect(importEdits('not json', emptyEdits(), builtIn)).toMatchObject({ ok: false })
  })
})

describe('sanitizeEdits', () => {
  it('keeps valid data and drops the rest', () => {
    const edits = sanitizeEdits({
      custom: [{ id: 'moja-1', text: 'Stric Tone', category: 'nasa', difficulty: 1 }, { id: 'moja-2', text: '' }],
      overrides: { 'liki-kekec': { text: 'Kekec 2', category: 'liki', difficulty: 2 }, bad: 5 },
      hidden: ['kraji-triglav', null],
    })
    expect(edits.custom).toHaveLength(1)
    expect(Object.keys(edits.overrides)).toEqual(['liki-kekec'])
    expect(edits.hidden).toEqual(['kraji-triglav'])
    expect(sanitizeEdits('garbage')).toEqual(emptyEdits())
  })
})

describe('buildDeck with preferred cards', () => {
  it('deals preferred cards first', () => {
    const pool: Card[] = Array.from({ length: 30 }, (_, i) => ({
      id: `c${i}`,
      text: `Kartica ${i}`,
      category: 'nasa',
      difficulty: 1,
    }))
    const preferred = new Set(['c3', 'c17', 'c29'])
    for (const seed of [1, 2, 3, 4, 5]) {
      const [deck] = buildDeck(pool, [], { categories: ['nasa'], difficulties: [1] }, 5, seed, preferred)
      expect(deck.map((c) => c.id)).toEqual(expect.arrayContaining(['c3', 'c17', 'c29']))
    }
  })
})

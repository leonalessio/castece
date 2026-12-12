import { describe, expect, it } from 'vitest'
import { BUILT_IN_CARDS } from '../data/cards'
import { CATEGORIES } from '../data/categories'
import { buildDeck, filterCards, normalizeText, ownCardsFrom } from './deck'
import type { DeckFilter } from './deck'

const everything: DeckFilter = { categories: CATEGORIES.map((c) => c.id), difficulties: [1, 2, 3] }

describe('built-in deck', () => {
  it('has at least 300 cards', () => {
    expect(BUILT_IN_CARDS.length).toBeGreaterThanOrEqual(300)
  })

  it('has no duplicate cards', () => {
    const keys = BUILT_IN_CARDS.map((c) => normalizeText(c.text))
    const duplicates = keys.filter((k, i) => keys.indexOf(k) !== i)
    expect(duplicates).toEqual([])
    expect(new Set(BUILT_IN_CARDS.map((c) => c.id)).size).toBe(BUILT_IN_CARDS.length)
  })

  it('has easy cards in every category', () => {
    for (const { id } of CATEGORIES) {
      const easy = BUILT_IN_CARDS.filter((c) => c.category === id && c.difficulty === 1)
      expect(easy.length, id).toBeGreaterThan(0)
    }
  })
})

describe('normalizeText', () => {
  it('ignores case, accents and punctuation', () => {
    expect(normalizeText('  Novak  Đoković! ')).toBe('novak dokovic')
    expect(normalizeText('Čebelica Maja')).toBe(normalizeText('cebelica maja'))
  })
})

describe('ownCardsFrom', () => {
  it('drops blanks and duplicates and tidies spaces', () => {
    const cards = ownCardsFrom(['  Babica  Mici ', '', 'babica mici', 'Stric Tone'])
    expect(cards.map((c) => c.text)).toEqual(['Babica Mici', 'Stric Tone'])
    expect(cards.every((c) => c.category === 'lastne')).toBe(true)
  })
})

describe('buildDeck', () => {
  it('fills up to the requested size from the filtered cards', () => {
    const filter: DeckFilter = { categories: ['hrana'], difficulties: [1] }
    const [deck] = buildDeck(BUILT_IN_CARDS, [], filter, 10, 7)
    expect(deck).toHaveLength(10)
    expect(deck.every((c) => c.category === 'hrana' && c.difficulty === 1)).toBe(true)
  })

  it('always includes own cards and skips built-in cards with the same text', () => {
    const own = ownCardsFrom(['Potica', 'Moj sosed'])
    const [deck] = buildDeck(BUILT_IN_CARDS, own, everything, 20, 7)
    expect(deck).toHaveLength(20)
    expect(deck.slice(0, 2)).toEqual(own)
    expect(deck.filter((c) => normalizeText(c.text) === 'potica')).toHaveLength(1)
  })

  it('returns fewer cards when the filter does not have enough', () => {
    const filter: DeckFilter = { categories: ['svet'], difficulties: [3] }
    const available = filterCards(BUILT_IN_CARDS, filter).length
    const [deck] = buildDeck(BUILT_IN_CARDS, [], filter, 500, 7)
    expect(deck).toHaveLength(available)
  })
})

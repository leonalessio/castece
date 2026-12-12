import { ALL_CATEGORIES } from './data/categories'
import { buildDeck, ownCardsFrom } from './game/deck'
import { createGame } from './game/engine'
import { randomSeed } from './game/rng'
import type { Card, CategoryId, Difficulty, GameState } from './game/types'

export interface TeamDraft {
  name: string
  color: string
  players: string[]
}

export interface SetupConfig {
  teams: TeamDraft[]
  cardCount: number
  categories: CategoryId[]
  difficulties: Difficulty[]
  turnSeconds: number
  skipAllowed: [boolean, boolean, boolean]
  ownCardsPerPlayer: number
  /** Deal the players' custom cards before built-in ones. */
  preferCustom: boolean
}

export const TEAM_PRESETS: { name: string; color: string }[] = [
  { name: 'Modri', color: '#5b9dff' },
  { name: 'Rdeči', color: '#ff6b81' },
  { name: 'Zeleni', color: '#3fd49a' },
  { name: 'Rumeni', color: '#ffc94a' },
]

export const MIN_TEAMS = 2
export const MAX_TEAMS = 4
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 10

export const CARD_COUNT_OPTIONS = [20, 30, 40, 50, 60]
export const TURN_SECONDS_OPTIONS = [30, 45, 60, 90]
export const OWN_CARDS_OPTIONS = [0, 2, 3, 5]

export function defaultSetup(): SetupConfig {
  return {
    teams: TEAM_PRESETS.slice(0, 2).map((p) => ({ ...p, players: ['', ''] })),
    cardCount: 40,
    categories: ALL_CATEGORIES.map((c) => c.id),
    difficulties: [1, 2],
    turnSeconds: 30,
    skipAllowed: [false, true, true],
    ownCardsPerPlayer: 0,
    preferCustom: true,
  }
}

export function newTeamDraft(existing: TeamDraft[]): TeamDraft {
  const used = new Set(existing.map((t) => t.color))
  const preset = TEAM_PRESETS.find((p) => !used.has(p.color)) ?? TEAM_PRESETS[0]!
  return { ...preset, players: ['', ''] }
}

/** Fills in blank team and player names. */
export function finalTeams(config: SetupConfig): TeamDraft[] {
  return config.teams.map((team, i) => ({
    name: team.name.trim() || TEAM_PRESETS[i]?.name || `Ekipa ${i + 1}`,
    color: team.color,
    players: team.players.map((p, j) => p.trim() || `Igralec ${j + 1}`),
  }))
}

/**
 * Deals a new game. `pool` is the deck with the players' edits applied;
 * `customIds` are the cards they created, dealt first when `preferCustom` is on.
 */
export function startGame(config: SetupConfig, ownTexts: string[], pool: Card[], customIds: ReadonlySet<string>): GameState {
  const own = ownCardsFrom(ownTexts)
  const [cards, seed] = buildDeck(
    pool,
    own,
    { categories: config.categories, difficulties: config.difficulties },
    config.cardCount,
    randomSeed(),
    config.preferCustom ? customIds : new Set(),
  )
  return createGame(finalTeams(config), cards, { turnSeconds: config.turnSeconds, skipAllowed: config.skipAllowed }, seed)
}

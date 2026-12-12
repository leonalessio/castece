export type CategoryId =
  | 'osebnosti'
  | 'sport'
  | 'glasba'
  | 'zabava'
  | 'kraji'
  | 'hrana'
  | 'liki'
  | 'poslovensko'
  | 'svet'
  /** For cards about people and in-jokes from the players' own circle. Empty in the built-in deck. */
  | 'nasa'

/** 1 = lahka, 2 = srednja, 3 = težka */
export type Difficulty = 1 | 2 | 3

export interface Card {
  id: string
  text: string
  /** `lastne` marks cards the players wrote themselves. */
  category: CategoryId | 'lastne'
  difficulty: Difficulty
}

export interface Team {
  id: string
  name: string
  color: string
  players: string[]
  /** Index of the player who explains on this team's next turn. */
  nextPlayer: number
}

export type RoundIndex = 0 | 1 | 2

export interface GameSettings {
  turnSeconds: number
  /** Whether skipping is allowed, per round. */
  skipAllowed: [boolean, boolean, boolean]
}

export type Phase =
  | 'roundIntro'
  | 'turnReady'
  | 'playing'
  | 'turnReview'
  | 'roundEnd'
  | 'gameEnd'

export interface PendingTurn {
  team: number
  player: number
  durationMs: number
  /** True when this turn continues with time left over from the previous one. */
  carried: boolean
}

export interface ActiveTurn extends PendingTurn {
  /** Time used before the current running stretch (pauses split a turn into stretches). */
  elapsedMs: number
  /** Timestamp when the current running stretch started; null while paused or ended. */
  runningSince: number | null
  guessed: string[]
  /** Guessed cards that were taken back in the turn review. */
  rejected: string[]
  skips: number
  endedBy: 'time' | 'deckEmpty' | null
  remainingMs: number
}

export interface GameState {
  v: 1
  settings: GameSettings
  teams: Team[]
  cards: Card[]
  round: RoundIndex
  phase: Phase
  /** Card ids still to be guessed in this round. The current card is pile[0]. */
  pile: string[]
  /** Points per round per team: scores[round][team]. */
  scores: number[][]
  /** Team whose turn comes next. */
  currentTeam: number
  pending: PendingTurn | null
  turn: ActiveTurn | null
  /** Turn carried into the next round by the team that guessed the last card. */
  carry: PendingTurn | null
  seed: number
}

export type GameAction =
  | { type: 'beginRound' }
  | { type: 'startTurn'; now: number }
  | { type: 'guess'; now: number }
  | { type: 'skip'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'timeUp'; now: number }
  | { type: 'toggleReview'; cardId: string }
  | { type: 'confirmTurn' }
  | { type: 'nextRound' }

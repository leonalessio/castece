import { insertRandomly, shuffle } from './rng'
import type { ActiveTurn, Card, GameAction, GameSettings, GameState, PendingTurn, Team } from './types'

/** A tap this soon after the timer ran out still counts (the timer tick may lag a little). */
export const GUESS_GRACE_MS = 400
/** Leftover time shorter than this is not carried into the next turn. */
export const MIN_CARRY_MS = 1000

export const ROUND_COUNT = 3

export interface NewTeam {
  name: string
  color: string
  players: string[]
}

export function createGame(
  teams: NewTeam[],
  cards: Card[],
  settings: GameSettings,
  seed: number,
): GameState {
  if (teams.length < 2) throw new Error('Potrebni sta vsaj dve ekipi.')
  if (cards.length === 0) throw new Error('Igra potrebuje vsaj eno kartico.')
  const [pile, nextSeed] = shuffle(
    cards.map((c) => c.id),
    seed,
  )
  return {
    v: 1,
    settings,
    teams: teams.map(
      (t, i): Team => ({
        id: `ekipa-${i + 1}`,
        name: t.name,
        color: t.color,
        players: t.players,
        nextPlayer: 0,
      }),
    ),
    cards,
    round: 0,
    phase: 'roundIntro',
    pile,
    scores: Array.from({ length: ROUND_COUNT }, () => teams.map(() => 0)),
    currentTeam: 0,
    pending: null,
    turn: null,
    carry: null,
    seed: nextSeed,
  }
}

/** Milliseconds left in a turn at time `now`. Can be negative once time is up. */
export function remainingMs(turn: ActiveTurn, now: number): number {
  const running = turn.runningSince === null ? 0 : now - turn.runningSince
  return turn.durationMs - turn.elapsedMs - running
}

export function isPaused(turn: ActiveTurn): boolean {
  return turn.runningSince === null && turn.endedBy === null
}

export function currentCard(state: GameState): Card | null {
  if (state.phase !== 'playing') return null
  const id = state.pile[0]
  return id === undefined ? null : findCard(state, id)
}

export function findCard(state: GameState, id: string): Card | null {
  return state.cards.find((c) => c.id === id) ?? null
}

export function canSkip(state: GameState): boolean {
  return state.phase === 'playing' && state.settings.skipAllowed[state.round] && state.pile.length > 1
}

export function totalScores(state: GameState): number[] {
  return state.teams.map((_, team) => state.scores.reduce((sum, round) => sum + (round[team] ?? 0), 0))
}

/** Indexes of the teams with the highest total (more than one on a tie). */
export function winners(state: GameState): number[] {
  const totals = totalScores(state)
  const best = Math.max(...totals)
  return totals.flatMap((t, i) => (t === best ? [i] : []))
}

export function playerName(state: GameState, team: number, player: number): string {
  return state.teams[team]?.players[player] ?? ''
}

function pendingFor(state: GameState, team: number): PendingTurn {
  return {
    team,
    player: state.teams[team]?.nextPlayer ?? 0,
    durationMs: state.settings.turnSeconds * 1000,
    carried: false,
  }
}

function endTurn(state: GameState, turn: ActiveTurn, endedBy: 'time' | 'deckEmpty', now: number): GameState {
  const left = Math.max(0, remainingMs(turn, now))
  const elapsed = turn.durationMs - left
  return {
    ...state,
    phase: 'turnReview',
    turn: { ...turn, elapsedMs: elapsed, runningSince: null, endedBy, remainingMs: left },
  }
}

/** Moves the explainer rotation on for `team` and hands the next turn to the following team. */
function advanceRotation(state: GameState, team: number): GameState {
  const teams = state.teams.map((t, i) =>
    i === team ? { ...t, nextPlayer: t.players.length === 0 ? 0 : (t.nextPlayer + 1) % t.players.length } : t,
  )
  return { ...state, teams, currentTeam: (team + 1) % teams.length }
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'beginRound': {
      if (state.phase !== 'roundIntro') return state
      const pending = state.carry ?? pendingFor(state, state.currentTeam)
      return { ...state, phase: 'turnReady', pending, carry: null }
    }

    case 'startTurn': {
      if (state.phase !== 'turnReady' || state.pending === null) return state
      // Reshuffle so a card that was skipped or left over is not always first.
      const [pile, seed] = shuffle(state.pile, state.seed)
      const turn: ActiveTurn = {
        ...state.pending,
        elapsedMs: 0,
        runningSince: action.now,
        guessed: [],
        rejected: [],
        skips: 0,
        endedBy: null,
        remainingMs: state.pending.durationMs,
      }
      return { ...state, phase: 'playing', pile, seed, pending: null, turn }
    }

    case 'guess': {
      const turn = state.turn
      if (state.phase !== 'playing' || turn === null || isPaused(turn)) return state
      if (remainingMs(turn, action.now) < -GUESS_GRACE_MS) return endTurn(state, turn, 'time', action.now)
      const [cardId, ...rest] = state.pile
      if (cardId === undefined) return state
      const updated: ActiveTurn = { ...turn, guessed: [...turn.guessed, cardId] }
      const next = { ...state, pile: rest, turn: updated }
      if (rest.length === 0) return endTurn(next, updated, 'deckEmpty', action.now)
      if (remainingMs(updated, action.now) <= 0) return endTurn(next, updated, 'time', action.now)
      return next
    }

    case 'skip': {
      const turn = state.turn
      if (turn === null || !canSkip(state) || isPaused(turn)) return state
      if (remainingMs(turn, action.now) <= 0) return endTurn(state, turn, 'time', action.now)
      const [first, ...rest] = state.pile
      if (first === undefined) return state
      return { ...state, pile: [...rest, first], turn: { ...turn, skips: turn.skips + 1 } }
    }

    case 'pause': {
      const turn = state.turn
      if (state.phase !== 'playing' || turn === null || turn.runningSince === null) return state
      if (remainingMs(turn, action.now) <= 0) return endTurn(state, turn, 'time', action.now)
      return {
        ...state,
        turn: { ...turn, elapsedMs: turn.elapsedMs + (action.now - turn.runningSince), runningSince: null },
      }
    }

    case 'resume': {
      const turn = state.turn
      if (state.phase !== 'playing' || turn === null || !isPaused(turn)) return state
      return { ...state, turn: { ...turn, runningSince: action.now } }
    }

    case 'timeUp': {
      const turn = state.turn
      if (state.phase !== 'playing' || turn === null || isPaused(turn)) return state
      if (remainingMs(turn, action.now) > 0) return state
      return endTurn(state, turn, 'time', action.now)
    }

    case 'toggleReview': {
      const turn = state.turn
      if (state.phase !== 'turnReview' || turn === null || !turn.guessed.includes(action.cardId)) return state
      const rejected = turn.rejected.includes(action.cardId)
        ? turn.rejected.filter((id) => id !== action.cardId)
        : [...turn.rejected, action.cardId]
      return { ...state, turn: { ...turn, rejected } }
    }

    case 'confirmTurn': {
      const turn = state.turn
      if (state.phase !== 'turnReview' || turn === null) return state
      const accepted = turn.guessed.filter((id) => !turn.rejected.includes(id))
      const scores = state.scores.map((round, r) =>
        r === state.round ? round.map((points, team) => (team === turn.team ? points + accepted.length : points)) : round,
      )
      const [pile, seed] = insertRandomly(state.pile, turn.rejected, state.seed)
      const continuing = turn.endedBy === 'deckEmpty' && turn.remainingMs >= MIN_CARRY_MS
      const continuation: PendingTurn = {
        team: turn.team,
        player: turn.player,
        durationMs: turn.remainingMs,
        carried: true,
      }
      let next: GameState = { ...state, scores, pile, seed, turn: null }
      if (!continuing) next = advanceRotation(next, turn.team)

      if (pile.length === 0) {
        const last = state.round === ROUND_COUNT - 1
        return {
          ...next,
          phase: last ? 'gameEnd' : 'roundEnd',
          carry: !last && continuing ? continuation : null,
        }
      }
      return {
        ...next,
        phase: 'turnReady',
        pending: continuing ? continuation : pendingFor(next, next.currentTeam),
      }
    }

    case 'nextRound': {
      if (state.phase !== 'roundEnd' || state.round >= ROUND_COUNT - 1) return state
      const [pile, seed] = shuffle(
        state.cards.map((c) => c.id),
        state.seed,
      )
      return { ...state, round: (state.round + 1) as GameState['round'], phase: 'roundIntro', pile, seed }
    }
  }
}

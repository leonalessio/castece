import { describe, expect, it } from 'vitest'
import { createGame, gameReducer, MIN_CARRY_MS, remainingMs, totalScores, winners } from './engine'
import type { Card, GameAction, GameSettings, GameState } from './types'

const cards: Card[] = ['Kekec', 'Triglav', 'Potica', 'Planica', 'Kurent'].map((text, i) => ({
  id: `c${i}`,
  text,
  category: 'liki',
  difficulty: 1,
}))

const settings: GameSettings = { turnSeconds: 30, skipAllowed: [false, true, true] }

function newGame(): GameState {
  return createGame(
    [
      { name: 'Modri', color: '#3b82f6', players: ['Ana', 'Bor'] },
      { name: 'Rdeči', color: '#ef4444', players: ['Cene', 'Dora', 'Eva'] },
    ],
    cards,
    settings,
    42,
  )
}

function run(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state)
}

describe('createGame', () => {
  it('starts in the intro of round 1 with every card in the pile', () => {
    const game = newGame()
    expect(game.phase).toBe('roundIntro')
    expect(game.round).toBe(0)
    expect([...game.pile].sort()).toEqual(cards.map((c) => c.id).sort())
    expect(game.scores).toEqual([
      [0, 0],
      [0, 0],
      [0, 0],
    ])
  })

  it('refuses a game with fewer than two teams', () => {
    expect(() => createGame([{ name: 'Sami', color: '#000', players: ['A', 'B'] }], cards, settings, 1)).toThrow()
  })
})

describe('a turn', () => {
  it('gives the first turn to team 1, player 1, with the full time', () => {
    const game = run(newGame(), { type: 'beginRound' })
    expect(game.phase).toBe('turnReady')
    expect(game.pending).toEqual({ team: 0, player: 0, durationMs: 30_000, carried: false })
  })

  it('counts guessed cards and removes them from the pile', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 })
    const first = game.pile[0]
    game = run(game, { type: 'guess', now: 1000 }, { type: 'guess', now: 2000 })
    expect(game.turn?.guessed).toHaveLength(2)
    expect(game.turn?.guessed[0]).toBe(first)
    expect(game.pile).toHaveLength(3)
  })

  it('ignores skipping in round 1 by default', () => {
    const game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 })
    expect(run(game, { type: 'skip', now: 1000 })).toBe(game)
  })

  it('ends the turn when time runs out and keeps the current card in the pile', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 }, { type: 'guess', now: 5000 })
    expect(run(game, { type: 'timeUp', now: 29_999 })).toBe(game)
    game = run(game, { type: 'timeUp', now: 30_000 })
    expect(game.phase).toBe('turnReview')
    expect(game.turn?.endedBy).toBe('time')
    expect(game.pile).toHaveLength(4)
  })

  it('does not count a guess made well after time ran out', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 })
    game = run(game, { type: 'guess', now: 31_000 })
    expect(game.phase).toBe('turnReview')
    expect(game.turn?.guessed).toHaveLength(0)
  })

  it('stops the clock while paused', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 }, { type: 'pause', now: 10_000 })
    expect(remainingMs(game.turn!, 50_000)).toBe(20_000)
    expect(run(game, { type: 'guess', now: 50_000 })).toBe(game)
    game = run(game, { type: 'resume', now: 50_000 })
    expect(remainingMs(game.turn!, 55_000)).toBe(15_000)
  })
})

describe('turn review and rotation', () => {
  it('scores accepted cards, returns rejected ones and passes to the next team', () => {
    let game = run(
      newGame(),
      { type: 'beginRound' },
      { type: 'startTurn', now: 0 },
      { type: 'guess', now: 1000 },
      { type: 'guess', now: 2000 },
      { type: 'timeUp', now: 30_000 },
    )
    const rejected = game.turn!.guessed[1]!
    game = run(game, { type: 'toggleReview', cardId: rejected }, { type: 'confirmTurn' })
    expect(game.scores[0]).toEqual([1, 0])
    expect(game.pile).toContain(rejected)
    expect(game.pile).toHaveLength(4)
    expect(game.phase).toBe('turnReady')
    expect(game.pending).toMatchObject({ team: 1, player: 0, carried: false })
    expect(game.teams[0]!.nextPlayer).toBe(1)
  })

  it('rotates explainers within each team', () => {
    let game = run(newGame(), { type: 'beginRound' })
    const explainers: string[] = []
    for (let i = 0; i < 5; i++) {
      const p = game.pending!
      explainers.push(game.teams[p.team]!.players[p.player]!)
      game = run(game, { type: 'startTurn', now: 0 }, { type: 'timeUp', now: 30_000 }, { type: 'confirmTurn' })
    }
    expect(explainers).toEqual(['Ana', 'Cene', 'Bor', 'Dora', 'Ana'])
  })
})

describe('end of a round', () => {
  function guessAll(game: GameState, now: number): GameState {
    let g = game
    while (g.phase === 'playing') g = gameReducer(g, { type: 'guess', now })
    return g
  }

  it('ends the round when every card is guessed and carries the leftover time', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 })
    game = guessAll(game, 10_000)
    expect(game.turn?.endedBy).toBe('deckEmpty')
    expect(game.turn?.remainingMs).toBe(20_000)
    game = run(game, { type: 'confirmTurn' })
    expect(game.phase).toBe('roundEnd')
    expect(game.scores[0]).toEqual([5, 0])
    expect(game.carry).toEqual({ team: 0, player: 0, durationMs: 20_000, carried: true })

    game = run(game, { type: 'nextRound' }, { type: 'beginRound' })
    expect(game.round).toBe(1)
    expect(game.pile).toHaveLength(5)
    expect(game.pending).toEqual({ team: 0, player: 0, durationMs: 20_000, carried: true })
  })

  it('lets the same explainer continue when a card is taken back after the pile ran out', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 })
    game = guessAll(game, 10_000)
    game = run(game, { type: 'toggleReview', cardId: game.turn!.guessed[0]! }, { type: 'confirmTurn' })
    expect(game.phase).toBe('turnReady')
    expect(game.pending).toEqual({ team: 0, player: 0, durationMs: 20_000, carried: true })
  })

  it('does not carry less than the minimum leftover time', () => {
    let game = run(newGame(), { type: 'beginRound' }, { type: 'startTurn', now: 0 })
    game = guessAll(game, 30_000 - MIN_CARRY_MS + 1)
    game = run(game, { type: 'confirmTurn' })
    expect(game.carry).toBeNull()
    expect(game.currentTeam).toBe(1)
  })

  it('finishes the game after round 3 and finds the winner', () => {
    let game = newGame()
    for (let round = 0; round < 3; round++) {
      game = run(game, { type: 'beginRound' }, { type: 'startTurn', now: 0 })
      game = guessAll(game, 29_500)
      game = run(game, { type: 'confirmTurn' })
      if (round < 2) game = run(game, { type: 'nextRound' })
    }
    expect(game.phase).toBe('gameEnd')
    // Team 1 took round 1, team 2 rounds 2, team 1 round 3.
    expect(totalScores(game)).toEqual([10, 5])
    expect(winners(game)).toEqual([0])
  })
})

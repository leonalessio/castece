import { useEffect, useRef, useState } from 'react'
import { categoryInfo } from '../data/categories'
import {
  canSkip,
  currentCard,
  findCard,
  isPaused,
  MIN_CARRY_MS,
  playerName,
  remainingMs,
  totalScores,
  winners,
} from '../game/engine'
import { ROUNDS } from '../game/rounds'
import type { GameAction, GameState } from '../game/types'
import { useNow } from '../hooks/useNow'
import { useWakeLock } from '../hooks/useWakeLock'
import { sounds, unlockAudio, vibrate } from '../lib/feedback'
import type { Prefs } from '../lib/storage'
import { CARDS_NOM, plural, POINTS, teamStyle } from '../lib/ui'
import { RulesContent } from './RulesScreen'

type Dispatch = (action: GameAction) => void

interface Props {
  game: GameState
  dispatch: Dispatch
  prefs: Prefs
  onPrefsChange: (prefs: Prefs) => void
  onHome: () => void
  onQuit: () => void
  onPlayAgain: () => void
  onChangeSetup: () => void
}

export function GameScreen({ game, dispatch, prefs, onPrefsChange, onHome, onQuit, onPlayAgain, onChangeSetup }: Props) {
  const [menu, setMenu] = useState<'closed' | 'menu' | 'rules'>('closed')
  useWakeLock(true)

  // Leaving the app mid-turn (a call, switching apps) pauses the clock.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') dispatch({ type: 'pause', now: Date.now() })
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [dispatch])

  const openMenu = () => {
    dispatch({ type: 'pause', now: Date.now() })
    setMenu('menu')
  }
  const closeMenu = () => {
    setMenu('closed')
    dispatch({ type: 'resume', now: Date.now() })
  }

  let view
  switch (game.phase) {
    case 'roundIntro':
      view = <RoundIntro game={game} dispatch={dispatch} onMenu={openMenu} />
      break
    case 'turnReady':
      view = <TurnReady game={game} dispatch={dispatch} onMenu={openMenu} />
      break
    case 'playing':
      view = <Playing game={game} dispatch={dispatch} prefs={prefs} onMenu={openMenu} />
      break
    case 'turnReview':
      view = <TurnReview game={game} dispatch={dispatch} onMenu={openMenu} />
      break
    case 'roundEnd':
      view = <RoundEnd game={game} dispatch={dispatch} onMenu={openMenu} />
      break
    case 'gameEnd':
      view = <GameEnd game={game} onPlayAgain={onPlayAgain} onChangeSetup={onChangeSetup} onHome={onQuit} />
      break
  }

  return (
    <>
      {view}
      {menu !== 'closed' && (
        <GameMenu
          showRules={menu === 'rules'}
          prefs={prefs}
          onPrefsChange={onPrefsChange}
          onClose={closeMenu}
          onRules={() => setMenu(menu === 'rules' ? 'menu' : 'rules')}
          onHome={() => {
            setMenu('closed')
            onHome()
          }}
          onQuit={onQuit}
        />
      )}
    </>
  )
}

/* ---------- Shared pieces ---------- */

function TopBar({ game, onMenu }: { game: GameState; onMenu: () => void }) {
  const round = ROUNDS[game.round]
  return (
    <header className="topbar">
      <span className="pill">
        {round.emoji} {game.round + 1}. krog · {round.title}
      </span>
      <span className="topbar-spacer" />
      <button className="btn btn-ghost btn-icon" onClick={onMenu} aria-label="Meni">
        ☰
      </button>
    </header>
  )
}

function Scoreboard({ game, upToRound, compact = false }: { game: GameState; upToRound: number; compact?: boolean }) {
  const totals = totalScores(game)
  const best = Math.max(...totals)
  const rounds = [0, 1, 2].filter((r) => r <= upToRound)
  return (
    <table className={`scoreboard ${compact ? 'scoreboard-compact' : ''}`}>
      {!compact && (
        <thead>
          <tr>
            <th scope="col">Ekipa</th>
            {rounds.map((r) => (
              <th scope="col" key={r} className="num">
                {r + 1}.
              </th>
            ))}
            <th scope="col" className="num">
              Skupaj
            </th>
          </tr>
        </thead>
      )}
      <tbody>
        {game.teams.map((team, i) => (
          <tr key={team.id} style={teamStyle(team.color)} className={totals[i] === best && best > 0 ? 'leader' : ''}>
            <th scope="row">
              <span className="dot" aria-hidden="true" /> {team.name}
            </th>
            {!compact &&
              rounds.map((r) => (
                <td key={r} className="num">
                  {game.scores[r]?.[i] ?? 0}
                </td>
              ))}
            <td className="num total">{totals[i]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function PauseIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <rect x="4" y="3" width="4.5" height="14" rx="1.5" fill="currentColor" />
      <rect x="11.5" y="3" width="4.5" height="14" rx="1.5" fill="currentColor" />
    </svg>
  )
}

/* ---------- Phases ---------- */

function RoundIntro({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch; onMenu: () => void }) {
  const round = ROUNDS[game.round]
  const skip = game.settings.skipAllowed[game.round]
  return (
    <main className="screen center round-intro">
      <TopBar game={game} onMenu={onMenu} />
      <p className="eyebrow">{game.round + 1}. krog od 3</p>
      <div className="big-emoji" aria-hidden="true">
        {round.emoji}
      </div>
      <h1 className="round-title">{round.title}</h1>
      <p className="round-rule">{round.rule}</p>
      <p className="muted small">
        {game.pile.length} {plural(game.pile.length, CARDS_NOM)} v kupu ·{' '}
        {skip ? 'preskakovanje dovoljeno' : 'brez preskakovanja'}
      </p>
      <button className="btn btn-primary btn-lg" onClick={() => dispatch({ type: 'beginRound' })}>
        Gremo!
      </button>
    </main>
  )
}

function TurnReady({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch; onMenu: () => void }) {
  const pending = game.pending
  if (pending === null) return null
  const team = game.teams[pending.team]!
  const seconds = Math.round(pending.durationMs / 1000)
  return (
    <main className="screen center turn-ready" style={teamStyle(team.color)}>
      <TopBar game={game} onMenu={onMenu} />
      <div className="handoff">
        <p className="eyebrow">Na vrsti</p>
        <h1 className="handoff-team">{team.name}</h1>
        <p className="handoff-player">
          Razlaga <strong>{playerName(game, pending.team, pending.player)}</strong>, ostali iz ekipe ugibajo.
        </p>
      </div>
      <p className="round-reminder">
        {ROUNDS[game.round].emoji} {ROUNDS[game.round].short}
      </p>
      {pending.carried && <p className="note">Nadaljujete s preostalim časom.</p>}
      <button
        className="btn btn-primary btn-xl"
        onClick={() => {
          unlockAudio()
          dispatch({ type: 'startTurn', now: Date.now() })
        }}
      >
        Začni · {seconds} s
      </button>
      <Scoreboard game={game} upToRound={game.round} compact />
    </main>
  )
}

function Playing({ game, dispatch, prefs, onMenu }: { game: GameState; dispatch: Dispatch; prefs: Prefs; onMenu: () => void }) {
  const turn = game.turn!
  const paused = isPaused(turn)
  const now = useNow(!paused)
  const left = remainingMs(turn, now)
  const seconds = Math.max(0, Math.ceil(left / 1000))
  const expired = !paused && left <= 0
  const card = currentCard(game)
  const team = game.teams[turn.team]!
  const fullMs = game.settings.turnSeconds * 1000
  const progress = Math.min(1, Math.max(0, left / fullMs))
  const skipAllowed = game.settings.skipAllowed[game.round]
  const round = ROUNDS[game.round]

  // Countdown beeps for the last five seconds.
  const lastBeep = useRef<number | null>(null)
  useEffect(() => {
    if (paused || seconds > 5 || seconds < 1 || lastBeep.current === seconds) return
    lastBeep.current = seconds
    if (prefs.sound) sounds.tick()
  }, [seconds, paused, prefs.sound])

  useEffect(() => {
    if (!expired) return
    if (prefs.sound) sounds.timeUp()
    if (prefs.vibration) vibrate([300, 120, 300])
    dispatch({ type: 'timeUp', now: Date.now() })
  }, [expired, dispatch, prefs.sound, prefs.vibration])

  // Ignore taps right after a new card appears, so a double tap cannot skip past a card unseen.
  const cardKey = `${card?.id ?? ''}:${turn.guessed.length}:${turn.skips}`
  const shownAt = useRef(0)
  useEffect(() => {
    shownAt.current = performance.now()
  }, [cardKey])
  const settled = () => performance.now() - shownAt.current > 300

  const guess = () => {
    if (!settled()) return
    const last = game.pile.length === 1
    if (prefs.sound) (last ? sounds.roundDone : sounds.guess)()
    if (prefs.vibration) vibrate(last ? [60, 60, 60] : 25)
    dispatch({ type: 'guess', now: Date.now() })
  }
  const skip = () => {
    if (!settled()) return
    if (prefs.sound) sounds.skip()
    dispatch({ type: 'skip', now: Date.now() })
  }

  const info = card ? categoryInfo(card.category) : null

  return (
    <main className="screen play" style={teamStyle(team.color)}>
      <header className="play-head">
        <span className="team-tag">
          <span className="dot" aria-hidden="true" /> {team.name} · {playerName(game, turn.team, turn.player)}
        </span>
        <button className="btn btn-secondary btn-icon" onClick={onMenu} aria-label="Pavza in meni">
          <PauseIcon size={20} />
        </button>
      </header>

      <div className={`timer ${seconds <= 5 && !paused ? 'is-urgent' : ''}`} role="timer" aria-live="off">
        <div className="timer-row">
          <span className="timer-round">
            {round.emoji} {round.title}
          </span>
          <span className="timer-num">{seconds}</span>
          <span className="timer-left">
            še {game.pile.length} {plural(game.pile.length, CARDS_NOM)}
          </span>
        </div>
        <div className="timer-bar">
          <div className="timer-fill" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>

      {paused ? (
        <div className="play-card play-card-paused">
          <PauseIcon size={56} />
          <p>Pavza. Kartica je skrita.</p>
          <button className="btn btn-primary" onClick={() => dispatch({ type: 'resume', now: Date.now() })}>
            Nadaljuj
          </button>
        </div>
      ) : (
        card &&
        info && (
          <div className="play-card" key={cardKey}>
            <div className="play-card-cat">
              <span aria-hidden="true">{info.emoji}</span> {info.label}
            </div>
            <div className="play-card-text">{card.text}</div>
          </div>
        )
      )}

      <p className="play-hint">{round.short}</p>

      <div className={`play-actions ${skipAllowed ? '' : 'play-actions-single'}`}>
        {skipAllowed && (
          <button className="btn btn-secondary btn-xl" onClick={skip} disabled={paused || !canSkip(game)}>
            Preskoči
          </button>
        )}
        <button className="btn btn-good btn-xl" onClick={guess} disabled={paused}>
          Uganjeno ✓
        </button>
      </div>
    </main>
  )
}

function TurnReview({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch; onMenu: () => void }) {
  const turn = game.turn!
  const team = game.teams[turn.team]!
  const accepted = turn.guessed.length - turn.rejected.length
  const pileAfter = game.pile.length + turn.rejected.length
  const continues = turn.endedBy === 'deckEmpty' && turn.remainingMs >= MIN_CARRY_MS
  const nextLabel =
    pileAfter === 0
      ? game.round === 2
        ? 'Konec igre'
        : 'Konec kroga'
      : continues
        ? 'Nadaljuj s preostalim časom'
        : 'Podaj telefon naprej'

  return (
    <main className="screen turn-review" style={teamStyle(team.color)}>
      <TopBar game={game} onMenu={onMenu} />
      <div className="review-head">
        <div className="big-emoji" aria-hidden="true">
          {turn.endedBy === 'time' ? '⌛' : '🎉'}
        </div>
        <h1>{turn.endedBy === 'time' ? 'Čas je potekel!' : 'Kup je prazen!'}</h1>
        <p className="review-score">
          <span className="dot" aria-hidden="true" /> {team.name}: +{accepted} {plural(accepted, POINTS)}
        </p>
      </div>

      {turn.guessed.length === 0 ? (
        <p className="muted center-text">Tokrat ni bilo uganjene nobene kartice.</p>
      ) : (
        <>
          <p className="muted small">
            Tapni kartico, pri kateri pravilo ni bilo upoštevano. Ne bo štela in se vrne v kup.
          </p>
          <ul className="review-list">
            {turn.guessed.map((id) => {
              const rejected = turn.rejected.includes(id)
              return (
                <li key={id}>
                  <button
                    className={`review-item ${rejected ? 'is-rejected' : ''}`}
                    aria-pressed={!rejected}
                    onClick={() => dispatch({ type: 'toggleReview', cardId: id })}
                  >
                    <span className="review-mark" aria-hidden="true">
                      {rejected ? '✕' : '✓'}
                    </span>
                    <span className="review-text">{findCard(game, id)?.text}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <div className="sticky-actions">
        <button className="btn btn-primary btn-lg" onClick={() => dispatch({ type: 'confirmTurn' })}>
          {nextLabel}
        </button>
      </div>
    </main>
  )
}

function RoundEnd({ game, dispatch, onMenu }: { game: GameState; dispatch: Dispatch; onMenu: () => void }) {
  const next = ROUNDS[(game.round + 1) as 1 | 2]
  const carryTeam = game.carry ? game.teams[game.carry.team] : null
  return (
    <main className="screen center">
      <TopBar game={game} onMenu={onMenu} />
      <div className="big-emoji" aria-hidden="true">
        🏁
      </div>
      <h1>Konec {game.round + 1}. kroga</h1>
      <Scoreboard game={game} upToRound={game.round} />
      {carryTeam && game.carry && (
        <p className="note">
          Ekipa {carryTeam.name} začne naslednji krog s preostalimi {Math.round(game.carry.durationMs / 1000)} s.
        </p>
      )}
      <p className="next-round">
        Naslednji krog: {next.emoji} <strong>{next.title}</strong>
      </p>
      <button className="btn btn-primary btn-lg" onClick={() => dispatch({ type: 'nextRound' })}>
        Naprej na {game.round + 2}. krog
      </button>
    </main>
  )
}

function GameEnd({
  game,
  onPlayAgain,
  onChangeSetup,
  onHome,
}: {
  game: GameState
  onPlayAgain: () => void
  onChangeSetup: () => void
  onHome: () => void
}) {
  const best = winners(game)
  const names = best.map((i) => game.teams[i]!.name)
  const single = best.length === 1 ? game.teams[best[0]!] : null
  return (
    <main className="screen center game-end" style={single ? teamStyle(single.color) : undefined}>
      <div className="big-emoji trophy" aria-hidden="true">
        🏆
      </div>
      {single ? (
        <>
          <p className="eyebrow">Zmagovalna ekipa</p>
          <h1 className="handoff-team">{single.name}</h1>
        </>
      ) : (
        <>
          <p className="eyebrow">Neodločeno</p>
          <h1 className="winner-tie">{names.join(' in ')}</h1>
        </>
      )}
      <Scoreboard game={game} upToRound={2} />
      <div className="stack">
        <button className="btn btn-primary btn-lg" onClick={onPlayAgain}>
          Igraj znova
        </button>
        <button className="btn btn-secondary" onClick={onChangeSetup}>
          Spremeni ekipe in nastavitve
        </button>
        <button className="btn btn-ghost" onClick={onHome}>
          Domov
        </button>
      </div>
    </main>
  )
}

/* ---------- Menu ---------- */

function GameMenu({
  showRules,
  prefs,
  onPrefsChange,
  onClose,
  onRules,
  onHome,
  onQuit,
}: {
  showRules: boolean
  prefs: Prefs
  onPrefsChange: (prefs: Prefs) => void
  onClose: () => void
  onRules: () => void
  onHome: () => void
  onQuit: () => void
}) {
  const [confirmQuit, setConfirmQuit] = useState(false)
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Meni">
      <div className="sheet">
        {showRules ? (
          <>
            <RulesContent />
            <button className="btn btn-primary btn-lg" onClick={onRules}>
              ← Nazaj
            </button>
          </>
        ) : (
          <>
            <h2>Pavza</h2>
            <div className="stack">
              <button className="btn btn-primary btn-lg" onClick={onClose}>
                Nadaljuj
              </button>
              <button className="btn btn-secondary" onClick={onRules}>
                Pravila
              </button>
              <div className="chips">
                <button className="chip" aria-pressed={prefs.sound} onClick={() => onPrefsChange({ ...prefs, sound: !prefs.sound })}>
                  🔔 Zvok
                </button>
                <button
                  className="chip"
                  aria-pressed={prefs.vibration}
                  onClick={() => onPrefsChange({ ...prefs, vibration: !prefs.vibration })}
                >
                  📳 Vibriranje
                </button>
              </div>
              <button className="btn btn-secondary" onClick={onHome}>
                Na začetni zaslon (igra ostane shranjena)
              </button>
              <button className={`btn ${confirmQuit ? 'btn-danger' : 'btn-ghost'}`} onClick={() => (confirmQuit ? onQuit() : setConfirmQuit(true))}>
                {confirmQuit ? 'Res končam igro' : 'Končaj igro'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

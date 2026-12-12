import { Field, Segmented } from '../components/Form'
import { ALL_CATEGORIES, DIFFICULTIES } from '../data/categories'
import { filterCards } from '../game/deck'
import { ROUNDS } from '../game/rounds'
import type { Card } from '../game/types'
import type { Prefs } from '../lib/storage'
import { CARDS_NOM, plural, teamStyle } from '../lib/ui'
import {
  CARD_COUNT_OPTIONS,
  MAX_PLAYERS,
  MAX_TEAMS,
  MIN_PLAYERS,
  MIN_TEAMS,
  newTeamDraft,
  OWN_CARDS_OPTIONS,
  TURN_SECONDS_OPTIONS,
  type SetupConfig,
  type TeamDraft,
} from '../setup'

interface Props {
  config: SetupConfig
  onChange: (config: SetupConfig) => void
  /** Cards games are dealt from (built-in deck with the players' edits). */
  pool: Card[]
  /** Number of cards the players created themselves. */
  customCount: number
  prefs: Prefs
  onPrefsChange: (prefs: Prefs) => void
  onBack: () => void
  onEditCards: () => void
  onNext: () => void
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}

export function SetupScreen({
  config,
  onChange,
  pool,
  customCount,
  prefs,
  onPrefsChange,
  onBack,
  onEditCards,
  onNext,
}: Props) {
  const set = (patch: Partial<SetupConfig>) => onChange({ ...config, ...patch })
  const setTeam = (index: number, team: TeamDraft) =>
    set({ teams: config.teams.map((t, i) => (i === index ? team : t)) })

  const available = filterCards(pool, {
    categories: config.categories,
    difficulties: config.difficulties,
  }).length
  const ownCount = config.teams.reduce((n, t) => n + t.players.length, 0) * config.ownCardsPerPlayer
  const noCards = available === 0 && config.ownCardsPerPlayer === 0
  const short = !noCards && available + ownCount < config.cardCount
  // The friends' category only appears once someone has made cards for it.
  const categories = ALL_CATEGORIES.filter((c) => c.id !== 'nasa' || pool.some((card) => card.category === 'nasa'))

  return (
    <main className="screen setup">
      <header className="topbar">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          ← Nazaj
        </button>
        <h1 className="topbar-title">Nova igra</h1>
        <span className="topbar-spacer" />
      </header>

      <section className="panel">
        <h2>Ekipe</h2>
        <div className="stack">
          {config.teams.map((team, i) => (
            <TeamEditor
              key={team.color}
              team={team}
              onChange={(t) => setTeam(i, t)}
              onRemove={config.teams.length > MIN_TEAMS ? () => set({ teams: config.teams.filter((_, j) => j !== i) }) : null}
            />
          ))}
          {config.teams.length < MAX_TEAMS && (
            <button className="btn btn-dashed" onClick={() => set({ teams: [...config.teams, newTeamDraft(config.teams)] })}>
              + Dodaj ekipo
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <h2>Kartice</h2>
        <Field label="Število kartic v igri">
          <Segmented
            options={CARD_COUNT_OPTIONS.map((n) => ({ value: n, label: String(n) }))}
            value={config.cardCount}
            onChange={(cardCount) => set({ cardCount })}
          />
        </Field>
        <Field label="Kategorije">
          <div className="chips">
            {categories.map((c) => (
              <button
                key={c.id}
                className="chip"
                aria-pressed={config.categories.includes(c.id)}
                onClick={() => set({ categories: toggle(config.categories, c.id) })}
              >
                <span aria-hidden="true">{c.emoji}</span> {c.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Težavnost">
          <div className="chips">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                className="chip"
                aria-pressed={config.difficulties.includes(d.id)}
                onClick={() => set({ difficulties: toggle(config.difficulties, d.id) })}
              >
                {d.label}
              </button>
            ))}
          </div>
        </Field>
        {customCount > 0 && (
          <Field label="Moje kartice">
            <div className="chips">
              <button
                className="chip"
                aria-pressed={config.preferCustom}
                onClick={() => set({ preferCustom: !config.preferCustom })}
              >
                ⭐ Moje kartice imajo prednost
              </button>
            </div>
            <p className="muted small">
              {config.preferCustom
                ? `Kartice, ki ste jih ustvarili (${customCount}), pridejo v igro pred ostalimi, če ustrezajo izbiri.`
                : 'Vaše kartice se mešajo med ostale in pridejo v igro le po naključju.'}
            </p>
          </Field>
        )}
        <p className={`note ${short || noCards ? 'note-warn' : ''}`}>
          {noCards
            ? 'Izberi vsaj eno kategorijo in težavnost.'
            : short
              ? `Izbiri ustreza le ${available} ${plural(available, CARDS_NOM)}, zato bo igra krajša.`
              : `Izbiri ustreza ${available} ${plural(available, CARDS_NOM)}.`}
        </p>
        <button className="btn btn-secondary" onClick={onEditCards}>
          🗂️ Uredi in dodaj kartice
        </button>
      </section>

      <section className="panel">
        <h2>Lastne kartice</h2>
        <p className="muted small">
          Vsak igralec na skrivaj vpiše nekaj svojih kartic, ki se pomešajo med ostale. Lahko tudi koga iz vaše družbe.
        </p>
        <Segmented
          options={OWN_CARDS_OPTIONS.map((n) => ({ value: n, label: n === 0 ? 'Brez' : `${n} na igralca` }))}
          value={config.ownCardsPerPlayer}
          onChange={(ownCardsPerPlayer) => set({ ownCardsPerPlayer })}
        />
      </section>

      <section className="panel">
        <h2>Čas in pravila</h2>
        <Field label="Čas ene poteze">
          <Segmented
            options={TURN_SECONDS_OPTIONS.map((n) => ({ value: n, label: `${n} s` }))}
            value={config.turnSeconds}
            onChange={(turnSeconds) => set({ turnSeconds })}
          />
        </Field>
        <Field label="Preskakovanje kartic">
          <div className="chips">
            {ROUNDS.map((round, i) => (
              <button
                key={round.title}
                className="chip"
                aria-pressed={config.skipAllowed[i]}
                onClick={() => {
                  const skipAllowed = [...config.skipAllowed] as SetupConfig['skipAllowed']
                  skipAllowed[i] = !skipAllowed[i]
                  set({ skipAllowed })
                }}
              >
                {i + 1}. {round.title}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Zvok in vibriranje">
          <div className="chips">
            <button className="chip" aria-pressed={prefs.sound} onClick={() => onPrefsChange({ ...prefs, sound: !prefs.sound })}>
              🔔 Zvočni signali
            </button>
            <button
              className="chip"
              aria-pressed={prefs.vibration}
              onClick={() => onPrefsChange({ ...prefs, vibration: !prefs.vibration })}
            >
              📳 Vibriranje
            </button>
          </div>
        </Field>
      </section>

      <div className="sticky-actions">
        <button className="btn btn-primary btn-lg" disabled={noCards} onClick={onNext}>
          {config.ownCardsPerPlayer > 0 ? 'Naprej: lastne kartice' : 'Začni igro'}
        </button>
      </div>
    </main>
  )
}

function TeamEditor({
  team,
  onChange,
  onRemove,
}: {
  team: TeamDraft
  onChange: (team: TeamDraft) => void
  onRemove: (() => void) | null
}) {
  const setPlayer = (index: number, name: string) =>
    onChange({ ...team, players: team.players.map((p, i) => (i === index ? name : p)) })

  return (
    <div className="team-editor" style={teamStyle(team.color)}>
      <div className="team-editor-head">
        <span className="dot dot-lg" aria-hidden="true" />
        <input
          className="input input-team"
          value={team.name}
          maxLength={24}
          placeholder="Ime ekipe"
          aria-label="Ime ekipe"
          onChange={(e) => onChange({ ...team, name: e.target.value })}
        />
        {onRemove && (
          <button className="btn btn-ghost btn-icon" onClick={onRemove} aria-label={`Odstrani ekipo ${team.name}`}>
            ✕
          </button>
        )}
      </div>
      <div className="players">
        {team.players.map((player, i) => (
          <div className="player-row" key={i}>
            <input
              className="input"
              value={player}
              maxLength={20}
              placeholder={`Igralec ${i + 1}`}
              aria-label={`Igralec ${i + 1}`}
              autoComplete="off"
              autoCapitalize="words"
              onChange={(e) => setPlayer(i, e.target.value)}
            />
            {team.players.length > MIN_PLAYERS && (
              <button
                className="btn btn-ghost btn-icon"
                aria-label={`Odstrani igralca ${i + 1}`}
                onClick={() => onChange({ ...team, players: team.players.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {team.players.length < MAX_PLAYERS && (
          <button className="btn btn-link" onClick={() => onChange({ ...team, players: [...team.players, ''] })}>
            + Dodaj igralca
          </button>
        )}
      </div>
    </div>
  )
}

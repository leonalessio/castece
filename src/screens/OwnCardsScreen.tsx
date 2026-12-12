import { useState } from 'react'
import { CARDS_ACC, plural, teamStyle } from '../lib/ui'
import { finalTeams, type SetupConfig } from '../setup'

interface Props {
  config: SetupConfig
  onBack: () => void
  onDone: (texts: string[]) => void
}

interface Writer {
  player: string
  team: string
  color: string
}

/** Each player, in turn and in private, types a few cards of their own. */
export function OwnCardsScreen({ config, onBack, onDone }: Props) {
  const writers: Writer[] = finalTeams(config).flatMap((team) =>
    team.players.map((player) => ({ player, team: team.name, color: team.color })),
  )
  const perPlayer = config.ownCardsPerPlayer
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [entries, setEntries] = useState<string[][]>(() => writers.map(() => Array<string>(perPlayer).fill('')))

  const done = index >= writers.length
  const total = entries.flat().filter((t) => t.trim() !== '').length

  if (done) {
    return (
      <main className="screen center">
        <div className="big-emoji" aria-hidden="true">
          🎉
        </div>
        <h1>Kartice so zbrane</h1>
        <p className="muted">
          Napisali ste {total} {plural(total, CARDS_ACC)}. Igra jih bo dopolnila s karticami iz slovenskega kupa do skupaj{' '}
          {Math.max(config.cardCount, total)}.
        </p>
        <div className="stack">
          <button className="btn btn-primary btn-lg" onClick={() => onDone(entries.flat())}>
            Začni igro
          </button>
          <button className="btn btn-ghost" onClick={() => setIndex(writers.length - 1)}>
            ← Nazaj na zadnjega igralca
          </button>
        </div>
      </main>
    )
  }

  const writer = writers[index]!
  const mine = entries[index]!

  if (!revealed) {
    return (
      <main className="screen center">
        <header className="topbar">
          <button className="btn btn-ghost btn-sm" onClick={index === 0 ? onBack : () => setIndex(index - 1)}>
            ← Nazaj
          </button>
          <span className="pill">
            {index + 1} / {writers.length}
          </span>
        </header>
        <div className="handoff" style={teamStyle(writer.color)}>
          <p className="muted">Podaj telefon igralcu</p>
          <h1 className="handoff-name">{writer.player}</h1>
          <p className="team-tag">
            <span className="dot" /> {writer.team}
          </p>
        </div>
        <p className="muted small">Ostali naj ne gledajo. Kartice ostanejo skrite do igre.</p>
        <button className="btn btn-primary btn-lg" onClick={() => setRevealed(true)}>
          Sem {writer.player}, pokaži
        </button>
      </main>
    )
  }

  const update = (slot: number, value: string) =>
    setEntries((all) => all.map((list, i) => (i === index ? list.map((t, j) => (j === slot ? value : t)) : list)))

  const next = () => {
    setRevealed(false)
    setIndex(index + 1)
  }

  return (
    <main className="screen">
      <header className="topbar">
        <span className="pill">
          {index + 1} / {writers.length}
        </span>
        <h1 className="topbar-title">{writer.player}</h1>
        <span className="topbar-spacer" />
      </header>
      <p className="muted">
        Vpiši {perPlayer} {plural(perPlayer, CARDS_ACC)}: znane osebe, like ali stvari, ki jih bodo vsi v družbi poznali. Lahko
        tudi koga iz vaše družbe!
      </p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          next()
        }}
      >
        {mine.map((value, slot) => (
          <input
            key={slot}
            className="input"
            value={value}
            maxLength={60}
            placeholder={`Kartica ${slot + 1}`}
            autoComplete="off"
            autoCapitalize="words"
            onChange={(e) => update(slot, e.target.value)}
          />
        ))}
        <button type="submit" className="btn btn-primary btn-lg">
          Shrani in skrij
        </button>
      </form>
    </main>
  )
}

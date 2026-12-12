import { CARDS_NOM, plural } from '../lib/ui'

interface Props {
  canContinue: boolean
  cardCount: number
  onContinue: () => void
  onNew: () => void
  onCards: () => void
  onRules: () => void
}

export function HomeScreen({ canContinue, cardCount, onContinue, onNew, onCards, onRules }: Props) {
  return (
    <main className="screen home">
      <div className="home-hero">
        <div className="hourglass" aria-hidden="true">
          ⏳
        </div>
        <h1 className="logo">Čas teče</h1>
        <p className="tagline">Družabna igra ugibanja za ekipe. Opiši, ena beseda, pantomima.</p>
      </div>

      <div className="stack">
        {canContinue && (
          <button className="btn btn-primary btn-lg" onClick={onContinue}>
            Nadaljuj igro
          </button>
        )}
        <button className={`btn btn-lg ${canContinue ? 'btn-secondary' : 'btn-primary'}`} onClick={onNew}>
          Nova igra
        </button>
        <div className="home-links">
          <button className="btn btn-ghost" onClick={onCards}>
            🗂️ Kartice
          </button>
          <button className="btn btn-ghost" onClick={onRules}>
            📜 Pravila
          </button>
        </div>
      </div>

      <p className="home-foot">
        En telefon, 2–4 ekipe, {cardCount} {plural(cardCount, CARDS_NOM)}. Deluje tudi brez povezave.
      </p>
    </main>
  )
}

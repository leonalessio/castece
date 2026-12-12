import { BUILT_IN_CARDS } from '../data/cards'

interface Props {
  canContinue: boolean
  onContinue: () => void
  onNew: () => void
  onRules: () => void
}

export function HomeScreen({ canContinue, onContinue, onNew, onRules }: Props) {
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
        <button className="btn btn-ghost" onClick={onRules}>
          Pravila igre
        </button>
      </div>

      <p className="home-foot">
        En telefon, 2–4 ekipe, {BUILT_IN_CARDS.length} slovenskih kartic. Deluje tudi brez povezave.
      </p>
    </main>
  )
}

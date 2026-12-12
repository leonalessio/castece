import { ROUNDS } from '../game/rounds'

export function RulesContent() {
  return (
    <div className="rules">
      <section>
        <h2>Kako se igra</h2>
        <ul>
          <li>Razdelite se v 2–4 ekipe z vsaj dvema igralcema. Igrate z enim telefonom, ki ga podajate naprej.</li>
          <li>
            Igra ima <strong>tri kroge</strong> in v vseh treh ugibate <strong>iste kartice</strong>. Krog se konča,
            ko so uganjene vse kartice.
          </li>
          <li>
            Na potezi je ena ekipa: en igralec razlaga, ostali iz njegove ekipe ugibajo. Ko uganejo, tapni{' '}
            <strong>Uganjeno</strong> in prikaže se naslednja kartica.
          </li>
          <li>Ko poteče čas, telefon dobi naslednja ekipa. Razlagalci se v ekipi menjajo po vrsti.</li>
        </ul>
      </section>

      <section>
        <h2>Trije krogi</h2>
        <ol className="rules-rounds">
          {ROUNDS.map((round, i) => (
            <li key={round.title}>
              <span className="rules-round-emoji" aria-hidden="true">
                {round.emoji}
              </span>
              <div>
                <strong>
                  {i + 1}. krog: {round.title}
                </strong>
                <p>{round.rule}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Točke</h2>
        <ul>
          <li>Vsaka uganjena kartica prinese 1 točko. Zmaga ekipa z največ točkami po treh krogih.</li>
          <li>
            Po vsaki potezi lahko kartico, pri kateri je bilo pravilo prekršeno, tapneš in je ne štejemo. Vrne se v
            kup.
          </li>
          <li>Ekipa, ki ugane zadnjo kartico kroga, s preostalim časom začne naslednji krog.</li>
          <li>Preskakovanje je privzeto dovoljeno le v 2. in 3. krogu. To lahko spremeniš v nastavitvah.</li>
        </ul>
      </section>

      <p className="rules-tip">
        💡 V prvem krogu si dobro zapomnite, kaj razlagajo drugi. V drugem in tretjem krogu vam bo prišlo prav!
      </p>
    </div>
  )
}

export function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen">
      <header className="topbar">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          ← Nazaj
        </button>
        <h1 className="topbar-title">Pravila</h1>
        <span className="topbar-spacer" />
      </header>
      <RulesContent />
      <button className="btn btn-primary btn-lg" onClick={onBack}>
        Razumem
      </button>
    </main>
  )
}

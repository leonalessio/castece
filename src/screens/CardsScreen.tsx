import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Field, Segmented } from '../components/Form'
import { BUILT_IN_CARDS } from '../data/cards'
import { ALL_CATEGORIES, categoryInfo, DIFFICULTIES } from '../data/categories'
import {
  addCard,
  changeCounts,
  deleteCard,
  editorCards,
  emptyEdits,
  exportEdits,
  hasChanges,
  importEdits,
  MAX_CARD_LENGTH,
  newCardId,
  resetCard,
  setHidden,
  updateCard,
  validateDraft,
  type CardDraft,
  type CardEdits,
  type EditorCard,
} from '../game/cardEdits'
import { normalizeText } from '../game/deck'
import type { CategoryId, Difficulty } from '../game/types'
import { CARDS_NOM, plural } from '../lib/ui'

interface Props {
  edits: CardEdits
  onChange: (edits: CardEdits) => void
  onBack: () => void
}

type Filter = 'all' | 'custom' | 'edited' | 'hidden' | CategoryId

/** Rows rendered at first; the rest appear with "Pokaži več". */
const PAGE = 100

export function CardsScreen({ edits, onChange, onBack }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [limit, setLimit] = useState(PAGE)
  const [editing, setEditing] = useState<{ card: EditorCard | null; text: string } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (toast === null) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const cards = useMemo(() => editorCards(BUILT_IN_CARDS, edits), [edits])
  const counts = changeCounts(edits)
  const q = normalizeText(query)
  const visible = cards.filter((c) => matches(c, filter) && (q === '' || normalizeText(c.text).includes(q)))
  const playable = cards.filter((c) => !c.hidden).length

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: `Vse ${cards.length}` },
    ...(counts.custom > 0 ? [{ id: 'custom' as const, label: `⭐ Moje ${counts.custom}` }] : []),
    ...(counts.edited > 0 ? [{ id: 'edited' as const, label: `✏️ Urejene ${counts.edited}` }] : []),
    ...(counts.hidden > 0 ? [{ id: 'hidden' as const, label: `🙈 Skrite ${counts.hidden}` }] : []),
    ...ALL_CATEGORIES.map((c) => ({ id: c.id, label: `${c.emoji} ${c.label}` })),
  ]

  const changeFilter = (next: Filter) => {
    setFilter(next)
    setLimit(PAGE)
  }

  const save = (draft: CardDraft) => {
    const card = editing?.card ?? null
    if (card === null) {
      onChange(addCard(edits, draft, newCardId()))
      setToast(`Dodana kartica »${draft.text.trim()}«.`)
    } else {
      onChange(updateCard(edits, BUILT_IN_CARDS, card.id, draft))
      setToast('Kartica shranjena.')
    }
    setEditing(null)
  }

  const exportFile = async () => {
    const file = new File([exportEdits(edits)], 'castece-kartice.json', { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Kartice za Čas teče' })
        return
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      // Sharing failed: fall back to a download.
    }
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast('Datoteka castece-kartice.json je shranjena.')
  }

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const result = importEdits(await file.text(), edits, BUILT_IN_CARDS)
    if (!result.ok) {
      setToast(result.error)
      return
    }
    onChange(result.edits)
    const parts = [
      result.added > 0 && `${result.added} ${plural(result.added, ['nova', 'novi', 'nove', 'novih'])}`,
      result.edited > 0 && `${result.edited} ${plural(result.edited, ['urejena', 'urejeni', 'urejene', 'urejenih'])}`,
      result.hidden > 0 && `${result.hidden} ${plural(result.hidden, ['skrita', 'skriti', 'skrite', 'skritih'])}`,
    ].filter(Boolean)
    setToast(parts.length > 0 ? `Uvoženo: ${parts.join(', ')}.` : 'V datoteki ni bilo nič novega.')
  }

  return (
    <main className="screen cards-screen">
      <header className="topbar">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          ← Nazaj
        </button>
        <h1 className="topbar-title">Kartice</h1>
        <span className="topbar-spacer" />
      </header>

      <p className="muted small">
        V igri je {playable} {plural(playable, CARDS_NOM)}. Tapni kartico, da jo urediš ali skriješ, ali dodaj svojo.
      </p>

      <button className="btn btn-primary btn-lg" onClick={() => setEditing({ card: null, text: '' })}>
        + Nova kartica
      </button>

      <div className="cards-filters">
        <input
          className="input"
          type="search"
          value={query}
          placeholder="🔍 Išči kartico …"
          aria-label="Išči kartico"
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(PAGE)
          }}
        />
        <div className="chip-scroll" role="group" aria-label="Filter">
          {filters.map((f) => (
            <button key={f.id} className="chip" aria-pressed={filter === f.id} onClick={() => changeFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <p className="muted">Ni kartic, ki bi ustrezale iskanju.</p>
          {query.trim() !== '' && (
            <button className="btn btn-secondary" onClick={() => setEditing({ card: null, text: query.trim() })}>
              + Dodaj »{query.trim()}«
            </button>
          )}
        </div>
      ) : (
        <ul className="card-list">
          {visible.slice(0, limit).map((card) => (
            <li key={card.id}>
              <CardRow card={card} onClick={() => setEditing({ card, text: card.text })} />
            </li>
          ))}
        </ul>
      )}
      {visible.length > limit && (
        <button className="btn btn-ghost" onClick={() => setLimit(limit + PAGE * 3)}>
          Pokaži več ({visible.length - limit})
        </button>
      )}

      <section className="panel">
        <h2>Deli in prenesi</h2>
        <p className="muted small">
          Spremembe so shranjene samo na tem telefonu. Izvozi jih v datoteko, da jih preneseš na drug telefon ali pošlješ
          prijateljem, ki jih nato uvozijo.
        </p>
        <div className="stack">
          <button className="btn btn-secondary" onClick={exportFile} disabled={!hasChanges(edits)}>
            📤 Izvozi moje spremembe
          </button>
          <button className="btn btn-secondary" onClick={() => fileInput.current?.click()}>
            📥 Uvozi kartice iz datoteke
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => void importFile(e)}
          />
          {hasChanges(edits) && (
            <button
              className={`btn ${confirmReset ? 'btn-danger' : 'btn-ghost'}`}
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true)
                  return
                }
                onChange(emptyEdits())
                setConfirmReset(false)
                setFilter('all')
                setToast('Vse spremembe so ponastavljene.')
              }}
            >
              {confirmReset ? 'Res izbrišem vse moje kartice in spremembe' : 'Ponastavi vse spremembe'}
            </button>
          )}
        </div>
      </section>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {editing && (
        <CardEditor
          key={editing.card?.id ?? 'new'}
          card={editing.card}
          initialText={editing.text}
          initialCategory={isCategory(filter) ? filter : 'nasa'}
          edits={edits}
          onSave={save}
          onClose={() => setEditing(null)}
          onHide={(hidden) => {
            onChange(setHidden(edits, editing.card!.id, hidden))
            setToast(hidden ? 'Kartica je skrita in ne bo prišla v igro.' : 'Kartica je spet v igri.')
            setEditing(null)
          }}
          onDelete={() => {
            onChange(deleteCard(edits, editing.card!.id))
            setToast('Kartica izbrisana.')
            setEditing(null)
          }}
          onReset={() => {
            onChange(resetCard(edits, editing.card!.id))
            setToast('Kartica je spet izvirna.')
            setEditing(null)
          }}
        />
      )}
    </main>
  )
}

function isCategory(filter: Filter): filter is CategoryId {
  return ALL_CATEGORIES.some((c) => c.id === filter)
}

function matches(card: EditorCard, filter: Filter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'custom':
      return card.custom
    case 'edited':
      return card.edited
    case 'hidden':
      return card.hidden
    default:
      return card.category === filter
  }
}

function DifficultyDots({ value }: { value: Difficulty }) {
  const label = DIFFICULTIES.find((d) => d.id === value)?.single ?? ''
  return (
    <span className="dots" title={label} aria-label={label}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= value ? 'on' : ''} />
      ))}
    </span>
  )
}

function CardRow({ card, onClick }: { card: EditorCard; onClick: () => void }) {
  const info = categoryInfo(card.category)
  return (
    <button className={`card-row ${card.hidden ? 'is-hidden' : ''}`} onClick={onClick}>
      <span className="card-row-emoji" aria-hidden="true" title={info.label}>
        {info.emoji}
      </span>
      <span className="card-row-text">{card.text}</span>
      <span className="card-row-meta">
        {card.custom && <span className="badge badge-custom">moja</span>}
        {card.edited && <span className="badge">urejena</span>}
        {card.hidden && <span className="badge badge-hidden">skrita</span>}
        <DifficultyDots value={card.difficulty} />
      </span>
    </button>
  )
}

function CardEditor({
  card,
  initialText,
  initialCategory,
  edits,
  onSave,
  onClose,
  onHide,
  onDelete,
  onReset,
}: {
  card: EditorCard | null
  initialText: string
  initialCategory: CategoryId
  edits: CardEdits
  onSave: (draft: CardDraft) => void
  onClose: () => void
  onHide: (hidden: boolean) => void
  onDelete: () => void
  onReset: () => void
}) {
  const [text, setText] = useState(initialText)
  const [category, setCategory] = useState<CategoryId>(card?.category === 'lastne' ? 'nasa' : (card?.category ?? initialCategory))
  const [difficulty, setDifficulty] = useState<Difficulty>(card?.difficulty ?? 2)
  const [touched, setTouched] = useState(initialText !== '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const draft: CardDraft = { text, category, difficulty }
  const error = validateDraft(draft, BUILT_IN_CARDS, edits, card?.id ?? null)
  const original = card?.original
  const originalInfo = original ? categoryInfo(original.category) : null

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={card ? 'Uredi kartico' : 'Nova kartica'} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="sheet"
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (error === null) onSave(draft)
        }}
      >
        <h2>{card ? 'Uredi kartico' : 'Nova kartica'}</h2>
        {card?.edited && original && originalInfo && (
          <p className="muted small">
            Izvirno: <strong>{original.text}</strong> · {originalInfo.emoji} {originalInfo.label} ·{' '}
            {DIFFICULTIES.find((d) => d.id === original.difficulty)?.single}
          </p>
        )}
        <div className="field">
          <input
            className="input input-card"
            value={text}
            maxLength={MAX_CARD_LENGTH}
            placeholder="Npr. Stric Tone ali Velika planina"
            aria-label="Besedilo kartice"
            autoComplete="off"
            autoCapitalize="sentences"
            autoFocus={card === null}
            onChange={(e) => {
              setText(e.target.value)
              setTouched(true)
            }}
          />
          <div className="char-count">
            {text.trim().length}/{MAX_CARD_LENGTH}
          </div>
        </div>
        <Field label="Kategorija">
          <div className="chips">
            {ALL_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className="chip"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Težavnost">
          <Segmented
            label="Težavnost"
            options={DIFFICULTIES.map((d) => ({ value: d.id, label: d.single }))}
            value={difficulty}
            onChange={setDifficulty}
          />
        </Field>
        {touched && error && <p className="note note-warn">{error}</p>}
        <button type="submit" className="btn btn-primary btn-lg" disabled={touched && error !== null}>
          {card ? 'Shrani' : 'Dodaj kartico'}
        </button>
        {card && (
          <div className="sheet-row">
            <button type="button" className="btn btn-secondary" onClick={() => onHide(!card.hidden)}>
              {card.hidden ? '👁️ Vrni v igro' : '🙈 Skrij iz igre'}
            </button>
            {card.custom ? (
              <button
                type="button"
                className={`btn ${confirmDelete ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
              >
                {confirmDelete ? 'Res izbriši' : '🗑️ Izbriši'}
              </button>
            ) : (
              card.edited && (
                <button type="button" className="btn btn-secondary" onClick={onReset}>
                  ↩️ Izvirnik
                </button>
              )
            )}
          </div>
        )}
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Prekliči
        </button>
      </form>
    </div>
  )
}

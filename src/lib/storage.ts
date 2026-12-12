import { emptyEdits, sanitizeEdits, type CardEdits } from '../game/cardEdits'
import type { GameState } from '../game/types'
import { defaultSetup, type SetupConfig } from '../setup'

const GAME_KEY = 'castece.game.v1'
const SETUP_KEY = 'castece.setup.v1'
const PREFS_KEY = 'castece.prefs.v1'
const CARDS_KEY = 'castece.cards.v1'

export interface Prefs {
  sound: boolean
  vibration: boolean
}

function read(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked (private mode): the game still works, it just is not saved.
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function loadGame(): GameState | null {
  const data = read(GAME_KEY)
  if (!isObject(data) || data.v !== 1 || !Array.isArray(data.teams) || !Array.isArray(data.cards)) return null
  return data as unknown as GameState
}

export function saveGame(game: GameState | null): void {
  write(GAME_KEY, game)
}

export function loadSetup(): SetupConfig {
  const data = read(SETUP_KEY)
  const defaults = defaultSetup()
  if (!isObject(data) || !Array.isArray(data.teams)) return defaults
  const saved = data as Partial<SetupConfig>
  // Setups saved before custom cards existed: switch on the new category and option.
  if (saved.preferCustom === undefined && Array.isArray(saved.categories)) {
    saved.categories = ['nasa', ...saved.categories.filter((c) => c !== 'nasa')]
  }
  return { ...defaults, ...saved }
}

export function saveSetup(config: SetupConfig): void {
  write(SETUP_KEY, config)
}

export function loadPrefs(): Prefs {
  const data = read(PREFS_KEY)
  const defaults: Prefs = { sound: true, vibration: true }
  return isObject(data) ? { ...defaults, ...(data as Partial<Prefs>) } : defaults
}

export function savePrefs(prefs: Prefs): void {
  write(PREFS_KEY, prefs)
}

export function loadCardEdits(): CardEdits {
  const data = read(CARDS_KEY)
  return data === null ? emptyEdits() : sanitizeEdits(data)
}

export function saveCardEdits(edits: CardEdits): void {
  write(CARDS_KEY, edits)
}

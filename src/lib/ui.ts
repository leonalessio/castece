import type { CSSProperties } from 'react'

/**
 * Slovenian noun forms by number: [1, 2, 3–4, 5+], e.g.
 * plural(n, ['kartica', 'kartici', 'kartice', 'kartic']).
 */
export function plural(n: number, forms: [string, string, string, string]): string {
  const mod = Math.abs(n) % 100
  if (mod === 1) return forms[0]
  if (mod === 2) return forms[1]
  if (mod === 3 || mod === 4) return forms[2]
  return forms[3]
}

export const CARDS_NOM: [string, string, string, string] = ['kartica', 'kartici', 'kartice', 'kartic']
export const CARDS_ACC: [string, string, string, string] = ['kartico', 'kartici', 'kartice', 'kartic']
export const POINTS: [string, string, string, string] = ['točka', 'točki', 'točke', 'točk']

/** Sets the --team CSS variable used by team-coloured elements. */
export function teamStyle(color: string): CSSProperties {
  return { '--team': color } as CSSProperties
}

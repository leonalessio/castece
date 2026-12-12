export interface RoundInfo {
  title: string
  emoji: string
  /** One line shown during a turn. */
  short: string
  /** Fuller explanation shown before the round starts. */
  rule: string
}

export const ROUNDS: [RoundInfo, RoundInfo, RoundInfo] = [
  {
    title: 'Opiši',
    emoji: '🗣️',
    short: 'Opisuj s poljubnimi besedami, a brez imena.',
    rule: 'Razlagaš s poljubnim številom besed. Ne smeš izgovoriti nobenega dela imena na kartici, ga prevesti ali črkovati.',
  },
  {
    title: 'Ena beseda',
    emoji: '☝️',
    short: 'Samo ena beseda!',
    rule: 'Poveš lahko samo eno besedo. Ekipa lahko ugiba, kolikor želi. Spomnite se, kaj ste slišali v prvem krogu!',
  },
  {
    title: 'Pantomima',
    emoji: '🤫',
    short: 'Brez besed, samo kretnje.',
    rule: 'Nobenih besed: razlagaš samo s kretnjami, mimiko in gibi. Kartice so iste kot v prejšnjih dveh krogih.',
  },
]

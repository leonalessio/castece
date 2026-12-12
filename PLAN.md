# Čas teče: project plan

**Čas teče** ("time is running") is a Slovenian party guessing game for teams, played on one
shared phone. It belongs to the same family as Celebrity, Fishbowl and Time's Up. It is an
original game: its name, look and cards are its own.

## Decisions so far

| Topic | Decision |
|---|---|
| Platform | Web app first (mobile-first, installable as a PWA, works offline) |
| Play mode | One shared phone or tablet, passed between players; no server, no accounts |
| Cards | Built-in Slovenian deck plus cards the players add themselves |
| Interface language | Slovenian only |
| Repository | `leonalessio/castece`. Created private (this session can only create private repos); make it public to host on GitHub Pages for free |

## Game rules (defaults, all adjustable in settings)

1. **Setup.** 2–4 teams, each with at least 2 players. Choose the number of cards (default 40),
   the categories and difficulty, the turn length (default 30 s) and whether skipping is allowed.
2. **Own cards (optional).** Each player secretly types a few names. These are mixed into the
   deck drawn from the built-in cards.
3. **The same cards are used in all three rounds:**
   - **Round 1, Opiši:** describe the card with any words except the name itself.
   - **Round 2, Ena beseda:** say exactly one word.
   - **Round 3, Pantomima:** gestures only, no words.
4. **Turns.** Teams take turns, and within a team the player who explains rotates. During a turn
   the player sees one card at a time and taps **Uganjeno** (guessed) or **Preskoči** (skip;
   off in round 1 by default). When time runs out, the current card goes back into the pile.
5. **Turn review.** After each turn, cards that were wrongly marked as guessed (a rule was
   broken) can be unmarked before passing the phone on.
6. **End of a round.** A round ends when every card has been guessed. The team that guessed
   the last card keeps its remaining time and starts the next round with it.
7. **Scoring.** 1 point per guessed card per round. The highest total after round 3 wins.

## Screens

1. **Domov:** new game, continue the saved game, rules.
2. **Nastavitve igre:** teams and players, card count, categories, difficulty, turn length, skipping.
3. **Lastne kartice:** each player enters cards privately, passing the phone along.
4. **Uvod v krog:** round title and a short reminder of its rule.
5. **Pripravljen?:** whose turn it is (team plus explaining player), big **Začni** button.
6. **Igra:** big card, countdown bar, Uganjeno and Preskoči buttons, warning beeps for the last 5 s.
7. **Pregled poteze:** guessed cards with an undo option, then "Podaj telefon naprej".
8. **Konec kroga:** scores per team.
9. **Konec igre:** winner, totals per round, play again.

## Technical approach

- **Vite + React + TypeScript.** Small, fast, static output; nothing to run on a server.
- **Game engine as pure functions** (`src/game/`): a reducer that takes state and an action and
  returns the new state. The UI only shows that state and sends actions. This keeps the rules
  easy to test and reusable for online play later.
- **Saving:** the whole game state is saved to `localStorage` after every action, so a reload or
  a locked phone never loses a game.
- **Timer:** based on timestamps (not counting intervals), so it stays accurate when the browser
  throttles timers.
- **Phone features:** the Screen Wake Lock API keeps the screen on during a turn, the Vibration
  API buzzes at the end, and the Web Audio API makes beeps (no sound files).
- **PWA:** a manifest and a service worker (`vite-plugin-pwa`) make it installable and usable offline.
- **Deck:** a typed data file with 500+ cards, each with text, category and difficulty (1–3).
  Categories: Zgodovina in kultura, Šport, Glasba, Film in TV, Kraji in znamenitosti,
  Hrana in pijača, Liki in pravljice, Svet (world-famous people and things).
- **Quality:** Vitest unit tests for the engine and deck, ESLint, `tsc` type checking,
  and a GitHub Actions workflow that runs all of them on every push.
- **Hosting:** a GitHub Actions workflow publishes to GitHub Pages (once the repo is public).

## Milestones

| # | Milestone | Contents | Status |
|---|---|---|---|
| M0 | Scaffold | Vite + React + TS, lint, tests, CI, this plan | ✅ Done |
| M1 | Game engine | Reducer, rules, scoring, carry-over time, unit tests | ✅ Done |
| M2 | Playable game | All screens, full 3-round game on one phone | ✅ Done |
| M3 | Slovenian deck | 523 cards in 9 categories with difficulty; filters in setup | ✅ Done |
| M4 | Own cards | Private per-player card entry, mixed into the deck | ✅ Done |
| M5 | Polish | Save and resume, wake lock, sounds, vibration, PWA install, offline | ✅ Done |
| M6 | Publish | GitHub Pages deployment | ✅ Done: leonalessio.github.io/castece |
| M7 | Card editor | Create, edit, hide and restore cards; "Naša druščina" category; custom cards dealt first; export/import to share between phones | ✅ Done |

## Later ideas (not in the first version)

- Online rooms where everyone plays on their own phone (would need a backend, e.g. Supabase).
- More themed decks (e.g. by region, by decade, a kids' deck) and deck sharing.
- Statistics: fastest guess, best explainer.
- Native app wrapper (Capacitor) for app stores.

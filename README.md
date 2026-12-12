# ⏳ Čas teče

A Slovenian party guessing game for teams, played on one phone passed around the room.
It belongs to the same family as Celebrity and Fishbowl, with its own name, look and a
Slovenian deck of cards. The interface is in Slovenian.

**Kako se igra:** 2–4 ekipe, trije krogi z istimi karticami:

1. **Opiši:** opisuj s poljubnimi besedami, a brez imena.
2. **Ena beseda:** samo ena beseda.
3. **Pantomima:** samo kretnje, brez besed.

Vsaka uganjena kartica je točka; zmaga ekipa z največ točkami po treh krogih.

## Features

- Built-in deck of 500+ cards in 9 categories (famous Slovenians, sport, music, TV and film,
  places, food and drink, books and folk tales, Slovenian customs and brands, world-famous) and
  3 difficulty levels. Edit it in [`src/data/cards.ts`](src/data/cards.ts).
- **Card editor** (Kartice on the home screen): create your own cards, edit or hide any built-in
  card and restore it later. Your cards can go in a "Naša druščina" category for in-jokes about
  your friends, and are dealt before built-in cards if you want. Changes are saved on the phone;
  export them to a file to move them to another phone or share them, and import files from others.
- Players can also secretly add one-off cards just before a game.
- Adjustable card count, turn length (30–90 s) and skipping per round.
- Turn review: take back a card if a rule was broken.
- The team that guesses the last card of a round keeps its leftover time for the next round.
- Saves after every action: a reload or a locked phone never loses a game.
- Keeps the screen on during a game, beeps for the last 5 seconds, vibrates when time is up.
- Installable as an app (PWA) and works offline.

## Development

Requires Node.js 22+.

```sh
npm install
npm run dev        # dev server at http://localhost:5173
npm test           # unit tests (Vitest)
npm run lint       # ESLint
npm run build      # type check + production build in dist/
```

To try it on a phone during development, run `npm run dev -- --host` and open the shown
network address on a phone on the same Wi-Fi.

### Code layout

| Path | Contents |
|---|---|
| `src/game/` | Game rules as pure functions (`engine.ts`), deck building, card edits and import/export (`cardEdits.ts`), seeded shuffling, tests |
| `src/data/` | The card deck and categories |
| `src/screens/` | Screens: home, rules, card editor, setup, own cards, game |
| `src/lib/`, `src/hooks/` | Saving, sound and vibration, wake lock, timer |

## Publishing on GitHub Pages

The workflow in `.github/workflows/deploy.yml` publishes every push to `main` to
`https://<user>.github.io/castece/`. It is skipped while the repository is private. To turn it on:

1. Make the repository public (Settings → General → Danger Zone → Change visibility).
2. Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Push to `main`, or run the workflow by hand from the Actions tab.

See [PLAN.md](PLAN.md) for the project plan and roadmap.

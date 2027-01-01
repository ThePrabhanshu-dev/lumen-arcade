# ADR-0010: Bharat Games collection

## Context

The portal started with three WebGL2 and three.js reference games. Players asked for more than
one hundred real Indian games that open on a phone or a computer, each with a thumbnail that makes
the game easy to identify.

## Decision

Add 108 games in a **Bharat Games** collection (111 games total), built from one shared runtime
and twelve engines:

| Engine      | Count | Games                                                                             |
| ----------- | ----- | --------------------------------------------------------------------------------- |
| tiger-goats | 5     | Aadu Puli Attam, Puli Meka, Bagh Bakri, Bagh Chal, Huli Gattu                     |
| mancala     | 5     | Pallanguzhi, Alaguli Mane, Vamana Guntalu, Chenne Mane, Pallanguzhi Five          |
| snakes      | 5     | Moksha Patam, Paramapada Soppanam, Vaikuntapali, Gyan Chaupar, Snakes and Ladders |
| morris      | 4     | Navakankari, Navakankari Six, Nine Men's Morris, Navakankari Four                 |
| race        | 6     | Pachisi, Chaupar, Ashta Chamma, Thayam, Ludo India, Pachisi Dash                  |
| flick       | 6     | Carrom, Carrom Classic, Kancha, Kancha Ring, Ring Toss, Coconut Shy               |
| street      | 16    | Kabaddi, Kho Kho, Lagori, Gilli Danda, Stapoo, Chindro, Lattu, Pambaram, etc.     |
| word        | 14    | Ten Indian language word games, Antakshari, Bharat Word Chain, Shabdarth          |
| quiz        | 14    | States, festivals, monuments, rivers, dances, freedom struggle, cricket, etc.     |
| festival    | 12    | Diya, rangoli, pookalam, holi, dandiya, garba, pongal, lohri, rakhi, etc.         |
| memory      | 12    | Festivals, spices, monuments, dances, instruments, states, foods, etc.            |
| numbers     | 9     | Bazaar Hisaab, Laddoo Count, Cricket Runs, Paisa Paisa, Toll Tax, etc.            |

Each game is a **compact digital adaptation**, not a historical reconstruction or an exact rules
reproduction of every regional version. The catalog and README files say this plainly.

## How it is built

- `scripts/lib/desi-catalog.ts` holds all 108 game definitions. `scripts/lib/desi-content.ts`
  merges the base banks with `scripts/lib/desi-content-extra.ts` to hold 20 to 36 words for each of
  ten Indian languages, two word chains, 140 quiz questions (10 per topic), and 96 memory pairs
  (8 per topic). `scripts/lib/desi-help.ts` builds a Goal, Controls, Scoring, and Game over panel
  for every game from its engine, variant, and parameters.
- `scripts/lib/desi-runtime.js` is the shared client runtime with all twelve engines, keyboard,
  pointer, and touch input, pause, mute, restart, local best scores, and `postMessage` events. It
  also has an in-game How to play panel, canvas and DOM high-contrast palettes, and persisted Easy,
  Normal, and Hard computer levels for Tiger and Goats, Mancala, and Morris.
- `scripts/build-desi-games.ts` (`pnpm build:desi`) writes each `games/<slug>/dist/` bundle
  (`index.html` plus one minified `app.js` with the shared runtime and embedded data), computes
  the same build hash as the bundle audit, and writes `game.json`, `spec.yaml`, `README.md`, and
  `ASSETS-LICENSE.txt`. `pnpm build` runs this step before the React game builds.
- Thumbnails are original 1280x800 SVGs made from a 5x7 pixel font and scene art, rendered to
  AVIF, WebP, and JPEG in `apps/portal/public/thumbs/`. The game title is drawn in pixel letters
  so every card can be identified at a glance.
- Generated manifests and thumbnails are committed. `dist/` stays ignored and is rebuilt.

## Consequences

- The play workflow in `ThePrabhanshu-dev/lumen-arcade-play` must run `pnpm build:desi` before it
  copies bundles. The portal build then lists all 111 published games.
- All 108 games pass the same schema, originality, and bundle budget gates as the reference games.
- The games share one runtime file, so a change to the runtime changes every new game's build
  hash and requires a new play-origin upload for those games.
- These games use HTML5 Canvas 2D and DOM controls, not WebGL2. The schema still requires a
  renderer value, so they declare `canvas2d` with `webgl2Required: false` and no shaders.
- Each new game has a generator check and a deep Playwright gameplay check in
  `e2e/desi-games.spec.ts`. The suite plays every game through its engine main action to a
  game-over or round-complete overlay in Chromium, Firefox, and WebKit.
- `e2e/desi-games-mobile.spec.ts` runs under the `mobile-chromium` project with a Pixel 7
  profile. It plays all 108 games with touch taps and touch drags through each engine main action
  to a game-over or round-complete overlay.
- `e2e/desi-games-a11y.spec.ts` runs axe and keyboard-only checks. It sweeps all 108 games in
  Chromium and checks one game per engine in every browser. Game pages have text size
  (100/115/130%) and high-contrast colourblind-safe palette controls stored in local storage,
  focus-managed dialogs, Escape to resume from pause or close How to play, and M to mute. High
  contrast switches both the DOM theme and the canvas artwork to a colourblind-safe palette.
- Phone layouts use safe-area padding, 44 px controls, a scrollable HUD on narrow screens, and a
  compact landscape layout. `e2e/desi-games-mobile.spec.ts` checks all 108 games at 360x640 with
  130% text for overflow and touch-target size, and checks one game per engine in landscape.

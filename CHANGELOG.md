# Changelog

All notable changes use Conventional Commits and are listed newest first.

## 2027-01-02

- **ci(hosting):** make the play host rebuild automatically. `build-play.yml` in `lumen-arcade-play` now runs every 15 minutes, compares `lumen-arcade` `main` with a `.source-sha` marker, and rebuilds the game bundles from that commit when they differ. Add `docs/runbooks/release.md` with the exact manual trigger order for an immediate release.
- **ci(deploy):** check every game entry page and linked asset on the play host before the GitHub Pages artifact is uploaded. A missing file fails the build job and blocks the deploy, so the portal cannot point at missing game bundles.

## 2027-01-01

- **feat(games):** add a four-part How to play panel (Goal, Controls, Scoring, Game over) to all 108 Bharat Games, reachable from the start screen and the in-game How to play button. Opening it during play pauses the timer and Escape returns to the game.
- **fix(games):** make phone layouts fit a 360 px wide screen and a small landscape phone at 130% text, with 44 px controls, safe-area padding, a scrollable HUD on narrow screens, and no page-level horizontal overflow. Add phone layout checks to the mobile suite.
- **feat(games):** switch canvas artwork in every canvas engine to a colourblind-safe high-contrast palette when High contrast is on, with a browser pixel check for each canvas engine.
- **feat(games):** add Easy, Normal, and Hard computer levels to Tiger and Goats, Mancala, and Morris. Hard adds deeper traps and reply search, and the setting persists on the device.
- **fix(games):** fix Morris so a win is not awarded during placement before both sides finish placing pieces and have at least three pieces on the board.
- **feat(content):** expand Bharat Games banks to 10 quiz questions per topic (140 total), 8 memory pairs per topic (96 total), and 20 to 36 words per Indian language.
- **test(games):** add phone-viewport touch gameplay checks for all 108 Bharat Games in `e2e/desi-games-mobile.spec.ts`. The `mobile-chromium` project uses a Pixel 7 profile and plays every game through its engine main action to a game-over or round-complete overlay with touch taps and touch drags.

- **test(games):** run the deep Bharat Games gameplay suite in Firefox and WebKit as well as Chromium.
- **feat(games):** add persisted text size (100/115/130%) and high-contrast colourblind-safe DOM theme controls to Bharat Games, focus-managed dialogs, Escape to resume from pause, and M to mute.
- **test(games):** add `e2e/desi-games-a11y.spec.ts` with axe and keyboard-only checks for all 108 games in Chromium and one game per engine in every browser.

- **test(e2e):** add deep Bharat Games browser gameplay checks in `e2e/desi-games.spec.ts` and `e2e/desi-games-driver.ts`. Every one of the 108 games is played through its engine main action to a game-over or round-complete overlay in Chromium. The Playwright config now builds the desi bundles and starts the local play origin for the suite.
- **fix(games):** fix the Bharat Games word language mode so options show the word text instead of `[object Object]` and correct answers score. Fix coconut shy ballistics so an aimed coconut throw can hit a target. Enable keyboard aim with the arrow keys and Space for all flick games. Use the correct number of Mancala pit columns for five- and six-pit variants, and clean up window pointer listeners when street raid and kite rounds restart.

## 2026-12-31

- **feat(games):** add 108 Bharat Games (111 games total) across twelve shared HTML5 Canvas 2D engines: tiger-goats, mancala, snakes, morris, race, flick, street, word, quiz, festival, memory, and numbers. Games cover Indian traditional boards, street and playground games, ten Indian language word games, India quizzes, festival arcade games, memory pairs, and bazaar maths. They are labelled as compact digital adaptations, not exact rule reproductions.
- **feat(assets):** add generated 1280×800 thumbnails (AVIF, WebP, JPEG) for every new game with the title drawn in an original 5×7 pixel font, plus generated manifests, specs, README files, and asset licences.
- **feat(portal):** add the Indian games showcase section, cap the Mobile games section at 12 cards with a catalog link, add Indian games navigation links, and label Canvas 2D games as HTML5.
- **feat(build):** add `build:desi` to regenerate the 108 static bundles and run it as part of `pnpm build`; add Bharat Games catalog and content tests and ADR-0010.
- **fix(games):** remove duplicate chain word and clean lint and TypeScript strict errors in the shared Bharat Games runtime and art code.
- **feat(portal):** add the static Lumen Arcade portal with catalog, category, new, search, about, privacy, terms, DMCA, 404, sitemap, robots, Atom feed, JSON-LD, and deferred game iframe.
- **feat(games):** add three original reference games: Orbit Garden (React Three Fiber), Prism Tide (raw WebGL2), and Echo Bloom (hybrid shader plus React board).
- **feat(core):** add `@lumen/game-core`, `@lumen/arcade-react`, `@lumen/shader-kit`, `@lumen/catalog`, and `@lumen/ui`.
- **feat(pipeline):** add manifest, spec, originality, blocklist, shader, bundle, portal JavaScript, and CSP header scripts plus GitHub Actions workflows.
- **feat(admin):** add the protected server-rendered admin console shell.
- **fix(portal):** import design tokens before Tailwind and use Tailwind's CSS package entry. The earlier `@import url('tailwindcss')` pulled Tailwind's JS modules into client chunks (324 KiB gzip on the home page); catalog JS is now 181.3 KiB and game pages are 178.0 KiB before Play. Also make the custom image loader accept the width argument so `next/image` stops warning, and make the bundle audit reject stale manifest build hashes.
- **feat(pipeline):** add the filesystem staging publish adapter with atomic immutable upload, `latest.json` repointing, portal swap, canonical/JSON-LD and optional HTTP verification, rollback incidents, and publish history.
- **test(pipeline):** add 11 staging adapter tests covering a successful release, six injected failure points, first-release rollback, HTTP verification, real 404 rollback, and unsafe inputs.
- **ci:** run pipeline tests in `pnpm test`, run a staging publish in CI, allow CI on any pushed branch, and add an `inject-failure` input to the daily workflow.
- **feat(portal):** support a build-time base path and metadata base path so the static export works on GitHub Pages project sites.
- **ci:** add `.github/workflows/pages.yml` to build and deploy the portal to GitHub Pages, and allow manual CI dispatch.
- **feat(portal):** add a Mobile games section, mobile-readiness notes on game pages, and a separate play base URL for mirrored game bundles.
- **feat(hosting):** publish built games to `ThePrabhanshu-dev/lumen-arcade-play` and serve them from `https://rawcdn.githack.com` through `LUMEN_PLAY_ORIGIN` and `LUMEN_PLAY_BASE_URL`.
- **docs:** record architecture decisions, runbooks, and known gaps.

## 2026-12-30

- **chore(repo):** initialise pnpm workspace, TypeScript strict config, ESLint, Prettier, Stylelint, commitlint, Husky, lint-staged, and Dependabot.

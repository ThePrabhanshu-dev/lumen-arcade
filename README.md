# Lumen Arcade

Lumen Arcade is a browser-only game portal. It is a pnpm monorepo with a statically exported Next.js portal, three original React 19 games, 108 Bharat Games, shared game libraries, a publishing gate CLI, a protected admin console, and GitHub Actions workflows.

> **Current status:** this is a production-shaped foundation, not the finished 1,000-game launch. The catalog has **111** published games: three WebGL2/three.js originals and 108 compact Indian adaptations in the Bharat Games collection. See [KNOWN_GAPS.md](KNOWN_GAPS.md) for every unfinished requirement, its owner, and target milestone.

## Choose a quick look

```bash
corepack pnpm install --no-frozen-lockfile   # first clone; use --frozen-lockfile in CI
corepack pnpm dev                            # portal at http://localhost:3000
corepack pnpm build                          # games, static portal, headers, admin
```

## Live portal

The public portal is deployed to GitHub Pages at **https://theprabhanshu-dev.github.io/lumen-arcade/** by `.github/workflows/pages.yml`. The project-site build uses `NEXT_PUBLIC_BASE_PATH=/lumen-arcade`. Games are served from a separate origin: built bundles are published to `ThePrabhanshu-dev/lumen-arcade-play` by its `build-play.yml` workflow and mirrored at `https://rawcdn.githack.com/ThePrabhanshu-dev/lumen-arcade-play/main/`. Repository variables `LUMEN_PLAY_ORIGIN` (`https://rawcdn.githack.com`) and `LUMEN_PLAY_BASE_URL` wire the portal to that play host. The homepage has an **Indian games** section for the Bharat Games collection and a **Mobile games** section for touch-friendly, small-screen titles.

To play the reference games inside the local portal, build the games once, start the local play origin in a second terminal, then start the portal dev server:

```bash
corepack pnpm --filter "./games/*" run build
corepack pnpm play:local                     # http://localhost:4173, isolated play origin
corepack pnpm dev                            # uses .env.development: play origin http://localhost:4173
```

`pnpm-workspace.yaml` pins the pnpm version to 12.31.0. If `pnpm` is not installed globally, use `corepack enable` once, or run `corepack pnpm <script>` as shown above.

## Stack choices and assumptions

The brief left the platform name, some hosting details, and a few implementation choices open. These are the defaults used here:

| Area           | Choice                                                                                                        | Why / status                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Platform name  | **Lumen Arcade**                                                                                              | Original working name. Domains use `.example` (`lumenarcade.example`, `play.lumenarcade.example`) until real domains are set. |
| Portal         | Next.js 16.5.3 App Router, React 19.3.1, Tailwind CSS 4.3.5, static export                                    | `output: 'export'`, trailing slashes, no API routes or server rendering of catalog data at request time.                      |
| Games          | Vite 8.4.6 + React 19.3.1 for the reference games; shared HTML5 Canvas 2D runtime for Bharat Games            | 111 games: three WebGL2/three.js originals and 108 Bharat Games across twelve engines.                                        |
| 3D             | three.js 0.188.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9                                      | R3F v9 is required for React 19. Rapier and postprocessing are not installed because no reference game needs them yet.        |
| Shaders        | WebGL2 + GLSL ES 3.00                                                                                         | Fullscreen triangle, compile during mount/preload, shader errors carry only name and line.                                    |
| State          | Zustand 5.1.1 for shared meta state; React state for phase/HUD; plain TypeScript for simulation               | No per-frame React state. HUD reads simulation stores at ≤10 Hz.                                                              |
| Language       | TypeScript 5.9.3 strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`       | TypeScript 7.1.2 is the newest overall release; the brief requires TS 5.x, so the newest 5.x is used.                         |
| Tooling        | pnpm 12.31.0, Node 24.22.1, ESLint 9.39.5, Prettier 3.10.3, Stylelint 18.3.0, Vitest 5.1.2, Playwright 1.66.1 | ESLint 9 is intentional for flat-config plugin compatibility. Versions are exact in `package.json` and `pnpm-lock.yaml`.      |
| Portal hosting | Static host with `_headers` and `_redirects` (Cloudflare Pages / Netlify style)                               | The build writes `out/_headers` with CSP hashes and immutable caching. Hosting credentials are not included.                  |
| Play hosting   | Separate play origin with immutable `/<slug>/<engineVersion>/<buildHash>/` paths                              | `scripts/play-server.mjs` emulates it locally. Production bucket/CDN adapter is unfinished (PIPE-1).                          |
| Admin auth     | Signed HTTP-only session with a server-side operator token                                                    | Fail-closed and private-host ready, but **not** OIDC passkeys/magic links. Tracked as ADMIN-1.                                |
| Originality    | 128-bit SimHash over the narrative of `spec.yaml`, plus blocklist and mechanic/theme checks                   | Boilerplate template sections are excluded so unrelated games do not look alike.                                              |

All other product requirements come from the brief. Where a requirement could not be met, the trade-off is recorded in an ADR or in `KNOWN_GAPS.md`; nothing is marked complete unless a command in this repository checks it.

## Repository layout

```text
apps/
  portal/                 Static Next.js portal (routes, SEO, sitemap, Atom feed, legal pages)
  admin/                  Server-rendered internal console (login, queue table, audit view)
packages/
  catalog/                Manifest schema, queue selection, SimHash, JSON Schema, disk loader
  game-core/              FixedStep, seeded RNG, ObjectPool, SpatialHash, EntityStore, easing
  arcade-react/           GameHost, useFixedStep, useInputMap, ShaderCanvas, HUD, storage, audio, telemetry, leaderboard
  shader-kit/             GLSL chunks, fullscreen shader, blur/present shaders, ping-pong framebuffer helper
  ui/                     Shared brand primitives and design tokens
games/
  orbit-garden/           React Three Fiber 3D reference game
  prism-tide/             Raw WebGL2 GLSL reference game
  echo-bloom/             Hybrid shader background + React DOM memory game
  queue.yaml              Ordered publication queue
  <108 Bharat Games>      Compact Indian adaptations with committed manifests, specs, and thumbnails
scripts/                  Gates: validate, originality, shaders, bundle audit, portal audit, headers, daily dry-run
  build-desi-games.ts     Generates Bharat Games bundles, manifests, specs, and thumbnails
  lib/desi-*.ts|js        Bharat Games catalog, content, shared runtime, pixel-art thumbnails, HTML shell
e2e/                      Playwright portal smoke, axe checks, deferred iframe test, deep Bharat Games gameplay checks, phone-viewport touch gameplay checks, and Bharat Games accessibility checks
docs/decisions/           Architecture decision records
docs/runbooks/            Rollback, takedown, incident, publishing
.github/workflows/        ci, preview, daily-publish, nightly-audit, dependency-review
```

## Verify everything

```bash
corepack pnpm lint
corepack pnpm stylelint
corepack pnpm format:check
corepack pnpm typecheck
corepack pnpm test
corepack pnpm catalog:validate
corepack pnpm catalog:originality
corepack pnpm shaders       # needs glslangValidator on PATH, GLSLANG_VALIDATOR, or .tools/glslangValidator
corepack pnpm catalog:index
corepack pnpm build:desi     # rebuilds 108 Bharat Games dist/ bundles from committed metadata
corepack pnpm build
corepack pnpm audit:bundles
corepack pnpm audit:portal
corepack pnpm e2e           # needs Playwright browsers; starts the local play origin and builds desi dist/ bundles, including the mobile-chromium touch project
corepack pnpm pipeline:daily --dry-run
corepack pnpm test:pipeline      # staging adapter and rollback tests
corepack pnpm stage:publish -- --slug=prism-tide --root=artifacts/staging
```

Local `glslangValidator`: install `glslang-tools` from your package manager, or download a Khronos glslang release and set `GLSLANG_VALIDATOR=/path/to/glslangValidator` or place the binary at `.tools/glslangValidator` (ignored by git). CI installs `glslang-tools` with apt.

Measured bundle results from the latest local run (KiB gzip):

| Bundle       | Initial JS/CSS/HTML | Total | Budget                      |
| ------------ | ------------------- | ----- | --------------------------- |
| orbit-garden | 332.7               | 332.7 | 1.5 MB initial / 8 MB total |
| prism-tide   | 99.0                | 99.0  | same                        |
| echo-bloom   | 100.8               | 100.8 | same                        |

Portal JavaScript is **over** the product targets (181.3 KiB catalog, 178.0 KiB game page before Play, versus 120/150 KiB). The framework baseline is recorded in [ADR-0005](docs/decisions/0005-portal-js-budget-waiver.md); CI enforces a 200 KiB interim ceiling so it cannot grow silently. This is a known gap (PERF-1).

## Bharat Games collection

`scripts/lib/desi-catalog.ts` defines 108 Indian games (111 total with the three reference games).
They are compact digital adaptations of traditional board games, street and playground games, plus
original Indian-themed word, quiz, festival, memory, and maths games. They are not exact rule
reproductions of every regional version.

- `corepack pnpm build:desi` writes each `games/<slug>/dist/` bundle (`index.html` and one minified
  shared `app.js`), plus `game.json`, `spec.yaml`, `README.md`, and `ASSETS-LICENSE.txt`. `pnpm build`
  runs this step first.
- Thumbnails in `apps/portal/public/thumbs/` are original 1280x800 SVGs rendered to AVIF, WebP, and
  JPEG. Each thumbnail draws the game title in a 5x7 pixel font so players can identify the game.
- All 108 games use HTML5 Canvas 2D and DOM controls (`renderer: canvas2d`, `webgl2Required: false`,
  no shaders), keyboard, pointer, and touch input, pause, mute, restart, a local best score,
  adjustable text size (100/115/130%), and a high-contrast colourblind-safe theme. High contrast
  applies to both the page and the canvas artwork. Each game has a four-part How to play panel
  (Goal, Controls, Scoring, Game over). Layouts fit a 360 px wide phone and a small landscape phone
  with 44 px controls. Tiger and Goats, Mancala, and Morris have Easy, Normal, and Hard computer
  levels. Content banks hold 10 quiz questions per topic, 8 memory pairs per topic, and 20 to 36
  words per language. P pauses, M mutes, and Escape resumes from pause or closes How to play.
- Generated manifests, specs, and thumbnails are committed. `dist/` is ignored and rebuilt.
- The play-origin workflow must run `pnpm build:desi` before it copies bundles.

See [ADR-0010](docs/decisions/0010-bharat-games.md) for the full design.

## Add a game in under 30 minutes

The fastest path is to copy the closest reference game, then change it:

1. Copy `games/orbit-garden` (3D), `games/prism-tide` (raw shader), or `games/echo-bloom` (hybrid) to `games/<new-slug>`.
2. Rename the package in `package.json` to `@lumen/game-<new-slug>` and change the dev/preview port.
3. Write `spec.yaml` first. Keep the required sections and all ten `difficultyCurve` entries. Set `ads: false`.
4. Replace the simulation in `src/simulation.ts`. It must stay free of React imports. Update `tests/simulation.test.ts`.
5. Update `src/Game.tsx`, `src/styles.css`, `index.html`, `README.md`, and `ASSETS-LICENSE.txt`. Import shaders from `src/shaders/*` with `?raw`.
6. If you changed shaders, declare each program and every `u_` uniform in `game.json`. Draw board thumbnails by adding the slug to `scripts/generate-thumbnails.mjs` and running `corepack pnpm thumbnails`.
7. Create `game.json` from the copied manifest. Generate a new ULID for `id`, use kebab-case `slug`, and leave `audit` values null until the first build.
8. Run `corepack pnpm exec tsx scripts/sync-originality.ts --slug=<new-slug>` and then `corepack pnpm catalog:validate -- --slug=<new-slug>` (or run `catalog:validate` for all games).
9. Run `corepack pnpm catalog:originality`, `corepack pnpm shaders`, `corepack pnpm --filter @lumen/game-<new-slug> test`, and `corepack pnpm --filter @lumen/game-<new-slug> build`. Then run `corepack pnpm audit:bundles -- --update` to record the build hash and sizes in the manifest, and rebuild the portal (`corepack pnpm --filter @lumen/portal build && corepack pnpm headers`).
10. Add an entry to `games/queue.yaml` with `status: approved` and a `publishAt` at `08:00:00+05:30` on or after today in Asia/Kolkata. Then run `corepack pnpm pipeline:daily --dry-run --slug=<new-slug>`.

Rules for every new game: visible fail state, restart in under two seconds, persistent best score, first core action within 15 seconds, pause + mute controls, keyboard-operable menus, no ads during play, no copied commercial content, and a mechanic absent from the previous 50 games.

## Publishing pipeline

`scripts/daily.ts` (run by `.github/workflows/daily-publish.yml` at `30 2 * * *`, which is 08:00 Asia/Kolkata) implements:

1. **Select** the first approved queue entry due on or before today in Asia/Kolkata and not yet published. Already-published-today is an idempotent no-op. An empty result alerts and exits successfully.
2. **Validate** `game.json`, every required `spec.yaml` section, the ten-level difficulty curve, licence allow-list, asset provenance file, README, and shader file presence.
3. **Originality**: compare the 128-bit SimHash of the spec narrative with every other game, reject at or above 0.85 similarity, reject identical mechanic sets with overlapping theme tags, and scan all text against `scripts/data/blocklist.txt`.
4. **Shaders**: lint GLSL ES 3.00 rules, check declared uniforms match the source both ways, and run `glslangValidator` on every game shader and shader-kit shader.

`--dry-run` stops after step 4. Without `--dry-run`, human approval mode is on by default (`LUMEN_HUMAN_APPROVAL !== 'false'`); the run stops and waits. After approval, the script builds and tests the game, updates the bundle audit, rebuilds the portal and headers, and calls the staging publish adapter. The adapter writes to `LUMEN_STAGING_PUBLISH_ROOT` (default `artifacts/staging`), verifies the staged portal page and game index, and rolls back to the previous release on any failure. See [ADR-0008](docs/decisions/0008-staging-publish-adapter.md). Production object storage, CDN invalidation, queue status recording, and bot commits remain PIPE-1.

## Decisions and operations

- [ADR-0001: Pinned stack and platform defaults](docs/decisions/0001-stack-versions.md)
- [ADR-0002: Static export constraints and image loading](docs/decisions/0002-static-export-constraints.md)
- [ADR-0003: CSP hash generation and play-origin isolation](docs/decisions/0003-csp-and-play-origin.md)
- [ADR-0004: WebGLRenderer first, WebGPU TSL later](docs/decisions/0004-webgl-first.md)
- [ADR-0005: Portal JavaScript budget waiver and interim ceiling](docs/decisions/0005-portal-js-budget-waiver.md)
- [ADR-0006: Admin console interim operator-token auth](docs/decisions/0006-admin-auth-interim.md)
- [ADR-0007: 128-bit SimHash over spec narrative](docs/decisions/0007-simhash-128.md)
- [ADR-0008: Staging publish adapter and rollback boundary](docs/decisions/0008-staging-publish-adapter.md)
- [ADR-0010: Bharat Games collection](docs/decisions/0010-bharat-games.md)
- Runbooks: [rollback](docs/runbooks/rollback.md), [takedown](docs/runbooks/takedown.md), [incident](docs/runbooks/incident.md), [publishing](docs/runbooks/publishing.md)
- [Known gaps](KNOWN_GAPS.md) and [changelog](CHANGELOG.md)

## Licence

Code in this repository is MIT licensed unless a file says otherwise. Reference game assets are original and listed in each game's `ASSETS-LICENSE.txt`.

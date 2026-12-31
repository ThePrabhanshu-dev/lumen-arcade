# Changelog

All notable changes use Conventional Commits and are listed newest first.

## 2026-12-31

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

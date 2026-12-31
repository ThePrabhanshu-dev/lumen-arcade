# ADR-0009: GitHub Pages deployment for the portal

- Status: accepted
- Date: 2026-12-31

## Context

The project lives in the public GitHub repository `ThePrabhanshu-dev/lumen-arcade`. GitHub Pages serves project sites from `https://theprabhanshu-dev.github.io/lumen-arcade/`, a subpath. The static export previously assumed it was hosted at the origin root. GitHub Pages ignores `_headers` and `_redirects`.

## Decision

- `apps/portal/next.config.ts` reads `NEXT_PUBLIC_BASE_PATH` and sets Next `basePath` when it is non-empty. Production builds keep it empty.
- `.github/workflows/pages.yml` builds the portal with `NEXT_PUBLIC_BASE_PATH=/lumen-arcade`, `NEXT_PUBLIC_SITE_URL=https://theprabhanshu-dev.github.io/lumen-arcade`, and `NEXT_PUBLIC_PLAY_ORIGIN` from repository variable `LUMEN_PLAY_ORIGIN` (fallback `https://play.lumenarcade.example`). It uploads `apps/portal/out` and deploys with the official Pages actions.
- The custom image loader and `Thumbnail` AVIF/WebP sources add the base path, as do metadata icons. `metadataBase` includes the site subpath so relative canonical and Open Graph URLs resolve under `/lumen-arcade/`.
- Games are **not** deployed to the portal origin. Same-origin game iframes with `allow-same-origin` would let game content remove its own sandbox. The Pages site therefore targets the placeholder play origin until a separate play host exists.
- CSP hashes in `out/_headers` and `_redirects` remain for Cloudflare Pages or Netlify production hosting with a custom domain.

## Consequences

- The live portal is reachable at `https://theprabhanshu-dev.github.io/lumen-arcade/` after the Pages workflow runs, but Play buttons will not load games until `LUMEN_PLAY_ORIGIN` points to a separate play host. This is recorded as HOST-1.
- Moving to the real domain needs only `NEXT_PUBLIC_BASE_PATH` unset, the production site URL, and host-level headers.

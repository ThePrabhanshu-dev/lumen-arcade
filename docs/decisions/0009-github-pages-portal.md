# ADR-0009: GitHub Pages deployment for the portal

- Status: accepted
- Date: 2026-12-31

## Context

The project lives in the public GitHub repository `ThePrabhanshu-dev/lumen-arcade`. GitHub Pages serves project sites from `https://theprabhanshu-dev.github.io/lumen-arcade/`, a subpath. The static export previously assumed it was hosted at the origin root. GitHub Pages ignores `_headers` and `_redirects`.

## Decision

- `apps/portal/next.config.ts` reads `NEXT_PUBLIC_BASE_PATH` and sets Next `basePath` when it is non-empty. Production builds keep it empty.
- `.github/workflows/pages.yml` builds the portal with `NEXT_PUBLIC_BASE_PATH=/lumen-arcade`, `NEXT_PUBLIC_SITE_URL=https://theprabhanshu-dev.github.io/lumen-arcade`, `NEXT_PUBLIC_PLAY_ORIGIN` from repository variable `LUMEN_PLAY_ORIGIN` (fallback `https://rawcdn.githack.com`), and `NEXT_PUBLIC_PLAY_BASE_URL` from `LUMEN_PLAY_BASE_URL` (fallback `https://rawcdn.githack.com/ThePrabhanshu-dev/lumen-arcade-play/main`). Before uploading `apps/portal/out`, `scripts/check-play-host.ts` reads every exported game page, checks that its versioned entry URL and every local script or stylesheet it references return HTTP 200 on the play host, and fails the build job on any missing file. The deploy job needs the build job, so a failed check keeps the current portal live. It then uploads `apps/portal/out` and deploys with the official Pages actions.
- Built game bundles are published to `ThePrabhanshu-dev/lumen-arcade-play` by its `build-play.yml` workflow. That workflow runs on a 15-minute schedule and on `workflow_dispatch` (optional `force` input). Each run reads the latest `lumen-arcade` `main` commit SHA and compares it with `.source-sha` in the play repository. When they differ, it builds from that exact commit archive, writes the new `.source-sha`, and pushes the bundles and marker to `main`. When they match, it exits without building. The play workflow cannot be triggered from `lumen-arcade` without a cross-repository token, so the scheduled run provides the automatic rebuild and `docs/runbooks/release.md` gives the exact manual trigger order. `PLAY_ORIGIN` is the real origin (`https://rawcdn.githack.com`) used for CSP and postMessage checks, while `PLAY_BASE_URL` carries the CDN repository path prefix used to build game URLs.
- The custom image loader and `Thumbnail` AVIF/WebP sources add the base path, as do metadata icons. `metadataBase` includes the site subpath so relative canonical and Open Graph URLs resolve under `/lumen-arcade/`.
- Games are **not** deployed to the portal origin. Same-origin game iframes with `allow-same-origin` would let game content remove its own sandbox. The play host remains on a separate origin.
- CSP hashes in `out/_headers` and `_redirects` remain for Cloudflare Pages or Netlify production hosting with a custom domain.

## Consequences

- The live portal is reachable at `https://theprabhanshu-dev.github.io/lumen-arcade/` and loads built games from `https://rawcdn.githack.com`. The mirror does not apply the play-origin header policy yet; production domains and headers remain under HOST-1.
- Moving to the real domain needs only `NEXT_PUBLIC_BASE_PATH` unset, the production site URL, and host-level headers.
- A GitHub schedule is best effort and can start late, so a push to `main` can start the Pages workflow before the play rebuild. In that case the play-host guard fails the build job and the previous portal stays live. Run the play build by hand, wait for success, then re-run `pages.yml`. GitHub also pauses scheduled workflows after 60 days without repository activity; enable the workflow or use the manual trigger.

# ADR-0002: Static export constraints and image loading

- Status: accepted
- Date: 2026-12-31

## Context

The portal is statically exported with Next.js `output: 'export'`. Static export does not support API routes, `next.config` redirects/rewrites, server actions, `getServerSideProps`, or the default image optimizer. Catalog routes must still be pre-rendered.

## Decision

- `next.config.ts` sets `output: 'export'`, `trailingSlash: true`, and a custom image loader at `src/lib/image-loader.ts` that returns the pre-built `/thumbs/<slug>.<ext>` path.
- Thumbnails are generated at three sizes/formats: AVIF (primary), WebP, JPEG. `Thumbnail` renders a `<picture>` around `next/image`, with AVIF and WebP `<source>` elements and the JPEG as the `<Image>` fallback. Every image has explicit width and height. Only the hero/above-the-fold images use eager loading; cards and search results are lazy.
- Game and category pages use `generateStaticParams` and `dynamicParams = false`.
- Redirects live in the hosting layer: `apps/portal/public/_redirects` for slug and removed-game redirects. Adding an active redirect is a host change plus a manifest/queue note. No redirects are active yet.
- All dynamic behavior is in client components (`SiteHeader`, `ThemeToggle`, `GamePanel`/`GameFrame`, `SearchClient`).
- `app/sitemap.ts`, `app/robots.ts`, and `app/feed.xml/route.ts` are force-static metadata outputs.
- The portal reads `games/*/game.json` at build time through `@lumen/catalog/node`. No file-system access ships to the browser.

## Consequences

- Domain redirects must be tested against the actual host, not with `next dev`.
- Image files are never transformed at request time. A missing AVIF/WebP/JPEG rendition is a broken image, and `scripts/audit-portal-bundle.ts` plus the E2E suite cover page behavior while `scripts/generate-thumbnails.mjs` owns rendition generation.
- Admin functionality is a separate server-rendered Next.js app (`apps/admin`), not part of the static export.
- The custom loader is a pass-through. It cannot resize an image, so new games must add all three renditions.

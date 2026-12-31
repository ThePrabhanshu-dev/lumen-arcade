# ADR-0003: CSP hash generation and play-origin isolation

- Status: accepted
- Date: 2026-12-31

## Context

Static Next.js export emits inline bootstrap scripts. A strict `script-src` policy cannot use `'unsafe-inline'` if it is to provide meaningful XSS protection. Game content must be treated as untrusted. It must not share the portal origin, because `sandbox="allow-scripts allow-same-origin"` on the same origin lets content remove its own sandbox.

## Decision

- Portal and games use different origins: portal at `https://lumenarcade.example`, games at `https://play.lumenarcade.example/<slug>/<engineVersion>/<buildHash>/`.
- The portal iframe is mounted only after Play, uses `loading="lazy"`, a descriptive `title`, `allow="fullscreen; gamepad"`, and `sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups-to-escape-sandbox"`.
- `scripts/write-headers.ts` runs after `next build`. It extracts every inline executable `<script>` body from `apps/portal/out/**/*.html`, computes base64 SHA-256 hashes, and writes `out/_headers` with `script-src 'self' 'sha256-…'` (JSON-LD data blocks are excluded). It also adds `frame-src <play origin>`, `frame-ancestors 'none'`, HSTS with preload, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and a Permissions-Policy that disables camera, microphone, geolocation, and payment.
- `style-src` retains `'unsafe-inline'` because Next.js and React emit style attributes. This is recorded as a deliberate, narrower relaxation than script inline execution.
- Play-origin headers are specified in `docs/hosting/play-origin-headers.json` and served locally by `scripts/play-server.mjs`: `frame-ancestors <portal origin>`, no portal framing, `script-src 'self'`, `style-src 'self' 'unsafe-inline'`, `default-src 'self'`, and immutable caching for non-HTML assets. COOP/COEP are not enabled because none of the reference games use SharedArrayBuffer.
- postMessage envelopes are `{v:1,type,payload}`. Portal→game and game→portal checks both `event.origin` against an allow-list and `event.source` against the expected window. Envelopes are Zod-validated and capped at 64 KiB.

## Consequences

- `_headers` must be regenerated for every portal build; it is not committed as a static file. If a host does not support `_headers`, translate the generated file to that host's header rules. Host-level support is recorded as a gap (HOST-1).
- `X-Frame-Options: DENY` and `frame-ancestors 'none'` on the portal are compatible with the games being framed by the portal, not the reverse.
- CSP hash extraction changes the header file on every build. Cache invalidation must cover HTML and `_headers`, never `/_next/static/*` or `/thumbs/*`.

# ADR-0005: Portal JavaScript budget waiver and interim ceiling

- Status: accepted, waiver expires when PERF-1 is closed
- Date: 2026-12-31

## Context

The product budgets are under 120 KiB gzip of JavaScript on catalog pages and under 150 KiB gzip on game pages before Play. The statically exported Next.js 16.5.3 App Router with React 19.3.1 has a measured framework baseline that already exceeds both numbers before any custom feature code.

Measured from the static export HTML, summing gzip sizes of every referenced `/_next/static/chunks/*.js`:

| Page                               | Custom client code in graph                         | Total JS gzip |
| ---------------------------------- | --------------------------------------------------- | ------------- |
| `/`                                | header, theme toggle, image helper                  | 181.3 KiB     |
| `/games/`                          | same                                                | 181.3 KiB     |
| `/games/orbit-garden/` before Play | same + dynamic loader stub; game iframe not mounted | 178.0 KiB     |
| `/search/`                         | same + search client                                | 182.0 KiB     |

The three largest shared chunks (70.3, 46.5, 38.6 KiB gzip) are React, React DOM, and Next.js App Router/framework code. Removing every custom client component would still leave roughly 169 KiB, so this is a framework baseline conflict, not a local code bloat issue.

## Decision

1. Keep the safe, standard Next.js static export with React 19 and server components for content. Do not downgrade React, switch frameworks, or remove hydration checks just to chase the byte budget.
2. Keep the game iframe deferred: before Play, no game JavaScript, three.js, or shader code is in the page graph. The game bundles are 99.0–332.7 KiB gzip initial and are below the 1.5 MB game budget.
3. Add `scripts/audit-portal-bundle.ts`, which parses the exported HTML for each representative page and sums gzip sizes of all referenced chunks. It enforces an **interim ceiling of 200 KiB** per page (`LUMEN_PORTAL_JS_CEILING` can lower it) and prints the product target alongside it.
4. Record the miss as PERF-1 in `KNOWN_GAPS.md`. Closing it needs one of: a measured framework baseline reduction (for example, a future Next.js release with a smaller App Router client runtime), replacing the portal shell with a lighter static framework while keeping game apps on React, or the product owner accepting revised targets. No option is chosen here.

## Consequences

- CI passes the portal JavaScript audit under the interim ceiling and fails on a regression above 200 KiB.
- The 120 KiB and 150 KiB product targets are **not met** and must not be reported as met.
- A future PR that closes PERF-1 should delete the interim ceiling, set the strict budgets, update this ADR, and reset the waiver status.

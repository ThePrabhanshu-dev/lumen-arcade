# ADR-0008: Staging publish adapter and rollback boundary

- Status: accepted
- Date: 2026-12-31

## Context

The daily pipeline stopped after shader checks or after building the game because no publish adapter existed. Milestone M4 needs a staging publisher that can upload an immutable build, repoint the play manifest, swap the portal export, verify the result, and roll back when any step or verification fails. Production object storage and CDN credentials are still not available.

## Decision

- `scripts/lib/publish-adapter.ts` implements `stagePublish()` for a filesystem staging root. The root has two served trees, `site/portal` and `site/play`; metadata lives beside them (`publish-history.json`, `incidents/`, `.work/`). A staging host maps the portal host to `site/portal` and the play host to `site/play`.
- A release copies the built game once to `site/play/<slug>/<engineVersion>/<buildHash>/`, which is content-addressed and immutable. Retrying the same build reuses that directory.
- `site/play/<slug>/latest.json` is written atomically and keeps `current` plus the previous release pointer.
- The portal export is copied to a work directory, the old `site/portal` is renamed to a backup, and the new export is renamed into place. The old portal remains the rollback source until verification passes.
- Verification checks the staged game `index.html`, `latest.json`, the portal game page canonical link, JSON-LD `VideoGame` with `gamePlatform: Web browser`, no fabricated `aggregateRating`, and `sitemap.xml` plus `feed.xml`. When `portalBaseUrl` and `playBaseUrl` are supplied, it also fetches the portal page, game index, and `latest.json` and requires HTTP 200 with matching content.
- Any failure after mutation restores the portal directory and `latest.json`, or removes them when there was no previous release. It writes an incident record under `incidents/`, appends a `rolled_back` entry to `publish-history.json`, keeps the immutable failed build for inspection, and throws `PublishRolledBackError`.
- `faults` accepts six test points: `after-upload`, `after-manifest`, `during-portal-swap`, `after-portal-swap`, `portal-verification`, and `game-verification`. The CLI exposes this as `--inject-failure=<point>` and `--inject-failure` is forwarded by `daily-publish.yml` for staging drills. Unknown points fail before mutation.
- Staging never changes `game.json` status, `queue.yaml`, or `CHANGELOG.md`. Production publishing still needs the object-storage/CDN adapter and the recording/commit step.

## Consequences

- `scripts/tests/publish-adapter.test.ts` runs inside `pnpm test` through `pnpm test:pipeline`. It covers a successful release, all six injected failures on a second release, rollback of a failed first release, HTTP verification success, a real HTTP 404 that triggers rollback, and unsafe input rejection.
- CI runs `pnpm stage:publish -- --slug=prism-tide --root=artifacts/staging` after building and auditing, so the real game and portal artifacts pass through the adapter on every run.
- Production adapter work remains in `KNOWN_GAPS.md` as PIPE-1.

# Runbook: daily publishing

Schedule: `.github/workflows/daily-publish.yml` runs at `30 2 * * *` UTC (08:00 Asia/Kolkata). Scheduled runs may start late; selection uses the current date in Asia/Kolkata at the moment the job runs. Concurrency group `daily-publish` with `cancel-in-progress: false` prevents overlapping runs.

## Local dry run

```bash
corepack pnpm pipeline:daily --dry-run
corepack pnpm pipeline:daily --dry-run --slug=orbit-garden
```

A dry run performs steps 1–4 for real: selection, validation, originality/blocklist, and shader checks. It never mutates files or deploys.

## Staging publish and rollback drill

```bash
corepack pnpm stage:publish -- --slug=prism-tide --root=artifacts/staging
corepack pnpm stage:publish -- --slug=prism-tide --root=artifacts/staging-drill --inject-failure=portal-verification
```

The first command stages the current game build and portal export under `artifacts/staging` (or `--root=<path>`). The second command must exit non-zero and roll back. Its incident file is written under `incidents/`, and `publish-history.json` records `rolled_back`. Valid injected failure points are `after-upload`, `after-manifest`, `during-portal-swap`, `after-portal-swap`, `portal-verification`, and `game-verification`. Set `--portal-url` and `--play-url` to add HTTP 200 checks. Staging does not change queue or manifest statuses.

## Manual run on GitHub

Use **Actions → Daily publish → Run workflow**:

- `dry-run` defaults to `true`.
- `slug` optionally checks one approved queue entry.
- `approved` records human approval for runs where human approval mode is off. It has no effect while `LUMEN_HUMAN_APPROVAL` is `true`.

Repository variable `LUMEN_HUMAN_APPROVAL` defaults to `true` in the workflow. Switch it to `false` only after sixty consecutive clean runs, with a recorded decision.

Secret `LUMEN_NOTIFY_WEBHOOK` is optional; when set, `scripts/notify.ts` posts the result and run URL to a Slack/Discord-compatible webhook. Failure email is not implemented (PIPE-4).

## Queue entry

Each entry in `games/queue.yaml` has `slug`, `status` (`draft`, `approved`, `scheduled`, `published`, `rejected`), optional `publishAt` (`YYYY-MM-DDTHH:mm:ss+05:30`), and optional `notes`. Selection takes the first entry in file order that is `approved`, due on or before today in Asia/Kolkata, and not already published. Use `scheduled` only when a publish date is fixed and approved.

## Gate failure handling

- A failed gate exits non-zero, does not publish, and the workflow opens or reuses an incident issue labelled `incident`.
- Fix the game, keep its status `approved`, and let the next run select it. Never bypass a gate by editing `game.json` audit fields by hand.
- If the job selected nothing due, it exits successfully and notifies operations. Check whether the queue has approved games and whether a game was already published today (idempotent no-op).

## Current limit

After approval, the script stages to `LUMEN_STAGING_PUBLISH_ROOT` (default `artifacts/staging`) and verifies the staged files; optional `LUMEN_STAGING_PORTAL_URL` and `LUMEN_STAGING_PLAY_URL` add HTTP checks. Production object storage, CDN invalidation, queue/manifest status updates, and the bot commit are still PIPE-1. See `rollback.md` for the production rollback procedure.

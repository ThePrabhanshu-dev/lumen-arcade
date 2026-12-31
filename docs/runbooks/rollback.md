# Runbook: roll back a game release

Use this when post-deploy verification fails, a published game breaks, or a bad catalog entry is live. Target: previous known-good state restored in under 15 minutes. This procedure is a specification until PIPE-1/PIPE-2 add the automated adapter and injected-failure tests.

## Safety rules

- Never delete or overwrite an immutable build at `/<slug>/<engineVersion>/<buildHash>/`. Readers may still have cached HTML that references it.
- Never purge `/_next/static/*`, `/thumbs/*`, or hashed play assets. Purge only HTML, manifests, sitemap, and feed.
- Never roll back by rewriting published dates or reusing a publication slot. The date of the failed release stays recorded.

## Decision

| Symptom                                                                             | Action                                                                                                           |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| New game page 4xx/5xx, wrong canonical, missing JSON-LD, or game index 404          | Full release rollback below                                                                                      |
| Game loads but crashes for most players                                             | Repoint `latest.json` for that slug to the previous build hash; keep the portal page and show a maintenance note |
| Problem is limited to the new catalog entry (bad copy, wrong image, unsafe content) | Takedown instead: see `takedown.md`                                                                              |
| Transient CDN edge error                                                            | Purge HTML and manifest for the affected path and re-verify before rolling back                                  |

## Steps

1. **Declare and freeze.** In the incident channel, state the failed release slug/build hash and the time. Pause the daily workflow (`daily-publish` concurrency group already prevents overlaps; do not start a manual publish during rollback).
2. **Identify the previous good release.** Read `artifacts/publish-history.json` (written by the publish adapter once PIPE-1 exists) or `games/<slug>/game.json` `audit.buildHash` and the previous portal export artifact from the last successful run. Record both hashes in the incident issue.
3. **Repoint the play manifest.** Set `<slug>/latest.json` (and the catalog index used by the portal) to the previous build hash. Leave the failed build's immutable files in place.
4. **Restore the previous portal export.** Promote the previous static bundle (the one whose game page matched the repointed build) through the host's atomic deployment mechanism.
5. **Restore sitemap and feed.** Promote the previous `sitemap.xml` and `feed.xml`, or rebuild the portal from the previous catalog index and export. Do not hand-edit XML.
6. **Invalidate narrowly.** Purge only HTML routes, `/feed.xml`, `/sitemap.xml`, `<slug>/latest.json`, and catalog JSON. Do not purge immutable assets.
7. **Verify.** Check that the portal page returns 200 with the previous canonical and JSON-LD, the play `index.html` returns 200, `latest.json` resolves to the previous hash, and the sitemap/feed do not list the failed release as live.
8. **Record.** Revert the queue/manifest status mutation to `approved` (not `published` for the current date), append a changelog entry titled `revert(<scope>): roll back <slug>`, and commit under the bot identity. Keep the failed run URL.
9. **Open follow-up.** Open an incident issue with the failed run, root cause, and a test that would have caught it. Do not re-publish the same game until the gate that missed it is updated.

## Verification commands (once hosting exists)

```bash
curl -sSI https://lumenarcade.example/games/<slug>/ | head -n 1
curl -sS  https://lumenarcade.example/games/<slug>/ | grep -E 'rel="canonical"|application/ld\+json'
curl -sSI https://play.lumenarcade.example/<slug>/latest.json | head -n 1
curl -sS  https://play.lumenarcade.example/<slug>/latest.json
```

Record the actual outputs in the incident issue. Do not mark the rollback complete until each check passes.

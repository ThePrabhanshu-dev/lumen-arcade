# Runbook: DMCA and safety takedown

Use this when a rights holder sends a notice, or content is reported for hate imagery, sexualisation of minors, graphic gore, or another legal/safety violation. The public contact and process are on `/dmca/`.

## Intake

1. Log the notice in the private takedown register: date received, sender, claimant capacity, work identified, URL(s), signature, good-faith and accuracy statements. Do not publish personal contact details.
2. Acknowledge receipt within 2 business days (target 24 hours for safety reports).
3. For safety violations involving minors, remove first and review afterwards. Do not wait for a formal DMCA notice.

## Immediate containment (target: within 24 hours of a valid notice)

1. Set the game's queue status to `rejected` in `games/queue.yaml` and set `game.json` `status` to `unpublished`. Add a queue comment pointing to the register entry (not personal data).
2. Remove the game from the build-time catalog. For the portal route, add a host-level rule in `apps/portal/public/_redirects` or a `410 Gone` rule so `/games/<slug>/` stops resolving; see ADR-0002 for host-level redirects.
3. If the play origin must be blocked immediately and the static export cannot be rebuilt in time, add a CDN rule returning `410` for `/<slug>/*`. This is the only acceptable use of a wildcard block on immutable paths.
4. Rebuild and deploy the portal so sitemap, feed, category pages, search index, and JSON-LD no longer reference the game. Purge only HTML, feed, sitemap, and catalog JSON.
5. Verify the portal page no longer returns 200, the sitemap/feed omit the slug, and the play path returns the intended 410.

## Counter-notice and restoration

- Only the administrator role may approve restoration. Restore by reversing the status changes, removing the redirect/410 rule, and rebuilding. Never restore a game that is the subject of an open safety or legal hold.
- Retain the takedown record, the removed manifest, and the build hash for the retention period defined by counsel. Do not keep removed media in the public bucket.
- Update `CHANGELOG.md` with `chore(catalog): remove <slug> after takedown` without personal details.

## Children and safety

- Reports of sexual content involving minors go to the safety lead and legal counsel immediately; do not download or redistribute the material. Follow applicable mandatory reporting law.
- Do not add behavioural tracking or targeted advertising to a game flagged as child-directed.

## Post-incident

Add a regression check to the content checklist or blocklist if the issue was a screening miss. Record the outcome in the register and link the incident issue.

# Runbook: release the portal and play host

The portal lives in `ThePrabhanshu-dev/lumen-arcade` and the play host files live in `ThePrabhanshu-dev/lumen-arcade-play`. The play host must have the game bundles for the current `main` commit before the Pages workflow deploys the portal.

## Automatic rebuild

`.github/workflows/build-play.yml` in `lumen-arcade-play` runs on a schedule every 15 minutes (UTC). Each run reads the latest commit SHA of `lumen-arcade` `main` and compares it with the `.source-sha` file in the play repository. When the SHA differs, the workflow rebuilds every game bundle, writes the new `.source-sha`, and pushes the bundles and marker to `main`. When the SHA matches, it exits without building.

The scheduled run is the automatic rebuild after `main` changes. GitHub schedules are best effort and can start late. For an immediate release, run the play build by hand.

## Manual release trigger

Run these commands in order. Step 1 publishes the game files. Step 3 deploys the portal after the game files exist.

```bash
# 1. Build and publish the play host files from lumen-arcade main.
gh workflow run build-play.yml --repo ThePrabhanshu-dev/lumen-arcade-play --ref main

# Optional: force a rebuild when .source-sha already matches lumen-arcade main.
gh workflow run build-play.yml --repo ThePrabhanshu-dev/lumen-arcade-play --ref main -f force=true

# 2. Wait for the play build to succeed. Record the run id from the list.
gh run list --repo ThePrabhanshu-dev/lumen-arcade-play --workflow build-play.yml --limit 1
gh run watch <run-id> --repo ThePrabhanshu-dev/lumen-arcade-play

# 3. Build and deploy the portal.
gh workflow run pages.yml --repo ThePrabhanshu-dev/lumen-arcade --ref main

# 4. Check that the Pages deploy succeeded.
gh run list --repo ThePrabhanshu-dev/lumen-arcade --workflow pages.yml --limit 1
gh run watch <run-id> --repo ThePrabhanshu-dev/lumen-arcade
```

You can also use the GitHub web UI: **Actions → Build play bundles → Run workflow** in `lumen-arcade-play`, then **Actions → Deploy portal to GitHub Pages → Run workflow** in `lumen-arcade`.

## What happens if the play host is behind

A push to `lumen-arcade` `main` starts the Pages workflow at once. The scheduled play build can run after it. Then `scripts/check-play-host.ts` finds missing game files and fails the Pages build job, so the previous portal stays live.

Do not bypass the check. Wait for the play build to finish, then re-run the Pages workflow with step 3 above.

If the play build fails, fix the failure in `lumen-arcade`, push to `main`, and run step 1 again. Check the play build log before you deploy the portal.

## Verification

- `build-play.yml` run is green and `lumen-arcade-play` `main` has a new commit (or the same bundles when nothing changed).
- The `.source-sha` file in `lumen-arcade-play` equals `git rev-parse main` in `lumen-arcade`.
- The `pages.yml` run is green, including the step **Check every game file exists on the play host**.
- The live site at `https://theprabhanshu-dev.github.io/lumen-arcade/` opens a game and the game loads.

## Notes

- GitHub disables scheduled workflows in a public repository after 60 days without repository activity. If the schedule stops, open the workflow in the GitHub UI and enable it, or use the manual trigger above.
- The play build uses the `lumen-arcade` `main` commit SHA for the source archive, so the bundles match the recorded `.source-sha`.
- Repository variables `LUMEN_PLAY_ORIGIN` and `LUMEN_PLAY_BASE_URL` in `lumen-arcade` point the portal to the play host.

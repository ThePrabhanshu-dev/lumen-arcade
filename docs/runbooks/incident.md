# Runbook: incident response

## Severity

- **SEV1:** portal or play origin down; malicious content live; security breach or data exposure; scores/leaderboards compromised.
- **SEV2:** a published game is unplayable for a large share of users; daily publish failed or published the wrong game; CSP/headers broken.
- **SEV3:** single-device rendering defect, non-blocking accessibility regression, failed nightly audit.

## First 15 minutes

1. Pick an incident commander. Open an incident issue with severity, start time, and affected URLs.
2. Stop the bleeding with the smallest safe action: rollback (`rollback.md`), takedown (`takedown.md`), pause the `daily-publish` workflow, or disable the affected home-page link.
3. For suspected credential exposure, rotate the affected secret in the platform secret store first, then remove it from logs. Never paste secrets into the issue, Slack, or commit messages.
4. Post a short status: what is broken, who is affected, what users should do, next update time.
5. Preserve evidence: failed run URL, build hash, deploy ID, browser/version, screenshots, console output. Telemetry must not contain shader source, personal data, or tokens.

## Common failures

| Failure                            | First checks                                                                                                                                                    |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WebGL context lost on many devices | Browser/GPU matrix, shader compile errors, draw-call count, whether the recoverable overlay appears and context restores                                        |
| Game iframe blocked                | Portal CSP `frame-src` includes the play origin; play CSP `frame-ancestors` includes the portal origin; sandbox tokens match; no accidental same-origin hosting |
| Game page 404 after deploy         | Static export includes the game (re-run registry/catalog build), host redirect rule, trailing slash, immutable path hash matches manifest                       |
| Daily run selected nothing         | Queue status/publishAt timezone (Asia/Kolkata), already published today, or run delayed past the next day; check notify output                                  |
| Post-deploy verification failed    | Run `rollback.md`; do not retry the same publish until the root cause is known                                                                                  |

## Communication

- SEV1/SEV2: update every 30 minutes until mitigated, then daily until closed.
- Publish a plain status note on the portal or status page when real hosting exists. Do not use fake countdowns, fake scarcity, or blame individuals.
- Notify affected users and authorities where GDPR or India's DPDP Act requires it.

## After the incident

- Postmortem within 5 business days: timeline (UTC and IST), impact, contributing factors, what went well, and corrective actions with owner and due date.
- Add an automated test or gate for every actionable cause. Keep the incident issue open until corrective actions are merged.
- Update this runbook, `rollback.md`, `takedown.md`, or `KNOWN_GAPS.md` as needed.

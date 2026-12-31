import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

import { selectNextGame, type GameManifest } from '@lumen/catalog';
import { loadManifests } from '@lumen/catalog/node';

import {
  ARTIFACTS_ROOT,
  GAMES_ROOT,
  ROOT,
  flag,
  option,
  readJson,
  readQueueYaml,
} from './lib/project';
import {
  PublishRolledBackError,
  stagePublish,
  type PublishFaultPoint,
} from './lib/publish-adapter';

function run(label: string, command: string, args: string[]): boolean {
  console.log(`\n[${label}] ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd: ROOT, stdio: 'inherit', env: process.env });
  if (result.status !== 0) {
    console.error(`[${label}] failed with exit code ${result.status ?? 'unknown'}.`);
    return false;
  }
  return true;
}

/**
 * Daily publishing orchestrator.
 * Steps 1-4 (select, validate, originality, shader check) run read-only in every mode.
 * Build, test, and publish steps after human approval are gated; see docs/runbooks/publishing.md.
 */
async function main(): Promise<void> {
  const dryRun = flag('dry-run');
  const slugArg = option('slug');
  const queue = await readQueueYaml();
  const manifests = await loadManifests(GAMES_ROOT);
  let selectedSlug: string | null = null;

  if (slugArg) {
    const entry = queue.entries.find((item) => item.slug === slugArg && item.status === 'approved');
    if (!entry) {
      console.error(`[select] ${slugArg} is not an approved queue entry.`);
      process.exitCode = 1;
      return;
    }
    selectedSlug = entry.slug;
    console.log(`[select] manual dispatch selected ${entry.slug}.`);
  } else {
    const selection = selectNextGame(queue, manifests, new Date());
    console.log(`[select] ${selection.reason}`);
    if (!selection.entry) {
      // Nothing due is a successful, alert-only outcome. It must never publish twice.
      process.env.LUMEN_NOTIFY_STATUS = selection.alreadyPublishedToday
        ? 'already-published'
        : 'nothing-due';
      if (!dryRun) run('notify', 'corepack', ['pnpm', 'exec', 'tsx', 'scripts/notify.ts']);
      return;
    }
    selectedSlug = selection.entry.slug;
    console.log(`[select] ${selectedSlug}`);
  }

  const scriptArgs = ['pnpm', 'exec', 'tsx', 'scripts'];
  if (
    !run('step 2 validate', 'corepack', [
      ...scriptArgs,
      'validate-games.ts',
      `--slug=${selectedSlug}`,
    ])
  ) {
    process.exitCode = 1;
    return;
  }
  if (
    !run('step 3 originality', 'corepack', [
      ...scriptArgs,
      'originality-gate.ts',
      `--slug=${selectedSlug}`,
    ])
  ) {
    process.exitCode = 1;
    return;
  }
  if (
    !run('step 4 shaders', 'corepack', [
      ...scriptArgs,
      'check-shaders.ts',
      `--slug=${selectedSlug}`,
    ])
  ) {
    process.exitCode = 1;
    return;
  }

  if (dryRun) {
    console.log('\n[dry-run] Steps 1-4 passed. Steps 5-11 were not executed.');
    return;
  }

  // Human approval mode is ON by default for the first 60 days.
  const humanApproval = process.env.LUMEN_HUMAN_APPROVAL !== 'false';
  if (humanApproval && !flag('approved')) {
    console.log(
      '\n[approval] Human approval mode is on. Steps 1-4 passed and the run is waiting for a publisher to approve it.',
    );
    return;
  }

  const gameSlug = selectedSlug;
  const gameFolder = join(ROOT, 'games', gameSlug);
  if (!run('step 5 build', 'corepack', ['pnpm', '--filter', `@lumen/game-${gameSlug}`, 'build'])) {
    process.exitCode = 1;
    return;
  }
  if (!run('step 6 tests', 'corepack', ['pnpm', '--filter', `@lumen/game-${gameSlug}`, 'test'])) {
    process.exitCode = 1;
    return;
  }
  if (
    !run('step 6 bundle audit', 'corepack', [
      'pnpm',
      'exec',
      'tsx',
      'scripts/audit-bundle.ts',
      `--slug=${gameSlug}`,
      '--update',
    ])
  ) {
    process.exitCode = 1;
    return;
  }

  // Step 9: rebuild the portal with the updated manifest, then publish to the staging adapter.
  if (!run('step 9 portal build', 'corepack', ['pnpm', '--filter', '@lumen/portal', 'build'])) {
    process.exitCode = 1;
    return;
  }
  if (!run('step 9 portal headers', 'corepack', ['pnpm', 'headers'])) {
    process.exitCode = 1;
    return;
  }

  const manifest = await readJson<GameManifest>(join(gameFolder, 'game.json'));
  if (!manifest.audit.buildHash) {
    console.error(`[step 9 publish] ${gameSlug} has no audit.buildHash after the bundle audit.`);
    process.exitCode = 1;
    return;
  }
  const rawFaults = option('inject-failure') ?? process.env.LUMEN_INJECT_FAILURE;
  const faults = rawFaults
    ? (rawFaults
        .split(',')
        .map((point) => point.trim())
        .filter(Boolean) as PublishFaultPoint[])
    : undefined;
  const stagingRoot = process.env.LUMEN_STAGING_PUBLISH_ROOT ?? join(ARTIFACTS_ROOT, 'staging');
  const portalBaseUrl = process.env.LUMEN_STAGING_PORTAL_URL;
  const playBaseUrl = process.env.LUMEN_STAGING_PLAY_URL;

  try {
    console.log(`\n[step 9 publish] staging root: ${stagingRoot}`);
    const result = await stagePublish({
      root: stagingRoot,
      slug: gameSlug,
      engineVersion: process.env.LUMEN_ENGINE_VERSION ?? '0.1.0',
      buildHash: manifest.audit.buildHash,
      gameDist: join(gameFolder, 'dist'),
      portalOut: join(ROOT, 'apps/portal/out'),
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://lumenarcade.example',
      ...(portalBaseUrl ? { portalBaseUrl } : {}),
      ...(playBaseUrl ? { playBaseUrl } : {}),
      ...(faults ? { faults } : {}),
    });
    console.log(
      `[step 9 publish] staged ${result.slug}@${result.buildHash} as ${result.releaseId} (${result.verification}).`,
    );
    console.log(
      `[step 10 record] Staging publish history written to ${join(stagingRoot, 'publish-history.json')}. Queue and manifest statuses stay unchanged in staging; production recording is still tracked in KNOWN_GAPS.md (PIPE-1).`,
    );
    process.env.LUMEN_NOTIFY_STATUS = 'staging-published';
    run('notify', 'corepack', ['pnpm', 'exec', 'tsx', 'scripts/notify.ts']);
  } catch (error) {
    if (error instanceof PublishRolledBackError) {
      console.error(`[step 9 publish] ${error.message}`);
      process.env.LUMEN_NOTIFY_STATUS = 'rolled-back';
    } else {
      console.error(
        `[step 9 publish] staging publish failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      process.env.LUMEN_NOTIFY_STATUS = 'stage-failed';
    }
    run('notify', 'corepack', ['pnpm', 'exec', 'tsx', 'scripts/notify.ts']);
    process.exitCode = 1;
  }
}

await main();

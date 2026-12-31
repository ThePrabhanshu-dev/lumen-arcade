import { join } from 'node:path';

import type { GameManifest } from '@lumen/catalog';

import { ARTIFACTS_ROOT, GAMES_ROOT, ROOT, option, readJson } from './lib/project';
import {
  PUBLISH_FAULT_POINTS,
  PublishRolledBackError,
  stagePublish,
  type PublishFaultPoint,
} from './lib/publish-adapter';

/**
 * Stage one built game and the current portal export into the staging area.
 *
 * Usage:
 *   tsx scripts/stage-publish.ts --slug=prism-tide [--root=artifacts/staging]
 *       [--inject-failure=after-manifest] [--portal-url=http://127.0.0.1:8788]
 *       [--play-url=http://127.0.0.1:8789]
 */
async function main(): Promise<void> {
  const slug = option('slug');
  if (!slug) {
    console.error('stage-publish: --slug=<slug> is required.');
    process.exitCode = 1;
    return;
  }
  const gameFolder = join(GAMES_ROOT, slug);
  let manifest: GameManifest;
  try {
    manifest = await readJson<GameManifest>(join(gameFolder, 'game.json'));
  } catch {
    console.error(`stage-publish: cannot read ${gameFolder}/game.json.`);
    process.exitCode = 1;
    return;
  }
  if (!manifest.audit.buildHash) {
    console.error(
      'stage-publish: manifest has no audit.buildHash. Build the game and run audit:bundles -- --update first.',
    );
    process.exitCode = 1;
    return;
  }
  const faultArg = option('inject-failure');
  if (faultArg && !PUBLISH_FAULT_POINTS.includes(faultArg as PublishFaultPoint)) {
    console.error(
      `stage-publish: --inject-failure must be one of ${PUBLISH_FAULT_POINTS.join(', ')}.`,
    );
    process.exitCode = 1;
    return;
  }
  const root =
    option('root') ?? process.env.LUMEN_STAGING_PUBLISH_ROOT ?? join(ARTIFACTS_ROOT, 'staging');
  const portalOut = option('portal-out') ?? join(ROOT, 'apps/portal/out');
  const portalBaseUrl = option('portal-url') ?? process.env.LUMEN_STAGING_PORTAL_URL;
  const playBaseUrl = option('play-url') ?? process.env.LUMEN_STAGING_PLAY_URL;
  const faults = faultArg ? [faultArg as PublishFaultPoint] : undefined;

  try {
    const result = await stagePublish({
      root,
      slug,
      engineVersion: process.env.LUMEN_ENGINE_VERSION ?? '0.1.0',
      buildHash: manifest.audit.buildHash,
      gameDist: join(gameFolder, 'dist'),
      portalOut,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://lumenarcade.example',
      ...(portalBaseUrl ? { portalBaseUrl } : {}),
      ...(playBaseUrl ? { playBaseUrl } : {}),
      ...(faults ? { faults } : {}),
    });
    console.log(JSON.stringify(result, null, 2));
    console.log(
      `\n[staging] published ${result.slug}@${result.buildHash} as ${result.releaseId}. Portal root: ${result.portalDirectory}. Play root: ${join(root, 'site', 'play')}.`,
    );
  } catch (error) {
    if (error instanceof PublishRolledBackError) {
      console.error(`\n[staging] ${error.message}`);
    } else {
      console.error(
        `\n[staging] publish failed before mutation: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    process.exitCode = 1;
  }
}

await main();

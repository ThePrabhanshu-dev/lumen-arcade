import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { cache } from 'react';

import { isPublished, type GameManifest } from '@lumen/catalog';
import { loadManifests } from '@lumen/catalog/node';

import { PLAY_BASE_URL, PLAY_ENGINE_VERSION } from './site';

function resolveGamesRoot(): string {
  const candidates = [
    process.env.LUMEN_GAMES_DIR,
    resolve(process.cwd(), '../../games'),
    resolve(process.cwd(), 'games'),
  ].filter((value): value is string => typeof value === 'string' && value.length > 0);
  const found = candidates.find((candidate) =>
    existsSync(join(candidate, 'orbit-garden', 'game.json')),
  );
  if (!found)
    throw new Error(`Could not find the games directory. Checked: ${candidates.join(', ')}`);
  return found;
}

/** Build-time catalog. The portal only lists games that are published and whose publishAt has passed. */
export const getPublishedGames = cache(async (): Promise<GameManifest[]> => {
  const manifests = await loadManifests(resolveGamesRoot());
  return manifests.filter(isPublished);
});

export async function getGame(slug: string): Promise<GameManifest | undefined> {
  return (await getPublishedGames()).find((game) => game.slug === slug);
}

export function playUrlFor(game: GameManifest, playBaseUrl: string = PLAY_BASE_URL): string {
  const buildHash = game.audit.buildHash ?? 'dev';
  const entry = game.entry.replace(/^\/+/, '');
  return `${playBaseUrl.replace(/\/$/, '')}/${game.slug}/${PLAY_ENGINE_VERSION}/${buildHash}/${entry}`;
}

/** Games that declare touch controls and a small portrait-friendly viewport. */
export function isMobilePlayable(game: GameManifest): boolean {
  return game.controls.touch && game.orientation !== 'landscape' && game.minViewport.width <= 420;
}

export function isBharatGame(game: GameManifest): boolean {
  return game.genre === 'bharat-games';
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));
}

export function rendererLabel(renderer: GameManifest['renderer']): string {
  switch (renderer) {
    case 'r3f':
      return 'three.js · React Three Fiber';
    case 'webgl2':
      return 'Raw WebGL2 · GLSL ES 3.00';
    case 'canvas2d':
      return 'Canvas 2D · HTML5';
    case 'webgpu-tsl':
      return 'WebGPU · TSL';
  }
}

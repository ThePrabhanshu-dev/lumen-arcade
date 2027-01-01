import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { simHashSpecification } from '@lumen/catalog';

import { DESI_GAMES } from '../lib/desi-catalog';
import { DESI_CONTENT } from '../lib/desi-content';
import { buildGameHelp } from '../lib/desi-help';
import { GAMES_ROOT, ROOT } from '../lib/project';

const ENGINE_COUNTS = {
  'tiger-goats': 5,
  mancala: 5,
  snakes: 5,
  morris: 4,
  race: 6,
  flick: 6,
  street: 16,
  word: 14,
  quiz: 14,
  festival: 12,
  memory: 12,
  numbers: 9,
} as const;

describe('Bharat Games collection', () => {
  it('has 108 unique Indian games across all twelve engines', () => {
    expect(DESI_GAMES).toHaveLength(108);
    expect(new Set(DESI_GAMES.map((game) => game.slug)).size).toBe(108);
    expect(new Set(DESI_GAMES.map((game) => game.title)).size).toBe(108);

    for (const [engine, count] of Object.entries(ENGINE_COUNTS)) {
      expect(DESI_GAMES.filter((game) => game.engine === engine)).toHaveLength(count);
    }

    for (const game of DESI_GAMES) {
      expect(game.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(game.title.length).toBeGreaterThan(2);
      expect(game.subtitle.length).toBeGreaterThan(5);
      expect(game.summary.length).toBeGreaterThan(30);
      expect(game.howTo.length).toBeGreaterThan(30);
      expect(game.difficulty).toBeGreaterThanOrEqual(1);
      expect(game.difficulty).toBeLessThanOrEqual(5);
      expect(game.tags).toContain('indian');
      expect(game.minutes).toBeGreaterThan(0);
    }
  });

  it('has complete quiz, language, chain, and memory content', () => {
    expect(Object.keys(DESI_CONTENT.languages)).toHaveLength(10);
    for (const language of Object.values(DESI_CONTENT.languages)) {
      expect(language.words.length).toBeGreaterThanOrEqual(20);
      expect(new Set(language.words.map((item) => item.word)).size).toBe(language.words.length);
      for (const word of language.words) {
        expect(word.roman.length).toBeGreaterThan(0);
        expect(word.meaning.length).toBeGreaterThan(0);
      }
    }

    expect(Object.keys(DESI_CONTENT.chains)).toHaveLength(2);
    for (const chain of Object.values(DESI_CONTENT.chains)) {
      expect(chain.length).toBeGreaterThanOrEqual(10);
      expect(new Set(chain).size).toBe(chain.length);
    }

    expect(Object.keys(DESI_CONTENT.quizzes)).toHaveLength(14);
    for (const questions of Object.values(DESI_CONTENT.quizzes)) {
      expect(questions).toHaveLength(10);
      for (const question of questions) {
        expect(question.options).toHaveLength(4);
        expect(new Set(question.options).size).toBe(4);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(4);
        expect(question.note.length).toBeGreaterThan(10);
      }
    }

    expect(Object.keys(DESI_CONTENT.memories)).toHaveLength(12);
    for (const pairs of Object.values(DESI_CONTENT.memories)) {
      expect(pairs).toHaveLength(8);
      expect(new Set(pairs.map((pair) => pair.label)).size).toBe(8);
    }
  });

  it('gives every game a four-part How to play panel', () => {
    for (const game of DESI_GAMES) {
      const help = buildGameHelp(game, DESI_CONTENT);
      for (const field of [help.goal, help.controls, help.scoring, help.ending]) {
        expect(field.length).toBeGreaterThan(20);
        expect(field).not.toMatch(/undefined|\[object Object\]/);
      }
      expect(help.goal).not.toEqual(game.howTo);
    }
  });

  it('has generated manifests, specs, docs, and thumbnails for each game', async () => {
    const publishTimes = new Set<string>();
    for (const game of DESI_GAMES) {
      const folder = join(GAMES_ROOT, game.slug);
      const manifest = JSON.parse(await readFile(join(folder, 'game.json'), 'utf8')) as {
        slug: string;
        title: string;
        status: string;
        genre: string;
        renderer: string;
        webgl2Required: boolean;
        originalityHash: string;
        publishAt: string;
        audit: { buildHash: string; bundleSizes: { initialGzipBytes: number } };
      };
      const spec = await readFile(join(folder, 'spec.yaml'), 'utf8');

      expect(manifest.slug).toBe(game.slug);
      expect(manifest.title).toBe(game.title);
      expect(manifest.status).toBe('published');
      expect(manifest.genre).toBe('bharat-games');
      expect(manifest.renderer).toBe('canvas2d');
      expect(manifest.webgl2Required).toBe(false);
      expect(manifest.audit.buildHash).toMatch(/^[a-f0-9]{12}$/);
      expect(manifest.audit.bundleSizes.initialGzipBytes).toBeGreaterThan(1000);
      expect(manifest.originalityHash).toBe(simHashSpecification(spec));
      expect(spec.toLowerCase()).toContain(game.title.toLowerCase());
      expect(spec).toContain('ads: false');
      publishTimes.add(manifest.publishAt);

      expect(existsSync(join(folder, 'README.md'))).toBe(true);
      expect(existsSync(join(folder, 'ASSETS-LICENSE.txt'))).toBe(true);
      for (const extension of ['avif', 'webp', 'jpg']) {
        expect(
          existsSync(join(ROOT, 'apps/portal/public/thumbs', `${game.slug}.${extension}`)),
        ).toBe(true);
      }
    }
    expect(publishTimes.size).toBe(108);
  });
});

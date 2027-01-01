import { test, type Page } from '@playwright/test';

import { DESI_GAMES, type DesiEngine } from '../scripts/lib/desi-catalog';
import { DESI_PLAYERS, expectFinish, installRandomSeed, startGame } from './desi-games-driver';

async function runEngine(page: Page, engine: DesiEngine) {
  const games = DESI_GAMES.filter((game) => game.engine === engine);
  for (const game of games) {
    await test.step(`${game.title} (${game.slug})`, async () => {
      await startGame(page, game.slug);
      await DESI_PLAYERS[engine](page, game);
      await expectFinish(page);
    });
  }
}

test.describe('Bharat Games deep gameplay', () => {
  test.beforeEach(async ({ page, browserName }) => {
    test.skip(
      browserName !== 'chromium',
      'Deep gameplay checks run in Chromium; the portal suite covers all browsers.',
    );
    test.setTimeout(300_000);
    await page.clock.install();
    await page.addInitScript(installRandomSeed);
  });

  test('tiger-goats: place goats and get caught', async ({ page }) => {
    await runEngine(page, 'tiger-goats');
  });

  test('mancala: sow a pit and reach the timer', async ({ page }) => {
    await runEngine(page, 'mancala');
  });

  test('snakes: roll the die and reach the goal', async ({ page }) => {
    await runEngine(page, 'snakes');
  });

  test('morris: place, move, and finish the board', async ({ page }) => {
    await runEngine(page, 'morris');
  });

  test('race: roll the die and reach home', async ({ page }) => {
    await runEngine(page, 'race');
  });

  test('flick: shoot and finish the round', async ({ page }) => {
    await runEngine(page, 'flick');
  });

  test('street: play each variant and end the round', async ({ page }) => {
    await runEngine(page, 'street');
  });

  test('word: answer correctly and lose three lives', async ({ page }) => {
    await runEngine(page, 'word');
  });

  test('quiz: answer one question and lose three lives', async ({ page }) => {
    await runEngine(page, 'quiz');
  });

  test('festival: catch, copy, keep the beat, and stop the pot', async ({ page }) => {
    await runEngine(page, 'festival');
  });

  test('memory: match every pair', async ({ page }) => {
    await runEngine(page, 'memory');
  });

  test('numbers: answer all eight questions', async ({ page }) => {
    await runEngine(page, 'numbers');
  });
});

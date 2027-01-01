import { test, type Page } from '@playwright/test';

import { DESI_GAMES, type DesiEngine } from '../scripts/lib/desi-catalog';
import { DESI_PLAYERS, expectFinish, installRandomSeed, startTouchGame } from './desi-games-driver';

async function runEngine(page: Page, engine: DesiEngine) {
  const games = DESI_GAMES.filter((game) => game.engine === engine);
  for (const game of games) {
    await test.step(`${game.title} (${game.slug})`, async () => {
      await startTouchGame(page, game.slug);
      await DESI_PLAYERS[engine](page, game);
      await expectFinish(page);
    });
  }
}

test.describe('Bharat Games mobile touch gameplay', () => {
  test.beforeEach(async ({ page }) => {
    test.setTimeout(300_000);
    await page.clock.install();
    await page.addInitScript(installRandomSeed);
  });

  test('tiger-goats: tap goats and get caught', async ({ page }) => {
    await runEngine(page, 'tiger-goats');
  });

  test('mancala: tap a pit and reach the timer', async ({ page }) => {
    await runEngine(page, 'mancala');
  });

  test('snakes: tap roll and reach the goal', async ({ page }) => {
    await runEngine(page, 'snakes');
  });

  test('morris: tap to place, move, and finish the board', async ({ page }) => {
    await runEngine(page, 'morris');
  });

  test('race: tap roll and reach home', async ({ page }) => {
    await runEngine(page, 'race');
  });

  test('flick: touch drag to shoot and finish the round', async ({ page }) => {
    await runEngine(page, 'flick');
  });

  test('street: tap and touch drag each variant and end the round', async ({ page }) => {
    await runEngine(page, 'street');
  });

  test('word: tap the right answer and lose three lives', async ({ page }) => {
    await runEngine(page, 'word');
  });

  test('quiz: tap one answer and lose three lives', async ({ page }) => {
    await runEngine(page, 'quiz');
  });

  test('festival: tap and touch drag through catch, pattern, rhythm, and pot', async ({ page }) => {
    await runEngine(page, 'festival');
  });

  test('memory: tap every pair', async ({ page }) => {
    await runEngine(page, 'memory');
  });

  test('numbers: tap all eight answers', async ({ page }) => {
    await runEngine(page, 'numbers');
  });
});

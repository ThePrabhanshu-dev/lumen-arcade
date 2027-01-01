import { expect, test, type Page } from '@playwright/test';

import { DESI_GAMES, type DesiEngine } from '../scripts/lib/desi-catalog';
import {
  gameUrl,
  DESI_PLAYERS,
  expectFinish,
  installRandomSeed,
  startTouchGame,
} from './desi-games-driver';

const ENGINE_SAMPLES = [
  'aadu-puli-attam',
  'pallanguzhi',
  'moksha-patam',
  'navakankari',
  'pachisi',
  'carrom',
  'kabaddi-raid',
  'akshar-hindi',
  'quiz-states-capitals',
  'diya-lights',
  'memory-festivals',
  'bazaar-hisaab',
];

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const sizes = await page.evaluate(() => ({
    pageWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    viewportWidth: window.innerWidth,
  }));
  expect(sizes.pageWidth, `${label} horizontal overflow`).toBeLessThanOrEqual(
    sizes.viewportWidth + 1,
  );
}

async function expectTouchTargets(page: Page, label: string) {
  const tooSmall = await page
    .locator(
      '.hud button, #stage .btn, #stage .choice-btn, #stage .memory-card, #stage .hop-sq, #stage .stone-btn, #stage .pattern-cell, #stage .tg-point, #stage .pit',
    )
    .evaluateAll((nodes) =>
      nodes
        .filter((node) => {
          const rect = node.getBoundingClientRect();
          const style = window.getComputedStyle(node);
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            rect.width > 0 &&
            rect.height > 0 &&
            (rect.width < 43.5 || rect.height < 43.5)
          );
        })
        .map((node) => {
          const rect = node.getBoundingClientRect();
          return `${node.id || node.className}: ${Math.round(rect.width)}x${Math.round(rect.height)}`;
        }),
    );
  expect(tooSmall, `${label} small touch targets`).toEqual([]);
}

async function runEngine(page: Page, engine: DesiEngine) {
  const games = DESI_GAMES.filter((game) => game.engine === engine);
  for (const game of games) {
    await test.step(`${game.title} (${game.slug})`, async () => {
      await startTouchGame(page, game.slug);
      await expectNoHorizontalOverflow(page, `${game.slug} phone`);
      await expectTouchTargets(page, `${game.slug} phone`);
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

  test('all games fit a 360x640 phone at 130% text with 44px controls', async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 360, height: 640 });
    for (const game of DESI_GAMES) {
      await test.step(`${game.title} (${game.slug})`, async () => {
        await page.goto(gameUrl(game.slug));
        await page.evaluate(() =>
          window.localStorage.setItem(
            'lumen:desi:prefs',
            JSON.stringify({ text: 3, contrast: false }),
          ),
        );
        await page.reload();
        await page.getByRole('button', { name: 'Start game' }).tap();
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
        await expect(page.locator('html')).toHaveClass(/desi-text-xlarge/);
        await expectNoHorizontalOverflow(page, `${game.slug} 360px 130%`);
        await expectTouchTargets(page, `${game.slug} 360px 130%`);
      });
    }
    await page.evaluate(() => window.localStorage.removeItem('lumen:desi:prefs'));
  });

  test('each engine fits a small landscape phone at 130% text', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 740, height: 360 });
    for (const slug of ENGINE_SAMPLES) {
      await test.step(slug, async () => {
        await page.goto(gameUrl(slug));
        await page.evaluate(() =>
          window.localStorage.setItem(
            'lumen:desi:prefs',
            JSON.stringify({ text: 3, contrast: false }),
          ),
        );
        await page.reload();
        await page.getByRole('button', { name: 'Start game' }).tap();
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
        await expectNoHorizontalOverflow(page, `${slug} landscape 130%`);
        await expectTouchTargets(page, `${slug} landscape 130%`);
      });
    }
    await page.evaluate(() => window.localStorage.removeItem('lumen:desi:prefs'));
  });
});

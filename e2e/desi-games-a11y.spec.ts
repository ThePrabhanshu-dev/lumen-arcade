import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { DESI_GAMES, type DesiEngine } from '../scripts/lib/desi-catalog';
import { gameUrl } from './desi-games-driver';

function blockers(results: Awaited<ReturnType<AxeBuilder['analyze']>>) {
  return results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map(
      (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(', ')}`,
    );
}

async function expectNoBlockers(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(blockers(results), `axe violations on ${label}`).toEqual([]);
}

const ENGINES: DesiEngine[] = [
  'tiger-goats',
  'mancala',
  'snakes',
  'morris',
  'race',
  'flick',
  'street',
  'word',
  'quiz',
  'festival',
  'memory',
  'numbers',
];

const ENGINE_SAMPLES = ENGINES.map((engine) => {
  const game = DESI_GAMES.find((entry) => entry.engine === engine);
  if (!game) throw new Error(`No game found for engine ${engine}`);
  return game;
});

test.describe('Bharat Games accessibility', () => {
  test('every game is keyboard operable and has no serious axe violations', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'The full 108-game sweep runs in Chromium; per-engine checks run in every browser.',
    );
    test.setTimeout(300_000);
    for (const game of DESI_GAMES) {
      await test.step(game.title, async () => {
        await page.goto(gameUrl(game.slug));
        const start = page.getByRole('button', { name: 'Start game' });
        await expect(start).toBeVisible();
        await expect(start).toBeFocused();
        await expectNoBlockers(page, `${game.slug} start`);
        await page.locator('#overlay').getByRole('button', { name: 'How to play' }).click();
        await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText('How to play');
        await expect(page.locator('.help-grid h3')).toHaveText([
          'Goal',
          'Controls',
          'Scoring',
          'Game over',
        ]);
        const helpTexts = await page.locator('.help-grid p').allTextContents();
        expect(helpTexts).toHaveLength(4);
        for (const helpText of helpTexts) expect(helpText.trim().length).toBeGreaterThan(10);
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText('Bharat Games');
        await expect(start).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
        await expectNoBlockers(page, `${game.slug} play`);
        await page.keyboard.press('p');
        await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText('Paused');
        await expect(page.locator('#overlay:not(.hidden) .btn-primary')).toBeFocused();
        await expectNoBlockers(page, `${game.slug} paused`);
        await page.keyboard.press('Escape');
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
      });
    }
  });

  test('each engine supports keyboard-only controls and in-game axe in every browser', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    for (const game of ENGINE_SAMPLES) {
      await test.step(game.title, async () => {
        await page.goto(gameUrl(game.slug));
        const start = page.getByRole('button', { name: 'Start game' });
        await expect(start).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
        await expectNoBlockers(page, `${game.slug} play`);
        await page.keyboard.press('p');
        await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText('Paused');
        await expect(page.locator('#overlay:not(.hidden) .btn-primary')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
        const mute = page.locator('#muteBtn');
        await expect(mute).toHaveAttribute('aria-pressed', 'false');
        await page.keyboard.press('m');
        await expect(mute).toHaveAttribute('aria-pressed', 'true');
        await page.keyboard.press('m');
        await expect(mute).toHaveAttribute('aria-pressed', 'false');
      });
    }
  });

  test('help panel pauses play, traps focus, closes with Escape, and passes axe', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto(gameUrl('carrom'));
    await page.evaluate(() => window.localStorage.removeItem('lumen:desi:prefs'));
    await page.reload();
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect(page.locator('#overlay')).toHaveClass(/hidden/);
    await page.locator('#helpBtn').click();
    await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText('How to play');
    await expect(page.locator('.help-grid h3')).toHaveText([
      'Goal',
      'Controls',
      'Scoring',
      'Game over',
    ]);
    await expectNoBlockers(page, 'carrom help panel');
    await page.keyboard.press('Escape');
    await expect(page.locator('#overlay')).toHaveClass(/hidden/);
    await page.keyboard.press('p');
    await expect(page.locator('#overlay:not(.hidden) .kicker')).toHaveText('Paused');
    await page.keyboard.press('Escape');
    await expect(page.locator('#overlay')).toHaveClass(/hidden/);
    await page.locator('#helpBtn').click();
    await expect(page.getByRole('button', { name: 'Back to game' })).toBeFocused();
    await page.getByRole('button', { name: 'Back to game' }).click();
    await expect(page.locator('#overlay')).toHaveClass(/hidden/);
  });

  test('high contrast recolours canvas artwork in every canvas engine', async ({ page }) => {
    test.setTimeout(120_000);
    const canvasGames = [
      'carrom',
      'kancha',
      'ring-toss',
      'kabaddi-raid',
      'kho-kho-chase',
      'kite-flying',
      'diya-lights',
    ];
    for (const slug of canvasGames) {
      await test.step(slug, async () => {
        await page.goto(gameUrl(slug));
        await page.evaluate(() => window.localStorage.removeItem('lumen:desi:prefs'));
        await page.reload();
        await page.getByRole('button', { name: 'Start game' }).click();
        await expect(page.locator('#overlay')).toHaveClass(/hidden/);
        await page.locator('#contrastBtn').click();
        await expect(page.locator('#contrastBtn')).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('#gameCanvas')).toBeVisible();
        await page.waitForTimeout(300);
        const result = await page.evaluate(() => {
          const canvas = document.querySelector('#gameCanvas');
          if (!(canvas instanceof HTMLCanvasElement)) return { ratio: 0, palette: 0, total: 0 };
          const data = canvas
            .getContext('2d')
            ?.getImageData(0, 0, canvas.width, canvas.height).data;
          if (!data) return { ratio: 0, palette: 0, total: 0 };
          let palette = 0;
          let total = 0;
          for (let i = 0; i < data.length; i += 4) {
            total += 1;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            if (
              (r === 0 && g === 0 && b === 0) ||
              (r === 255 && g === 255 && b === 255) ||
              (r === 255 && g === 212 && b === 0) ||
              (r === 79 && g === 195 && b === 255) ||
              (r === 255 && g === 176 && b === 0)
            ) {
              palette += 1;
            }
          }
          return { ratio: palette / Math.max(1, total), palette, total };
        });
        expect(result.ratio, `${slug} high contrast canvas palette`).toBeGreaterThan(0.5);
      });
    }
  });

  test('difficulty cycles, persists, and is hidden on games without a computer opponent', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.goto(gameUrl('navakankari'));
    await page.evaluate(() => window.localStorage.removeItem('lumen:desi:prefs'));
    await page.reload();
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect(page.locator('#overlay')).toHaveClass(/hidden/);
    const level = page.locator('#levelBtn');
    await expect(level).toBeVisible();
    await expect(level).toHaveText('Level: Normal');
    await level.click();
    await expect(level).toHaveText('Level: Hard');
    await level.click();
    await expect(level).toHaveText('Level: Easy');
    await page.reload();
    await page.getByRole('button', { name: 'Start game' }).click();
    await expect(level).toHaveText('Level: Easy');
    await level.click();
    await expect(level).toHaveText('Level: Normal');
    await page.goto(gameUrl('carrom'));
    await expect(page.locator('#levelBtn')).toBeHidden();
  });

  test('text size and high contrast preferences persist across reloads and games', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const first = ENGINE_SAMPLES[0];
    const second = ENGINE_SAMPLES[1];
    if (!first || !second) throw new Error('Missing engine sample');
    await page.goto(gameUrl(first.slug));
    await page.evaluate(() => window.localStorage.removeItem('lumen:desi:prefs'));
    await page.reload();
    const textSize = page.locator('#textSizeBtn');
    const contrast = page.locator('#contrastBtn');
    await expect(textSize).toHaveText('Text 100%');
    await expect(contrast).toHaveAttribute('aria-pressed', 'false');
    await textSize.focus();
    await page.keyboard.press('Enter');
    await expect(textSize).toHaveText('Text 115%');
    await expect(page.locator('html')).toHaveClass(/desi-text-large/);
    await contrast.focus();
    await page.keyboard.press('Enter');
    await expect(contrast).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveClass(/desi-contrast/);
    await expectNoBlockers(page, `${first.slug} high contrast`);
    await page.reload();
    await expect(textSize).toHaveText('Text 115%');
    await expect(contrast).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveClass(/desi-text-large/);
    await expect(page.locator('html')).toHaveClass(/desi-contrast/);
    await page.goto(gameUrl(second.slug));
    await expect(textSize).toHaveText('Text 115%');
    await expect(page.locator('html')).toHaveClass(/desi-contrast/);
    await textSize.focus();
    await page.keyboard.press('Enter');
    await expect(textSize).toHaveText('Text 130%');
    await expect(page.locator('html')).toHaveClass(/desi-text-xlarge/);
    await page.keyboard.press('Enter');
    await expect(textSize).toHaveText('Text 100%');
    await expect(page.locator('html')).not.toHaveClass(/desi-text-large|desi-text-xlarge/);
    await contrast.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).not.toHaveClass(/desi-contrast/);
  });
});

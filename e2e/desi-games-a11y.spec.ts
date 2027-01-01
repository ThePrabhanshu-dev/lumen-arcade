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

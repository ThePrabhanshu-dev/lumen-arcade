import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Lumen Arcade portal', () => {
  test('home, catalog, and game page defer the iframe until Play', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Play something');
    await expect(page.getByRole('link', { name: 'Open Carrom' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Mobile games.' })).toBeVisible();
    await expect(page.locator('#mobile-games .game-card')).toHaveCount(12);
    await expect(
      page.getByRole('heading', { name: 'Games from every corner of India.' }),
    ).toBeVisible();
    await expect(page.locator('#indian-games .game-card')).toHaveCount(12);

    await page.goto('/games/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Every game');
    await expect(page.locator('.game-card')).toHaveCount(111);

    await page
      .getByRole('link', { name: /Prism Tide/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/games\/prism-tide\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prism Tide');
    await expect(page.locator('iframe')).toHaveCount(0);

    const playButton = page.getByRole('button', { name: /Play Prism Tide/ });
    await expect(playButton).toBeVisible();
    await playButton.click();
    const frame = page.locator('iframe');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('title', 'Prism Tide game');
    await expect(frame).toHaveAttribute('loading', 'lazy');
    await expect(frame).toHaveAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups-to-escape-sandbox',
    );
    await expect(frame).toHaveAttribute('src', /\/prism-tide\/0\.1\.0\/[a-f0-9]+\/index\.html$/);

    const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLd).toContain('"@type":"VideoGame"');
    expect(jsonLd).toContain('"gamePlatform":"Web browser"');
    expect(jsonLd).not.toContain('aggregateRating');
  });

  test('search filters in the browser and shows an empty state', async ({ page }) => {
    await page.goto('/search/');
    await expect(page.locator('.search-client[data-hydrated="true"]')).toBeVisible();
    const input = page.getByLabel('Search the catalog');
    await input.fill('memory');
    expect(await page.locator('.search-result').count()).toBeGreaterThan(1);
    await expect(page.locator('.search-result', { hasText: 'Echo Bloom' })).toBeVisible();
    await input.fill('zzzz-no-such-game');
    await expect(page.getByRole('heading', { name: 'No games match that search.' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(page.locator('.search-result')).toHaveCount(111);
  });

  test('category route, about page, feed, sitemap, and robots are available', async ({
    request,
    page,
  }) => {
    await page.goto('/category/puzzle/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Puzzle games');
    expect(await page.locator('.game-card').count()).toBeGreaterThan(3);

    await page.goto('/about/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('small arcade');

    const feed = await request.get('/feed.xml');
    expect(feed.status()).toBe(200);
    expect(feed.headers()['content-type']).toContain('application/atom+xml');
    expect(await feed.text()).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('/games/orbit-garden/');

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Sitemap:');
  });

  test('unknown routes show the custom 404 page', async ({ page }) => {
    const response = await page.goto('/this-game-does-not-exist/');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'corner of the arcade is empty',
    );
    await expect(page.getByRole('link', { name: 'Browse all games' })).toBeVisible();
  });

  test('key portal pages have no serious or critical axe violations', async ({ page }) => {
    for (const path of [
      '/',
      '/games/',
      '/games/orbit-garden/',
      '/search/',
      '/about/',
      '/privacy/',
    ]) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).analyze();
      const blockers = results.violations.filter(
        (violation) => violation.impact === 'serious' || violation.impact === 'critical',
      );
      expect(blockers, `axe violations on ${path}`).toEqual([]);
    }
  });
});

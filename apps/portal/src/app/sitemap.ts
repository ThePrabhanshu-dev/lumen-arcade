import type { MetadataRoute } from 'next';

import { CATEGORIES } from '@lumen/catalog';

import { getPublishedGames } from '../lib/games';
import { absoluteUrl } from '../lib/site';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const games = await getPublishedGames();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/games/'), changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/new/'), changeFrequency: 'daily', priority: 0.8 },
    { url: absoluteUrl('/about/'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl('/privacy/'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/terms/'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/dmca/'), changeFrequency: 'yearly', priority: 0.2 },
  ];
  const usedCategories = CATEGORIES.filter((category) =>
    games.some((game) => game.category === category),
  );
  const categoryRoutes: MetadataRoute.Sitemap = usedCategories.map((category) => ({
    url: absoluteUrl(`/category/${category}/`),
    changeFrequency: 'weekly',
    priority: 0.6,
  }));
  const gameRoutes: MetadataRoute.Sitemap = games.map((game) => ({
    url: absoluteUrl(`/games/${game.slug}/`),
    lastModified: new Date(game.publishAt),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));
  return [...staticRoutes, ...categoryRoutes, ...gameRoutes];
}

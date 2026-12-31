import type { Metadata } from 'next';

import { SearchClient, type SearchGame } from '../../components/SearchClient';
import { getPublishedGames } from '../../lib/games';

export const metadata: Metadata = {
  title: 'Search games',
  description:
    'Search original Lumen Arcade browser games by title, category, tag, or description.',
  alternates: { canonical: '/search/' },
  robots: { index: false, follow: true },
};

export default async function SearchPage() {
  const games = await getPublishedGames();
  const searchable: SearchGame[] = games.map((game) => ({
    slug: game.slug,
    title: game.title,
    summary: game.summary,
    category: game.category,
    tags: [...game.tags],
    jpeg: game.thumbnail.jpeg,
    width: game.thumbnail.width,
    height: game.thumbnail.height,
    alt: game.thumbnail.alt,
  }));

  return (
    <div className="shell">
      <header className="page-head">
        <p className="eyebrow">Search</p>
        <h1>What do you want to play?</h1>
        <p>
          Search by title, category, tag, or a few words about the game. The search runs in your
          browser.
        </p>
      </header>
      <SearchClient games={searchable} />
    </div>
  );
}

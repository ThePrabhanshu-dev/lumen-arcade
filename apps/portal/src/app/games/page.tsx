import type { Metadata } from 'next';
import Link from 'next/link';

import { CATEGORIES, type Category } from '@lumen/catalog';

import { GameCard } from '../../components/GameCard';
import { getPublishedGames } from '../../lib/games';

export const metadata: Metadata = {
  title: 'All games',
  description:
    'Browse every original WebGL2 and three.js game on Lumen Arcade. Filter by category, open a game, and play without an install.',
  alternates: { canonical: '/games/' },
};

export default async function GamesPage() {
  const games = await getPublishedGames();
  const counts = new Map<Category, number>();
  for (const game of games) counts.set(game.category, (counts.get(game.category) ?? 0) + 1);

  return (
    <div className="shell">
      <header className="page-head">
        <p className="eyebrow">The whole arcade</p>
        <h1>Every game, one shelf.</h1>
        <p>
          Each title is a self-contained game with original art and code. Open one to see its
          controls, renderer, accessibility notes, and play frame.
        </p>
        <p className="page-head__count">
          {games.length} {games.length === 1 ? 'published game' : 'published games'}
        </p>
      </header>

      <section className="mt-8" aria-label="Filter by category">
        <ul className="category-rail">
          <li>
            <Link href="/games/" aria-current="page">
              All <small>{games.length}</small>
            </Link>
          </li>
          {CATEGORIES.filter((category) => counts.has(category)).map((category) => (
            <li key={category}>
              <Link href={`/category/${category}/`}>
                {category} <small>{counts.get(category)}</small>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-label="All published games">
        {games.length > 0 ? (
          <div className="game-grid">
            {games.map((game, index) => (
              <GameCard key={game.id} game={game} priority={index < 3} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>The shelf is being arranged.</h2>
            <p>No games are published yet. Check the new releases page soon.</p>
            <Link href="/new/" className="button button--primary">
              New releases
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

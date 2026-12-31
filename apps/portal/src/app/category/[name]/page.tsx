import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { CATEGORIES, type Category } from '@lumen/catalog';

import { GameCard } from '../../../components/GameCard';
import { getPublishedGames } from '../../../lib/games';

interface CategoryPageProps {
  params: Promise<{ name: string }>;
}

export const dynamicParams = false;

export function generateStaticParams(): { name: Category }[] {
  return CATEGORIES.map((name) => ({ name }));
}

function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { name } = await params;
  if (!isCategory(name)) return {};
  return {
    title: `${name[0]?.toUpperCase()}${name.slice(1)} games`,
    description: `Original ${name} games on Lumen Arcade. Play in your browser with no install and no account.`,
    alternates: { canonical: `/category/${name}/` },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { name } = await params;
  if (!isCategory(name)) notFound();
  const games = (await getPublishedGames()).filter((game) => game.category === name);
  const label = `${name[0]?.toUpperCase()}${name.slice(1)}`;

  return (
    <div className="shell">
      <header className="page-head">
        <p className="eyebrow">Category</p>
        <h1>{label} games.</h1>
        <p>
          {games.length > 0
            ? `${games.length} original ${name} ${games.length === 1 ? 'game' : 'games'}, each with a fast restart and a clear goal.`
            : `No ${name} games are published yet. The shelf is open for the next approved release.`}
        </p>
        <p className="mt-5">
          <Link href="/games/" className="text-link">
            Browse every category →
          </Link>
        </p>
      </header>

      <section className="section" aria-label={`${label} games`}>
        {games.length > 0 ? (
          <div className="game-grid">
            {games.map((game, index) => (
              <GameCard key={game.id} game={game} priority={index < 3} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Nothing in this category yet.</h2>
            <p>New games arrive at 08:00 India time when they pass the publishing gates.</p>
            <Link href="/new/" className="button button--primary">
              See new releases
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

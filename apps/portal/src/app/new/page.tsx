import type { Metadata } from 'next';

import { GameCard } from '../../components/GameCard';
import { formatDate, getPublishedGames } from '../../lib/games';

export const metadata: Metadata = {
  title: 'New releases',
  description:
    'The newest original games on Lumen Arcade, with one new release planned for every day at 08:00 India time.',
  alternates: { canonical: '/new/' },
};

export default async function NewPage() {
  const games = await getPublishedGames();
  const newest = games[0];

  return (
    <div className="shell">
      <header className="page-head">
        <p className="eyebrow">New releases</p>
        <h1>Fresh out of the pipeline.</h1>
        <p>
          Lumen Arcade publishes at most one game per day at 08:00 Asia/Kolkata. A game appears here
          only after its build, shader checks, accessibility audit, and page checks pass.
        </p>
        <p className="page-head__count">
          {newest ? `Latest release · ${formatDate(newest.publishAt)}` : 'No releases yet'}
        </p>
      </header>

      <section className="section" aria-label="Newest games first">
        {games.length > 0 ? (
          <div className="game-grid">
            {games.map((game, index) => (
              <GameCard key={game.id} game={game} priority={index < 3} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>The next release is brewing.</h2>
            <p>Come back after 08:00 India time to see what passed the gates.</p>
          </div>
        )}
      </section>
    </div>
  );
}

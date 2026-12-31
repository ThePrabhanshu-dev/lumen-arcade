import Link from 'next/link';

import { CATEGORIES, type Category } from '@lumen/catalog';

import { GameCard } from '../components/GameCard';
import { Thumbnail } from '../components/Thumbnail';
import { formatDate, getPublishedGames, isMobilePlayable, rendererLabel } from '../lib/games';

export const dynamic = 'force-static';

export default async function HomePage() {
  const games = await getPublishedGames();
  const featured = games.find((game) => game.featured) ?? games[0];
  const latest = games.slice(0, 3);
  const mobileGames = games.filter(isMobilePlayable);
  const counts = new Map<Category, number>();
  for (const game of games) counts.set(game.category, (counts.get(game.category) ?? 0) + 1);
  const activeCategories = CATEGORIES.filter((category) => counts.has(category));

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="shell hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">Original browser games · WebGL2 and three.js</p>
            <h1 id="hero-title">
              Play something <em>bright.</em>
            </h1>
            <p className="hero__lead">
              Tiny, original games you can open and play in seconds. No download, no account, no ads
              inside a run. Every frame is drawn live in your browser.
            </p>
            <div className="hero__actions">
              <Link href="/games/" className="button button--primary button--large">
                Browse the catalog <span aria-hidden="true">→</span>
              </Link>
              <Link href="/new/" className="button button--secondary button--large">
                See what is new
              </Link>
            </div>
            <ul className="hero__promise" aria-label="Player promises">
              <li>No install</li>
              <li>No account to play</li>
              <li>Best scores stay on your device</li>
            </ul>
          </div>

          {featured ? (
            <aside className="hero-feature" aria-label={`Featured game: ${featured.title}`}>
              <div className="hero-feature__art">
                <span className="hero-feature__today">Featured original</span>
                <Thumbnail
                  thumbnail={featured.thumbnail}
                  priority
                  sizes="(min-width: 960px) 44vw, 92vw"
                />
              </div>
              <div className="hero-feature__body">
                <div>
                  <h2>{featured.title}</h2>
                  <p>
                    {rendererLabel(featured.renderer)} · {formatDate(featured.publishAt)}
                  </p>
                </div>
                <span className="hero-feature__arrow" aria-hidden="true">
                  ↗
                </span>
              </div>
              <Link
                href={`/games/${featured.slug}/`}
                className="hero-feature__link"
                aria-label={`Open ${featured.title}`}
              />
            </aside>
          ) : null}
        </div>
      </section>

      <section className="shell section" aria-labelledby="fresh-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Fresh from the studio</p>
            <h2 id="fresh-title">Small worlds, built by hand.</h2>
          </div>
          <p>
            {games.length === 1 ? 'One playable original' : `${games.length} playable originals`} so
            far. The publishing pipeline is designed for one new game each day at 08:00 India time,
            and only ships games that pass every quality gate.
          </p>
        </div>
        <div className="game-grid">
          {latest.map((game, index) => (
            <GameCard key={game.id} game={game} priority={index === 0} />
          ))}
        </div>
        <p className="mt-8 text-right">
          <Link href="/games/" className="text-link">
            See every game →
          </Link>
        </p>
      </section>

      {mobileGames.length > 0 ? (
        <section id="mobile-games" className="shell section" aria-labelledby="mobile-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Play on your phone</p>
              <h2 id="mobile-title">Mobile games.</h2>
            </div>
            <p>
              Touch controls, a screen that fits small phones, and no app store install. Open a game
              and press Play on the small screen.
            </p>
          </div>
          <div className="game-grid">
            {mobileGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </section>
      ) : null}

      {activeCategories.length > 0 ? (
        <section className="shell section" aria-labelledby="categories-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Pick a mood</p>
              <h2 id="categories-title">Find your kind of play.</h2>
            </div>
            <p>Each category gathers compact games with a clear goal and a fast restart.</p>
          </div>
          <ul className="category-rail" aria-label="Game categories">
            {activeCategories.map((category) => (
              <li key={category}>
                <Link href={`/category/${category}/`}>
                  <span>{category}</span>
                  <small>{counts.get(category)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="shell section" aria-labelledby="principles-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">How Lumen plays</p>
            <h2 id="principles-title">Light to open. Fair to play.</h2>
          </div>
        </div>
        <div className="principle-grid">
          <article className="principle">
            <span className="principle__number">01</span>
            <h3>Play in three taps</h3>
            <p>
              Catalog pages stay small. The game bundle loads only after you press Play, and nothing
              asks you to sign in first.
            </p>
          </article>
          <article className="principle">
            <span className="principle__number">02</span>
            <h3>Made for the open web</h3>
            <p>
              Every game is an original WebGL2 or three.js build. No ports of commercial titles, no
              copied characters, no store install.
            </p>
          </article>
          <article className="principle">
            <span className="principle__number">03</span>
            <h3>No dark patterns</h3>
            <p>
              No real-money gambling, no loot boxes, no fake countdowns, and no ads inside gameplay.
              Pause and sound controls sit on every game.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}

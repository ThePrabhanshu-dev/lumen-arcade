import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { GamePanel } from '../../../components/GamePanel';
import {
  formatDate,
  getGame,
  getPublishedGames,
  isMobilePlayable,
  playUrlFor,
  rendererLabel,
} from '../../../lib/games';
import { PLAY_BASE_URL, PLAY_ORIGIN, SITE_NAME, SITE_URL, absoluteUrl } from '../../../lib/site';

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return (await getPublishedGames()).map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = await getGame(slug);
  if (!game) return {};
  const path = `/games/${game.slug}/`;
  const image = absoluteUrl(game.thumbnail.jpeg);
  return {
    title: game.title,
    description: game.summary,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: `${game.title} — ${game.subtitle}`,
      description: game.summary,
      url: path,
      images: [
        {
          url: image,
          width: game.thumbnail.width,
          height: game.thumbnail.height,
          alt: game.thumbnail.alt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${game.title} — ${game.subtitle}`,
      description: game.summary,
      images: [image],
    },
  };
}

function listControls(flags: {
  keyboard: boolean;
  pointer: boolean;
  touch: boolean;
  gamepad: boolean;
}): string[] {
  const result: string[] = [];
  if (flags.keyboard) result.push('Keyboard');
  if (flags.pointer) result.push('Mouse or pointer');
  if (flags.touch) result.push('Touch');
  if (flags.gamepad) result.push('Gamepad');
  return result;
}

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const game = await getGame(slug);
  if (!game) notFound();

  const path = `/games/${game.slug}/`;
  const playUrl = playUrlFor(game, PLAY_BASE_URL);
  const mobileReady = isMobilePlayable(game);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoGame',
    name: game.title,
    alternateName: game.subtitle,
    description: game.summary,
    url: absoluteUrl(path),
    image: absoluteUrl(game.thumbnail.jpeg),
    genre: game.genre,
    gamePlatform: 'Web browser',
    applicationCategory: 'Game',
    operatingSystem: 'Any current browser with WebGL2',
    datePublished: game.publishAt,
    contentRating: `${game.rating.minimumAge}+`,
    playMode: 'SinglePlayer',
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
    },
  };
  const controls = listControls(game.controls);

  return (
    <div className="shell">
      <script
        type="application/ld+json"
        // JSON.stringify escapes quotes in values; replace < to keep the script element closed safely.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/games/">Games</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/category/${game.category}/`}>{game.category}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{game.title}</span>
      </nav>

      <article>
        <header className="game-header">
          <div>
            <p className="eyebrow">
              {game.category} · Published {formatDate(game.publishAt)}
            </p>
            <h1>{game.title}</h1>
            <p className="game-header__subtitle">{game.subtitle}</p>
            <p className="game-header__summary">{game.summary}</p>
            <ul className="tag-row" aria-label="Tags">
              {game.tags.map((tag) => (
                <li key={tag}>#{tag}</li>
              ))}
            </ul>
          </div>
          <dl className="game-facts" aria-label="Game facts">
            <div>
              <dt>Renderer</dt>
              <dd>{rendererLabel(game.renderer)}</dd>
            </div>
            <div>
              <dt>Session</dt>
              <dd>About {game.estimatedSessionMinutes} min</dd>
            </div>
            <div>
              <dt>Difficulty</dt>
              <dd>
                <span aria-hidden="true">
                  {'●'.repeat(game.difficulty)}
                  {'○'.repeat(5 - game.difficulty)}
                </span>{' '}
                {game.difficulty} of 5
              </dd>
            </div>
            <div>
              <dt>Age rating</dt>
              <dd>{game.rating.minimumAge}+ self-declared</dd>
            </div>
          </dl>
        </header>

        <GamePanel slug={game.slug} title={game.title} playUrl={playUrl} playOrigin={PLAY_ORIGIN} />

        <section className="game-brief-grid" aria-label="About this game">
          <div className="brief-card">
            <h2>How to play</h2>
            <p>{game.controls.text}</p>
            <ul>
              {controls.map((control) => (
                <li key={control}>{control}</li>
              ))}
            </ul>
          </div>
          <div className="brief-card">
            <h2>Good to know</h2>
            <dl>
              <dt>Orientation</dt>
              <dd>{game.orientation}</dd>
              <dt>Smallest view</dt>
              <dd>
                {game.minViewport.width} × {game.minViewport.height} px
              </dd>
              <dt>WebGL2</dt>
              <dd>{game.webgl2Required ? 'Required' : 'Optional'}</dd>
              <dt>If WebGL2 is off</dt>
              <dd>{game.fallback}</dd>
              <dt>Phone play</dt>
              <dd>
                {mobileReady ? 'Mobile-ready · touch controls' : 'Desktop or gamepad recommended'}
              </dd>
              <dt>Code licence</dt>
              <dd>{game.license.spdx}</dd>
            </dl>
          </div>
          <div className="brief-card">
            <h2>Play fair and comfortably</h2>
            <p>
              Pause and sound controls are always in the game HUD. Menus use native buttons and work
              with a keyboard. The game pauses when you switch tabs or rotate your device.
            </p>
            <p>
              Best scores stay in this browser only. No account is needed, and there is no
              advertising or real-money mechanic inside gameplay.
            </p>
            <p>
              Prefer less motion? Background shader motion is reduced or frozen when your device
              asks for reduced motion.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}

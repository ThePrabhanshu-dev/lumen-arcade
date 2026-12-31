import Link from 'next/link';

import type { GameManifest } from '@lumen/catalog';
import { Pill } from '@lumen/ui';

import { formatDate, rendererLabel } from '../lib/games';
import { Thumbnail } from './Thumbnail';

export function GameCard({ game, priority = false }: { game: GameManifest; priority?: boolean }) {
  return (
    <article className="game-card">
      <Link href={`/games/${game.slug}/`} className="game-card__link">
        <div className="game-card__media">
          <Thumbnail thumbnail={game.thumbnail} priority={priority} />
          <span className="game-card__index" aria-hidden="true">
            {game.category}
          </span>
        </div>
        <div className="game-card__body">
          <div className="game-card__meta">
            <Pill tone="sun">{game.category}</Pill>
            <span>{rendererLabel(game.renderer)}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={game.publishAt}>{formatDate(game.publishAt)}</time>
          </div>
          <h3>{game.title}</h3>
          <p>{game.summary}</p>
          <span className="game-card__cta" aria-hidden="true">
            Open game <span>→</span>
          </span>
        </div>
      </Link>
    </article>
  );
}

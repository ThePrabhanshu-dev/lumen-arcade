'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

export interface SearchGame {
  slug: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  jpeg: string;
  width: number;
  height: number;
  alt: string;
}

export function SearchClient({ games }: { games: SearchGame[] }) {
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const hintId = useId();

  // Lets end-to-end tests wait for client hydration before typing into the controlled input.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.dataset.hydrated = 'true';
    return () => {
      delete root.dataset.hydrated;
    };
  }, []);

  const filtered = useMemo(() => {
    const terms = query
      .toLowerCase()
      .split(/\s+/)
      .map((term) => term.trim())
      .filter(Boolean);
    if (terms.length === 0) return games;
    return games.filter((game) => {
      const haystack =
        `${game.title} ${game.summary} ${game.category} ${game.tags.join(' ')}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [games, query]);

  return (
    <div ref={rootRef} className="search-client">
      <div className="search-box">
        <label htmlFor={inputId}>Search the catalog</label>
        <div className="search-box__row">
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try “memory”, “WebGL2”, or “relaxing”"
            autoComplete="off"
            aria-describedby={hintId}
          />
          {query ? (
            <button type="button" className="button button--ghost" onClick={() => setQuery('')}>
              Clear
            </button>
          ) : null}
        </div>
        <p id={hintId} className="search-box__hint" role="status" aria-live="polite">
          {filtered.length === games.length
            ? `${games.length} games in the catalog.`
            : `${filtered.length} of ${games.length} games match.`}
        </p>
      </div>

      {filtered.length > 0 ? (
        <ul className="search-results">
          {filtered.map((game) => (
            <li key={game.slug}>
              <Link href={`/games/${game.slug}/`} className="search-result">
                <span className="search-result__image">
                  <Image
                    src={game.jpeg}
                    alt={game.alt}
                    width={game.width}
                    height={game.height}
                    sizes="(min-width: 768px) 180px, 96px"
                    loading="lazy"
                  />
                </span>
                <span className="search-result__text">
                  <span className="search-result__category">{game.category}</span>
                  <strong>{game.title}</strong>
                  <span>{game.summary}</span>
                </span>
                <span className="search-result__arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <h2>No games match that search.</h2>
          <p>Try a shorter word, a category such as “puzzle”, or clear the search.</p>
          <button type="button" className="button button--primary" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}

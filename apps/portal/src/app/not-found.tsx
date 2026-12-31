import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="shell not-found">
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1>This corner of the arcade is empty.</h1>
      <p>
        The page may have moved, or the game is not published yet. Try the catalog and pick another
        world.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/games/" className="button button--primary button--large">
          Browse all games
        </Link>
        <Link href="/" className="button button--secondary button--large">
          Back home
        </Link>
      </div>
    </div>
  );
}

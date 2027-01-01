import Link from 'next/link';

import { BrandMark } from '@lumen/ui';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <BrandMark />
          <p>
            Original browser games, drawn live with WebGL2, three.js and HTML5 Canvas. Free to play,
            no account needed.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <Link href="/games/">All games</Link>
          <Link href="/new/">New releases</Link>
          <Link href="/#indian-games">Indian games</Link>
          <Link href="/#mobile-games">Mobile games</Link>
          <Link href="/search/">Search</Link>
        </nav>
        <nav aria-label="Legal and safety">
          <h2>Trust</h2>
          <Link href="/about/">About</Link>
          <Link href="/privacy/">Privacy</Link>
          <Link href="/terms/">Terms</Link>
          <Link href="/dmca/">DMCA and takedowns</Link>
        </nav>
        <div className="site-footer__note">
          <p>
            <strong>Play fair, stay safe.</strong> No real-money gambling, no loot boxes, and no ads
            during play.
          </p>
          <p className="site-footer__fine">
            © 2026 Lumen Arcade. Game code is MIT licensed unless noted.
          </p>
        </div>
      </div>
    </footer>
  );
}

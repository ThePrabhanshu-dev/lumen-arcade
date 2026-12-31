import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of service',
  description: 'The rules for using Lumen Arcade and playing its browser games.',
  alternates: { canonical: '/terms/' },
};

export default function TermsPage() {
  return (
    <article className="shell prose-page">
      <p className="eyebrow">Terms of service</p>
      <h1>Simple rules for a simple arcade.</h1>
      <p className="prose-page__lead">
        By using Lumen Arcade you agree to these terms. If you do not agree, please do not use the
        site.
      </p>

      <h2>Using the arcade</h2>
      <p>
        Lumen Arcade gives you a personal, non-exclusive, revocable licence to play its games in a
        browser for your own non-commercial enjoyment. You may not attack the site, bypass rate
        limits, submit manipulated scores, scrape it at a disruptive rate, or use it to break the
        law.
      </p>

      <h2>Games and scores</h2>
      <p>
        Games are provided for entertainment. Scores shown on a device are local bestscores and may
        be lost if you clear browser data. Leaderboard submissions may be rejected if they fail a
        fairness or plausibility check. We may reset a leaderboard to fix abuse, corruption, or a
        scoring defect.
      </p>

      <h2>No gambling or purchases</h2>
      <p>
        Lumen Arcade has no real-money gambling, no loot boxes, no sweepstakes, and no paid random
        items. Nothing in a game is a financial product or a promise of a prize. Any future optional
        purchase would be clearly labelled before checkout and would never be required to keep
        playing.
      </p>

      <h2>Content and ownership</h2>
      <p>
        Games, artwork, names, and site design are owned by Lumen Arcade or used under a licence
        recorded in the game manifest. Open-source code is used under the licences listed in the
        repository. You may not copy a game or its art into another product without permission.
        Copyright complaints follow our <Link href="/dmca/">DMCA and takedowns</Link> process.
      </p>

      <h2>Availability and changes</h2>
      <p>
        We may add, change, pause, or remove a game, and we may change these terms. The arcade is
        provided &ldquo;as is&rdquo; without a guarantee of uninterrupted availability. To the
        extent the law allows, we are not liable for indirect or consequential loss arising from use
        of the site.
      </p>

      <h2>Privacy</h2>
      <p>
        Our <Link href="/privacy/">Privacy policy</Link> explains what we store and how to make a
        request. It forms part of these terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms:{' '}
        <a href="mailto:hello@lumenarcade.example">hello@lumenarcade.example</a>.
      </p>

      <p className="prose-page__meta">Last reviewed: 31 December 2026</p>
    </article>
  );
}

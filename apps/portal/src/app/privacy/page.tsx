import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'What Lumen Arcade stores, what it never collects, and how to ask for deletion.',
  alternates: { canonical: '/privacy/' },
};

export default function PrivacyPage() {
  return (
    <article className="shell prose-page">
      <p className="eyebrow">Privacy</p>
      <h1>Play without a profile.</h1>
      <p className="prose-page__lead">
        You do not need an account to play. We collect the minimum needed to run the arcade, and we
        do not sell personal data.
      </p>

      <h2>What stays on your device</h2>
      <p>
        Best scores, the sound preference, the light or dark theme, and queued leaderboard
        submissions are kept in your browser&apos;s local storage. They are not sent to us unless
        you choose to submit a score to a leaderboard. Clearing site data removes them.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Optional analytics.</strong> If analytics is enabled for your region and you
          consent, we use a privacy-first, cookieless measurement tool to count page views and basic
          game events such as game start, game over, and session length. We do not send names, email
          addresses, precise location, or advertising identifiers. Do Not Track is honoured.
        </li>
        <li>
          <strong>Game diagnostics.</strong> A game can send a short event for a shader compile
          failure or a lost WebGL context. The event has a game slug, an error code, and technical
          counters. It never includes shader source or a stack trace.
        </li>
        <li>
          <strong>Server logs.</strong> Our hosting and content delivery providers keep standard
          request logs, including an IP address and user agent, for security and abuse prevention.
          Logs are kept for no more than 30 days unless needed for an active investigation.
        </li>
        <li>
          <strong>Leaderboards.</strong> If you choose to submit a score, we store the display name
          you enter, the score, the game, and a one-way hash of your IP address for rate limiting
          and fairness checks. Display names are filtered and limited to 16 characters.
        </li>
      </ul>

      <h2>Cookies and advertising</h2>
      <p>
        The portal loads no advertising cookies and no cross-site tracking pixels. If a single
        consent-gated analytics cookie is enabled in a future release, it will be set only after you
        accept it, and the same notice will be updated first. Games run on a separate origin, so
        their storage is isolated from the portal. We do not show behavioural advertising to users
        under 13 or on children-flagged traffic.
      </p>

      <h2>Your rights</h2>
      <p>
        Depending on where you live, you may have rights under the EU and UK GDPR, India&apos;s
        Digital Personal Data Protection Act, 2023, or local law to access, correct, or delete
        personal data, and to withdraw consent. To make a request, email{' '}
        <a href="mailto:privacy@lumenarcade.example">privacy@lumenarcade.example</a>. We respond
        within 30 days. We may need to ask one clarifying question to find leaderboard records,
        because we do not maintain player accounts.
      </p>

      <h2>Children</h2>
      <p>
        Lumen Arcade is a general-audience arcade. Games carry a self-declared age rating. We do not
        knowingly collect personal data from children under 13, do not run behavioural tracking on
        them, and do not target advertising to them. A parent or guardian can ask us to delete a
        leaderboard entry by contacting the privacy address above.
      </p>

      <h2>Retention</h2>
      <p>
        Leaderboard entries are kept while the leaderboard is active and deleted within 30 days of a
        valid request. Diagnostic events are aggregated and kept for 90 days. Hosting logs are kept
        for 30 days. Consent choices are kept until you clear them or withdraw consent.
      </p>

      <h2>Changes</h2>
      <p>
        If this policy changes in a way that affects what we collect, we will update this page and
        its review date before the change takes effect. See also our{' '}
        <Link href="/terms/">Terms of service</Link>.
      </p>

      <p className="prose-page__meta">Last reviewed: 31 December 2026</p>
    </article>
  );
}

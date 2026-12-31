import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About',
  description: 'How Lumen Arcade builds, checks, and publishes original browser games.',
  alternates: { canonical: '/about/' },
};

export default function AboutPage() {
  return (
    <article className="shell prose-page">
      <p className="eyebrow">About Lumen Arcade</p>
      <h1>A small arcade with a simple rule: play first.</h1>
      <p className="prose-page__lead">
        Lumen Arcade is a browser-only home for original games drawn with WebGL2, GLSL ES 3.00, and
        three.js. Open a page, press Play, and start. No install, no account, and no waiting through
        an advert.
      </p>

      <h2>What makes a Lumen game</h2>
      <p>
        Every title has to do one thing well. Each game is small enough to load in seconds, has a
        clear fail state, restarts in under two seconds, and saves your best score on your device. A
        new game can only enter the catalog after its specification, originality check, shader
        compile, build budget, tests, and accessibility audit pass.
      </p>
      <ul>
        <li>One self-contained bundle per game, served from a separate play origin.</li>
        <li>No copied commercial games, characters, logos, music, or trademarked names.</li>
        <li>No real-money gambling, loot boxes, sweepstakes, or in-game chat.</li>
        <li>No behavioural tracking of children and no targeted advertising.</li>
        <li>No fake countdowns, forced ads during play, or misleading download buttons.</li>
      </ul>

      <h2>How publishing works</h2>
      <p>
        Games wait in a reviewed queue. The daily pipeline selects at most one approved game for
        08:00 Asia/Kolkata, validates its manifest and shaders, checks that it is not a near-copy of
        an existing game, builds it, runs browser tests, and publishes only when every gate is
        green. During the launch period a human approves each release. If a check fails, nothing
        goes live.
      </p>

      <h2>Technology, briefly</h2>
      <p>
        The catalog is a statically exported Next.js application. Games are separate Vite and React
        19 applications loaded in a sandboxed frame only after you press Play. Most games render
        with three.js through React Three Fiber or with hand-written WebGL2 shaders. A game that
        needs WebGPU must keep a WebGL2 fallback; no game uses WebGPU without one.
      </p>

      <h2>Contact</h2>
      <p>
        Questions, accessibility reports, or a correction request? Write to{' '}
        <a href="mailto:hello@lumenarcade.example">hello@lumenarcade.example</a>. For copyright
        concerns, see the <Link href="/dmca/">DMCA and takedowns</Link> page.
      </p>

      <p className="prose-page__meta">Last reviewed: 31 December 2026</p>
    </article>
  );
}

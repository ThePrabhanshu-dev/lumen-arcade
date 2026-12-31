import type { Metadata } from 'next';

import { DMCA_AGENT_EMAIL } from '../../lib/site';

export const metadata: Metadata = {
  title: 'DMCA and takedowns',
  description: 'How to send a copyright takedown notice or counter-notice to Lumen Arcade.',
  alternates: { canonical: '/dmca/' },
};

export default function DmcaPage() {
  return (
    <article className="shell prose-page">
      <p className="eyebrow">Copyright and takedowns</p>
      <h1>Report a copyright problem.</h1>
      <p className="prose-page__lead">
        Lumen Arcade publishes original games and respects the rights of other creators. If you
        believe a page or game infringes your copyright, send a written notice to our designated
        agent.
      </p>

      <h2>Designated agent</h2>
      <p>
        <strong>Copyright Agent, Lumen Arcade</strong>
        <br />
        Email: <a href={`mailto:${DMCA_AGENT_EMAIL}`}>{DMCA_AGENT_EMAIL}</a>
        <br />
        Please use the subject line &ldquo;DMCA notice&rdquo;. We accept notices by email and will
        confirm receipt.
      </p>

      <h2>What a takedown notice must include</h2>
      <ul>
        <li>
          Your physical or electronic signature, and a statement that you are the owner or are
          authorised to act for the owner.
        </li>
        <li>Identification of the copyrighted work you say is infringed.</li>
        <li>
          The exact URL of each Lumen Arcade page or game you say is infringing, with enough detail
          for us to find it.
        </li>
        <li>Your name, mailing address, telephone number, and email address.</li>
        <li>
          A statement that you have a good-faith belief the use is not authorised by the owner, its
          agent, or the law.
        </li>
        <li>
          A statement, under penalty of perjury, that the information in your notice is accurate and
          that you are the owner or authorised to act for the owner.
        </li>
      </ul>

      <h2>What happens next</h2>
      <p>
        We aim to review complete notices within two business days. If a notice is valid, we remove
        or disable the identified material, notify the game author, and record the action. We may
        forward the notice to the author so they can respond. We may also restrict access to the
        game while a dispute is reviewed.
      </p>

      <h2>Counter-notice</h2>
      <p>
        If your material was removed by mistake or misidentification, you may send a counter-notice
        to the same agent. Include your signature, identification of the removed material and its
        former URL, your contact details, a statement under penalty of perjury that you have a
        good-faith belief the material was removed by mistake or misidentification, and a statement
        that you consent to the jurisdiction of the appropriate court. We may restore the material
        after 10 to 14 business days unless the original claimant tells us they have started legal
        action.
      </p>

      <h2>Repeat infringement</h2>
      <p>
        We disable or remove games from authors who repeatedly post infringing material, and we may
        reject future submissions from them.
      </p>

      <h2>Other complaints</h2>
      <p>
        For trademark, privacy, or content-safety concerns, email{' '}
        <a href="mailto:hello@lumenarcade.example">hello@lumenarcade.example</a>. Do not use the
        DMCA address for general support.
      </p>

      <p className="prose-page__meta">
        Last reviewed: 31 December 2026 · Agent contact can be changed with the
        NEXT_PUBLIC_DMCA_AGENT_EMAIL setting.
      </p>
    </article>
  );
}

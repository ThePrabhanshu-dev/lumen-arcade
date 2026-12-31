import { redirect } from 'next/navigation';

import { getAdminSession } from '../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getAdminSession()) redirect('/');
  const { error } = await searchParams;
  return (
    <>
      <header className="admin-header">
        <div>
          <p className="admin-kicker">Lumen Arcade</p>
          <h1>Publishing console sign in</h1>
        </div>
      </header>
      <section className="admin-card">
        <h2>Restricted access</h2>
        <p className="admin-muted">
          This console is private. Until the OpenID Connect passkey and magic-link provider is
          connected, access uses a single server-side operator token. The token is never stored in
          the browser; only a signed, HTTP-only session cookie is set after a successful sign in.
        </p>
        {error ? (
          <p className="admin-error" role="alert">
            Sign in failed. Check the operator token and server configuration.
          </p>
        ) : null}
        <form className="admin-form" action="/api/auth/login" method="post">
          <label htmlFor="token">Operator access token</label>
          <input id="token" name="token" type="password" autoComplete="current-password" required />
          <button className="admin-button" type="submit">
            Sign in
          </button>
        </form>
      </section>
    </>
  );
}

import { redirect } from 'next/navigation';

import { getAdminSession } from '../lib/auth';
import { loadAuditRecords, loadQueueRows } from '../lib/data';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const session = await getAdminSession();
  if (!session) redirect('/login');
  const [queue, audit] = await Promise.all([loadQueueRows(), loadAuditRecords()]);
  const expires = new Date(session.expiresAt * 1000).toUTCString();

  return (
    <>
      <header className="admin-header">
        <div>
          <p className="admin-kicker">Lumen Arcade · internal</p>
          <h1>Publishing console</h1>
        </div>
        <div>
          <span className="admin-pill">{session.role}</span>{' '}
          <span className="admin-muted">Session ends {expires}</span>
          <form
            action="/api/auth/logout"
            method="post"
            style={{ display: 'inline', marginInlineStart: '0.75rem' }}
          >
            <button className="admin-button" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </header>

      <section className="admin-card" aria-labelledby="queue-heading">
        <h2 id="queue-heading">Publication queue</h2>
        {queue.length === 0 ? (
          <p className="admin-muted">No queue entries were found.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Slug</th>
                  <th scope="col">Status</th>
                  <th scope="col">Publish at (IST)</th>
                  <th scope="col">Note</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((entry, index) => (
                  <tr key={`${entry.slug}-${index}`}>
                    <td>{index + 1}</td>
                    <td>{entry.slug}</td>
                    <td>
                      <span className="admin-pill">{entry.status}</span>
                    </td>
                    <td>{entry.publishAt}</td>
                    <td className="admin-muted">{entry.note ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="admin-muted">
          Read-only view in this release. Drag-to-reorder, publishAt editing, review inbox,
          rollback, feature flags, and error inbox are tracked in KNOWN_GAPS.md (ADMIN-1 and
          ADMIN-2).
        </p>
      </section>

      <section className="admin-card" aria-labelledby="audit-heading">
        <h2 id="audit-heading">Audit log</h2>
        {audit.length === 0 ? (
          <p className="admin-muted">
            No mutations have been recorded. Future mutations append actor, timestamp, action, and
            before and after values to this log.
          </p>
        ) : (
          <ul>
            {audit.map((record, index) => (
              <li key={`${record.timestamp}-${index}`}>
                {record.timestamp} · {record.actor} · {record.action}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="admin-card" aria-labelledby="approval-heading">
        <h2 id="approval-heading">Approval mode</h2>
        <p className="admin-muted">
          The daily workflow keeps human approval enabled by default. A reviewer approves a dry-run
          artifact before the publisher runs with <code>--approved</code>. Automatic publishing
          stays off until sixty consecutive clean runs are recorded.
        </p>
      </section>
    </>
  );
}

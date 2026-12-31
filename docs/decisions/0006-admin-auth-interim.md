# ADR-0006: Admin console interim operator-token auth

- Status: accepted as an interim staging control; expires at M5 completion
- Date: 2026-12-31

## Context

The admin console must be a server-rendered Next.js app behind OpenID Connect with passkeys or magic links, roles (editor, publisher, administrator), queue editing, review inbox, rollback, feature flags, error inbox, and audit records. Connecting an OIDC provider needs issuer URLs, client credentials, and a real private host; none are available in this workspace. Shipping an unauthenticated admin console would be worse than shipping none.

## Decision

- `apps/admin` is a server-rendered Next.js app (not static export) with `robots: noindex`, `dynamic = 'force-dynamic'` on protected pages, and `poweredByHeader: false`.
- Until OIDC is connected, sign-in uses a single server-side operator token (`ADMIN_ACCESS_TOKEN`, minimum 24 characters), compared in constant time. The role comes from `ADMIN_OPERATOR_ROLE` and is limited to `editor`, `publisher`, or `administrator`.
- A successful sign-in creates an HMAC-SHA-256 signed session token `role.expiresAt.signature` with an 8-hour TTL. It is stored in an HTTP-only, SameSite=Lax cookie, Secure in production. Requests are refused when `ADMIN_SESSION_SECRET` is missing or shorter than 32 characters. Sign-in rejects cross-origin form posts.
- The current view is read-only: queue table, audit log reader, approval-mode explanation. No mutations exist, so no mutation can bypass role checks or audit logging.
- OIDC passkeys/magic links, mutation endpoints with role checks, queue editing, review inbox, rollback, feature flags, error inbox, and analytics summary are tracked as ADMIN-1/ADMIN-2 in `KNOWN_GAPS.md`.

## Consequences

- The admin console is safe to host only on a private network/VPN until OIDC replaces the shared operator token. It is not a substitute for per-user identity or non-repudiation.
- Converting to OIDC must remove `ADMIN_ACCESS_TOKEN` sign-in, keep signed HTTP-only sessions or provider sessions, and record an audit entry for every mutation.

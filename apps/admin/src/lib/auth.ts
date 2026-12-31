import { createHmac, timingSafeEqual } from 'node:crypto';

import { cookies } from 'next/headers';

export const SESSION_COOKIE = 'lumen_admin_session';
export const ROLES = ['editor', 'publisher', 'administrator'] as const;
export type AdminRole = (typeof ROLES)[number];

export interface AdminSession {
  role: AdminRole;
  expiresAt: number;
}

const SESSION_TTL_SECONDS = 8 * 60 * 60;

function secret(): string | null {
  const value = process.env.ADMIN_SESSION_SECRET;
  return value && value.length >= 32 ? value : null;
}

function sign(payload: string, key: string): string {
  return createHmac('sha256', key).update(payload).digest('hex');
}

export function createSessionToken(role: AdminRole, now = Date.now()): string {
  const key = secret();
  if (!key) throw new Error('ADMIN_SESSION_SECRET is not configured.');
  const expiresAt = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
  const payload = `${role}.${expiresAt}`;
  return `${payload}.${sign(payload, key)}`;
}

export function verifySessionToken(
  token: string | undefined,
  now = Date.now(),
): AdminSession | null {
  if (!token) return null;
  const key = secret();
  if (!key) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [role, expiresRaw, signature] = parts as [string, string, string];
  if (!(ROLES as readonly string[]).includes(role)) return null;
  const expected = sign(`${role}.${expiresRaw}`, key);
  const actualBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (
    actualBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(actualBuffer, expectedBuffer)
  )
    return null;
  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 <= now) return null;
  return { role: role as AdminRole, expiresAt };
}

/** Read the session in a Server Component or Route Handler. Fails closed if not configured. */
export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export async function requireRole(roles: readonly AdminRole[]): Promise<AdminSession | null> {
  const session = await getAdminSession();
  return session && roles.includes(session.role) ? session : null;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

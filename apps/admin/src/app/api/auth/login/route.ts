import { timingSafeEqual } from 'node:crypto';

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import {
  ROLES,
  SESSION_COOKIE,
  createSessionToken,
  sessionCookieOptions,
  type AdminRole,
} from '../../../../lib/auth';

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<Response> {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host) {
    try {
      if (new URL(origin).host !== host)
        return new NextResponse('Cross-origin sign in refused.', { status: 403 });
    } catch {
      return new NextResponse('Bad origin.', { status: 403 });
    }
  }

  let token = '';
  try {
    const form = await request.formData();
    const value = form.get('token');
    token = typeof value === 'string' ? value : '';
  } catch {
    return new NextResponse('Expected a form submission.', { status: 400 });
  }

  const expected = process.env.ADMIN_ACCESS_TOKEN;
  const roleCandidate = process.env.ADMIN_OPERATOR_ROLE ?? 'administrator';
  const role: AdminRole = (ROLES as readonly string[]).includes(roleCandidate)
    ? (roleCandidate as AdminRole)
    : 'editor';
  const failUrl = new URL('/login?error=1', request.url);

  if (!expected || expected.length < 24 || !token || !safeEqual(token, expected)) {
    return NextResponse.redirect(failUrl, { status: 303 });
  }

  let session: string;
  try {
    session = createSessionToken(role);
  } catch {
    return NextResponse.redirect(failUrl, { status: 303 });
  }
  const store = await cookies();
  store.set(SESSION_COOKIE, session, sessionCookieOptions());
  return NextResponse.redirect(new URL('/', request.url), { status: 303 });
}

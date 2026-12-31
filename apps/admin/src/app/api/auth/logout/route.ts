import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

import { SESSION_COOKIE, sessionCookieOptions } from '../../../../lib/auth';

export async function POST(request: Request): Promise<Response> {
  const store = await cookies();
  store.set(SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  return NextResponse.redirect(new URL('/login', request.url), { status: 303 });
}

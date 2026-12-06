import { NextResponse } from 'next/server';
import { DEV_COOKIE, SESSION_SECONDS, issueToken, passwordMatches } from '@/features/dev/token';
import { devPassword } from '@/features/dev/session';

export const runtime = 'nodejs';

export async function POST(request) {
  const secret = devPassword();
  if (!secret) return NextResponse.json({ error: 'Dev zone is disabled.' }, { status: 503 });

  const { password } = await request.json().catch(() => ({}));
  if (!passwordMatches(secret, password)) {
    // Chậm lại một nhịp: đoán mật khẩu bằng máy sẽ không nhanh được.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return NextResponse.json({ error: 'Wrong password.' }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(DEV_COOKIE, issueToken(secret), {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_SECONDS,
  });
  return response;
}

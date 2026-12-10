import { NextResponse } from 'next/server.js';
import { db, initDatabase } from '../../../../src/db.js';
import {
  verifySsoHandoffToken,
  createSessionToken,
  buildSessionCookieHeader,
  isHttpsRequest
} from '../../../../src/lib/auth.js';

export async function GET(req) {
  const token = req.nextUrl?.searchParams?.get('token') || new URL(req.url).searchParams.get('token');
  const verified = verifySsoHandoffToken(token);

  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: 401 });
  }

  await initDatabase();
  const dbUser = await db.get(
    `SELECT u.id, u.department_id, u.name, u.email, u.role, u.title, u.password_hash,
            d.code AS department_code, d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE LOWER(u.email) = LOWER($1)
     LIMIT 1`,
    verified.payload.email
  );

  if (!dbUser) {
    return NextResponse.json(
      { error: 'Akun pengguna tidak ditemukan atau tidak aktif di RAHMA.' },
      { status: 401 }
    );
  }

  const sessionToken = createSessionToken(dbUser, dbUser.password_hash);
  const res = NextResponse.redirect(new URL('/app', req.url), { status: 302 });
  res.headers.set('Set-Cookie', buildSessionCookieHeader(sessionToken, 28800, isHttpsRequest(req)));
  return res;
}

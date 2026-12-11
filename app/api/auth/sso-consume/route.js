import { NextResponse } from 'next/server';
import { db, initDatabase } from '../../../../src/db.js';
import {
  verifySsoHandoffToken,
  createSessionToken,
  buildSessionCookieHeader,
  isHttpsRequest
} from '../../../../src/lib/auth.js';
import { jsonError, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const phase = Number.parseInt(process.env.RAHMA_ROLLOUT_PHASE || '1', 10);
    if (!Number.isInteger(phase) || phase < 4) {
      return jsonError('Fitur SSO Consume GSI Fleet hanya tersedia pada Fase 4.', 403);
    }

    const url = new URL(req.url);
    const token = url.searchParams.get('token') || '';
    const verified = verifySsoHandoffToken(token);
    if (!verified.ok) {
      return jsonError(verified.error, 401);
    }

    await initDatabase();
    const dbUser = await db.get(
      `SELECT id, department_id, name, email, role, title, password_hash
       FROM users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      verified.payload.email
    );

    if (!dbUser) {
      return jsonError('Akun pengguna aktif tidak ditemukan di direktori RAHMA.', 401);
    }

    const sessionToken = createSessionToken(dbUser, dbUser.password_hash || '');
    const res = NextResponse.redirect(new URL('/app', url), { status: 302 });
    res.headers.set(
      'Set-Cookie',
      buildSessionCookieHeader(sessionToken, 28800, isHttpsRequest(req))
    );
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}

import { NextResponse } from 'next/server';
import { db, initDatabase } from '../../../../src/db.js';
import {
  verifySsoHandoffToken,
  createSessionToken,
  buildSessionCookieHeader,
  isHttpsRequest
} from '../../../../src/lib/auth.js';
import {
  isPhase4Enabled
} from '../../../../src/lib/canonical-rbac.js';
import { upsertRahmaUserFromSsoClaims } from '../../../../src/lib/sso-user-upsert.js';
import { jsonError, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    if (!isPhase4Enabled()) {
      return jsonError('Fitur Phase 4 (Unified SSO) belum diaktifkan.', 403);
    }

    const url = new URL(req.url);
    const token = url.searchParams.get('token') || '';
    const verified = verifySsoHandoffToken(token);
    if (!verified.ok) {
      return jsonError(verified.error, 401);
    }

    const targetApp = String(
      verified.payload.target_app || verified.payload.targetApp || ''
    )
      .trim()
      .toUpperCase();
    if (targetApp && targetApp !== 'RAHMA') {
      return jsonError('Token SSO bukan untuk aplikasi RAHMA.', 401);
    }

    const jti = String(verified.payload.jti || verified.payload.nonce || '').trim();
    if (!jti) {
      return jsonError('Nonce SSO (jti) tidak ditemukan pada token.', 401);
    }

    await initDatabase();

    const consumed = await db.get(
      'SELECT jti FROM sso_consumed_nonces WHERE jti = ? LIMIT 1',
      jti
    );
    if (consumed) {
      return jsonError('Token SSO sudah pernah digunakan (anti-replay).', 401);
    }

    await db.run(
      'INSERT INTO sso_consumed_nonces (jti, email, expires_at) VALUES (?, ?, ?)',
      jti,
      verified.payload.email,
      new Date(Number(verified.payload.exp || Date.now() + 60000)).toISOString()
    );

    const result = await upsertRahmaUserFromSsoClaims({
      email: verified.payload.email,
      fullName: verified.payload.full_name || verified.payload.name,
      nrp: verified.payload.nrp ?? null,
      avatarUrl: verified.payload.avatar_url ?? verified.payload.avatarUrl ?? null,
      canonical_role: verified.payload.canonical_role,
      division_code: verified.payload.division_code
    });

    if (!result || result.inactive || !result.user) {
      return jsonError('Akun pengguna aktif tidak ditemukan di direktori RAHMA.', 401);
    }
    const dbUser = result.user;

    const sessionToken = createSessionToken(dbUser, dbUser.password_hash || '');
    const nextPath = url.searchParams.get('next');
    const redirectTarget = nextPath && nextPath.startsWith('/') ? nextPath : '/app';
    const res = NextResponse.redirect(new URL(redirectTarget, url), { status: 302 });
    res.headers.set(
      'Set-Cookie',
      buildSessionCookieHeader(sessionToken, 28800, isHttpsRequest(req))
    );
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}

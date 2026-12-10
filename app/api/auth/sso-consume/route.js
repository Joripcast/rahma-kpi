import { NextResponse } from 'next/server';
import { db, initDatabase } from '../../../../src/db.js';
import {
  verifySsoHandoffToken,
  createSessionToken,
  buildSessionCookieHeader,
  isHttpsRequest
} from '../../../../src/lib/auth.js';
import {
  isPhase4Enabled,
  mapCanonicalToRahmaRole,
  normalizeDivisionCode
} from '../../../../src/lib/canonical-rbac.js';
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

    const dbUser = await db.get(
      `SELECT id, department_id, name, email, role, title, password_hash, is_active, canonical_role, division_code
       FROM users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      verified.payload.email
    );

    if (!dbUser || dbUser.is_active === false) {
      return jsonError('Akun pengguna aktif tidak ditemukan di direktori RAHMA.', 401);
    }

    // Sync canonical_role & division_code if present in token
    const tokenCanonical = verified.payload.canonical_role;
    const tokenDivision = normalizeDivisionCode(verified.payload.division_code);
    if (tokenCanonical) {
      const mapped = mapCanonicalToRahmaRole(tokenCanonical, tokenDivision);
      let nextDeptId = dbUser.department_id;
      if (mapped.departmentCode) {
        const dept = await db.get(
          'SELECT id FROM departments WHERE UPPER(code) = UPPER(?) LIMIT 1',
          mapped.departmentCode
        );
        if (dept) nextDeptId = dept.id;
      }
      await db.run(
        `UPDATE users
         SET role = ?, canonical_role = ?, division_code = ?, department_id = COALESCE(?, department_id)
         WHERE id = ?`,
        mapped.role,
        tokenCanonical,
        tokenDivision,
        nextDeptId,
        dbUser.id
      );
      dbUser.role = mapped.role;
      dbUser.department_id = nextDeptId;
    }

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

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { db, initDatabase } from '../../../../src/db.js';
import {
  verifySsoHandoffToken,
  createSessionToken,
  buildSessionCookieHeader,
  isHttpsRequest
} from '../../../../src/lib/auth.js';
import { computeBridgeSignature } from '../../../../src/lib/bridge.js';
import {
  isPhase4Enabled,
  mapCanonicalToRahmaRole,
  normalizeDivisionCode
} from '../../../../src/lib/canonical-rbac.js';
import { jsonError, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    if (!isPhase4Enabled()) {
      return jsonError('Fitur Phase 4 (STAFFORD SSO Callback) belum diaktifkan.', 403);
    }

    const url = new URL(req.url);
    const token = url.searchParams.get('token') || '';
    if (!token) {
      return jsonError('Token SSO tidak ditemukan.', 401);
    }

    let claims = null;
    const staffordUrl = String(process.env.STAFFORD_BASE_URL || '').trim().replace(/\/+$/, '');
    const bridgeSecret = String(process.env.GSI_BRIDGE_SECRET || '').trim();

    // Prefer exchanging token directly with STAFFORD IdP when configured
    if (staffordUrl && bridgeSecret) {
      try {
        const rawBody = JSON.stringify({ token, targetApp: 'RAHMA' });
        const ts = String(Math.floor(Date.now() / 1000));
        const evtId = crypto.randomUUID();
        const sig = computeBridgeSignature({
          timestamp: ts,
          eventId: evtId,
          rawBody,
          secret: bridgeSecret
        });
        const exRes = await fetch(`${staffordUrl}/api/sso/exchange`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-GSI-Source': 'RAHMA',
            'X-GSI-Timestamp': ts,
            'X-GSI-Event-Id': evtId,
            'X-GSI-Signature': sig
          },
          body: rawBody,
          signal: AbortSignal.timeout(3000)
        });
        if (exRes.ok) {
          const exJson = await exRes.json();
          if (exJson?.success && exJson?.data?.user?.email) {
            claims = {
              email: exJson.data.user.email,
              fullName: exJson.data.user.fullName,
              canonical_role: exJson.data.user.canonicalRole,
              division_code: exJson.data.user.divisionCode
            };
          }
        } else if (exRes.status === 401) {
          return jsonError('Token SSO ditolak atau sudah kedaluwarsa di STAFFORD.', 401);
        }
      } catch {
        // Fallback to local HMAC verification if STAFFORD HTTP is unreachable
      }
    }

    if (!claims) {
      const verified = verifySsoHandoffToken(token);
      if (!verified.ok) {
        return jsonError(verified.error, 401);
      }
      const target = String(
        verified.payload.target_app || verified.payload.targetApp || ''
      )
        .trim()
        .toUpperCase();
      if (target && target !== 'RAHMA') {
        return jsonError('Token SSO bukan untuk aplikasi RAHMA.', 401);
      }
      const jti = String(verified.payload.jti || verified.payload.nonce || '').trim();
      if (!jti) return jsonError('Nonce SSO (jti) tidak ditemukan.', 401);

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
      claims = {
        email: verified.payload.email,
        fullName: verified.payload.full_name || verified.payload.name,
        canonical_role: verified.payload.canonical_role,
        division_code: verified.payload.division_code
      };
    }

    await initDatabase();
    const dbUser = await db.get(
      `SELECT id, department_id, name, email, role, title, password_hash, is_active, canonical_role, division_code
       FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      claims.email
    );
    if (!dbUser || dbUser.is_active === false) {
      return jsonError('Akun pengguna aktif tidak ditemukan di RAHMA.', 401);
    }

    const tokenCanonical = claims.canonical_role;
    const tokenDivision = normalizeDivisionCode(claims.division_code);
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

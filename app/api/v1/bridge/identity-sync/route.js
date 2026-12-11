import crypto from 'node:crypto';
import { db, initDatabase } from '../../../../../src/db.js';
import { verifyBridgeRequest } from '../../../../../src/lib/bridge.js';
import {
  isPhase4Enabled,
  mapCanonicalToRahmaRole,
  normalizeDivisionCode
} from '../../../../../src/lib/canonical-rbac.js';
import { computePasswordFingerprint } from '../../../../../src/lib/auth.js';
import { jsonOk, jsonError, handleRouteError } from '../../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    if (!isPhase4Enabled()) {
      return jsonError('Fitur Phase 4 (Identity Sync) belum diaktifkan.', 403);
    }

    const rawBody = await req.text();
    const verified = verifyBridgeRequest({ headers: req.headers, rawBody });
    if (!verified.ok) {
      return jsonError(verified.error, verified.status || 401);
    }

    let body;
    try {
      body = JSON.parse(rawBody || '{}');
    } catch {
      return jsonError('Payload JSON tidak valid.', 400);
    }

    const eventType = String(body.eventType || '').trim();
    const userPayload = body.user || {};
    const email = String(userPayload.email || '').trim().toLowerCase();
    if (!email) {
      return jsonError('Email pengguna wajib diisi.', 400);
    }

    await initDatabase();

    const existingEvent = await db.get(
      'SELECT event_id FROM processed_bridge_events WHERE event_id = ? LIMIT 1',
      verified.eventId
    );
    if (existingEvent) {
      return jsonOk({ ok: true, idempotent: true });
    }

    if (eventType === 'user.session.revoked') {
      await db.run(
        'UPDATE users SET min_token_iat = ? WHERE LOWER(email) = LOWER(?)',
        Date.now(),
        email
      );
      await db.run(
        'INSERT INTO processed_bridge_events (event_id, source_app, event_type) VALUES (?, ?, ?)',
        verified.eventId,
        verified.source,
        eventType
      );
      return jsonOk({ ok: true, idempotent: false, email, revoked: true });
    }

    if (eventType !== 'user.identity.synced') {
      return jsonError(`Event type "${eventType}" tidak didukung.`, 400);
    }

    const canonicalRole = String(userPayload.canonicalRole || 'DIV_STAFF').trim();
    const divisionCode = normalizeDivisionCode(userPayload.divisionCode);
    const { role: localRole, departmentCode } = mapCanonicalToRahmaRole(
      canonicalRole,
      divisionCode
    );

    let departmentId = null;
    if (departmentCode) {
      const dept = await db.get(
        'SELECT id FROM departments WHERE UPPER(code) = UPPER(?) LIMIT 1',
        departmentCode
      );
      if (dept) departmentId = dept.id;
    }

    const existingUser = await db.get(
      'SELECT id, password_hash, pwd_sig, is_active FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      email
    );

    const nextHash = userPayload.passwordHash || existingUser?.password_hash || '';
    const nextPwdSig =
      userPayload.pwdSig ||
      (nextHash ? computePasswordFingerprint(nextHash) : existingUser?.pwd_sig || null);
    const nextActive =
      typeof userPayload.isActive === 'boolean'
        ? userPayload.isActive
        : existingUser?.is_active ?? true;
    const invalidate =
      Boolean(userPayload.invalidateSessions) ||
      (existingUser &&
        (existingUser.password_hash !== nextHash || existingUser.is_active !== nextActive));
    const minTokenIat = invalidate ? Date.now() : null;

    if (existingUser) {
      await db.run(
        `UPDATE users
         SET name = COALESCE(NULLIF(?, ''), name),
             nrp = COALESCE(?, nrp),
             role = ?,
             canonical_role = ?,
             division_code = ?,
             department_id = COALESCE(?, department_id),
             password_hash = COALESCE(NULLIF(?, ''), password_hash),
             pwd_sig = COALESCE(?, pwd_sig),
             avatar_url = COALESCE(?, avatar_url),
             is_active = ?,
             min_token_iat = COALESCE(?, min_token_iat)
         WHERE id = ?`,
        String(userPayload.fullName || '').trim(),
        userPayload.nrp ?? null,
        localRole,
        canonicalRole,
        divisionCode,
        departmentId,
        userPayload.passwordHash || '',
        nextPwdSig,
        userPayload.avatarUrl ?? null,
        nextActive,
        minTokenIat,
        existingUser.id
      );
    } else {
      await db.run(
        `INSERT INTO users (
           id, department_id, name, email, nrp, role, title, password_hash,
           canonical_role, division_code, avatar_url, is_active, pwd_sig, min_token_iat
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        crypto.randomUUID(),
        departmentId,
        String(userPayload.fullName || email.split('@')[0]).trim(),
        email,
        userPayload.nrp ?? null,
        localRole,
        canonicalRole,
        nextHash,
        canonicalRole,
        divisionCode,
        userPayload.avatarUrl ?? null,
        nextActive,
        nextPwdSig,
        minTokenIat
      );
    }

    await db.run(
      'INSERT INTO processed_bridge_events (event_id, source_app, event_type) VALUES (?, ?, ?)',
      verified.eventId,
      verified.source,
      eventType
    );

    return jsonOk({
      ok: true,
      idempotent: false,
      email,
      localRole,
      canonicalRole
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

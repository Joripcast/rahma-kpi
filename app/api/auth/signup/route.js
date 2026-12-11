import { db, initDatabase, hashPassword } from '../../../../src/db.js';
import {
  getClientIp,
  checkRateLimit,
  createSessionToken,
  checkCsrfOrigin,
  isHttpsRequest,
  buildSessionCookieHeader
} from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';
import { computePasswordFingerprint } from '../../../../src/lib/auth.js';
import { isPhase4Enabled, mapRahmaRoleToCanonical } from '../../../../src/lib/canonical-rbac.js';
import { dispatchIdentitySync } from '../../../../src/lib/bridge.js';

export async function POST(req) {
  try {
    const csrfErr = checkCsrfOrigin(req);
    if (csrfErr) return csrfErr;

    if (isPhase4Enabled()) {
      return jsonError(
        'Pendaftaran akun baru pada Phase 4 hanya diperbolehkan melalui STAFFORD Role Directory.',
        403
      );
    }

    if (
      process.env.NODE_ENV === 'production' &&
      process.env.RAHMA_ALLOW_PUBLIC_SIGNUP !== 'true'
    ) {
      return jsonError(
        'Pendaftaran mandiri dinonaktifkan pada mode produksi. Hubungi CPMD Admin untuk pembuatan akun.',
        403
      );
    }

    await initDatabase();

    const rl = checkRateLimit(`signup:${getClientIp(req)}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        `Terlalu banyak permintaan pendaftaran. Coba lagi dalam ${rl.retryAfterSec} detik.`,
        429,
        {},
        { 'Retry-After': String(rl.retryAfterSec) }
      );
    }

    const body = await parseJsonBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const title = String(body.title || '').trim();
    const role = body.role === 'EXECUTIVE' ? 'EXECUTIVE' : 'DIV_LEADER';
    const departmentId = role === 'DIV_LEADER' ? String(body.departmentId || '').trim() : null;

    if (name.length < 2 || name.length > 120) {
      return jsonError('Nama lengkap harus 2 hingga 120 karakter.', 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      return jsonError('Format email korporasi tidak valid.', 400);
    }
    if (password.length < 6 || password.length > 128) {
      return jsonError('Kata sandi harus antara 6 hingga 128 karakter.', 400);
    }
    if (role === 'DIV_LEADER') {
      const dept = await db.get(
        `SELECT id FROM departments WHERE id = ? AND is_active = 1`,
        departmentId
      );
      if (!dept) {
        return jsonError('Silakan pilih departemen yang valid untuk Division Leader.', 400);
      }
    }

    const existing = await db.get(
      `SELECT id FROM users WHERE LOWER(email) = LOWER(?)`,
      email
    );
    if (existing) {
      return jsonError(`Email "${email}" sudah terdaftar. Silakan masuk.`, 409);
    }

    const userId = `user-${Date.now()}`;
    const pwdHash = hashPassword(password);
    const pwdSig = computePasswordFingerprint(pwdHash);
    const deptRow = departmentId
      ? await db.get('SELECT code FROM departments WHERE id = ? LIMIT 1', departmentId)
      : null;
    const canonicalRole = mapRahmaRoleToCanonical(role, deptRow?.code || null);
    await db.run(
      `INSERT INTO users (id, department_id, name, email, role, title, password_hash, canonical_role, division_code, is_active, pwd_sig)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, true, ?)`,
      userId,
      departmentId,
      name,
      email,
      role,
      title || (role === 'EXECUTIVE' ? 'Executive / BOD' : 'Division Leader'),
      pwdHash,
      canonicalRole,
      deptRow?.code || null,
      pwdSig
    );

    if (isPhase4Enabled()) {
      void dispatchIdentitySync({
        email,
        fullName: name,
        passwordHash: pwdHash,
        pwdSig,
        canonicalRole,
        divisionCode: deptRow?.code || null,
        isActive: true,
        invalidateSessions: false
      });
    }

    const newUser = await db.get(
      `SELECT u.id, u.department_id, u.name, u.email, u.role, u.title,
              d.code as department_code, d.name as department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = ?`,
      userId
    );
    const token = createSessionToken(newUser, pwdHash);

    return jsonOk(
      { message: `Akun ${newUser.name} berhasil dibuat.`, user: newUser },
      201,
      { 'Set-Cookie': buildSessionCookieHeader(token, 28800, isHttpsRequest(req)) }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

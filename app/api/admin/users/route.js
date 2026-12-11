import { db, hashPassword, logAudit } from '../../../../src/db.js';
import { requireAuth, computePasswordFingerprint } from '../../../../src/lib/auth.js';
import { isPhase4Enabled, mapRahmaRoleToCanonical } from '../../../../src/lib/canonical-rbac.js';
import { dispatchIdentitySync } from '../../../../src/lib/bridge.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

const ALLOWED_ROLES = new Set([
  'SUPER_ADMIN',
  'CPMD_ADMIN',
  'DIV_LEADER',
  'EXECUTIVE',
  'DIV_STAFF',
  'MENTOR',
  'INTERN_READONLY'
]);

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const users = await db.all(
      `SELECT u.id, u.department_id, u.name, u.email, u.role, u.title,
              d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       ORDER BY
         CASE u.role WHEN 'CPMD_ADMIN' THEN 1 WHEN 'EXECUTIVE' THEN 2 ELSE 3 END,
         u.name ASC`
    );

    return jsonOk({ users });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req) {
  try {
    const { user: actor, errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const action = String(body.action || 'CREATE').toUpperCase();

    if (action === 'CREATE') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'DIV_LEADER').toUpperCase();
      const departmentId = role === 'DIV_LEADER' ? String(body.departmentId || '').trim() || null : null;
      const title = String(body.title || '').trim();
      const password = String(body.password || '');

      if (name.length < 2) return jsonError('Nama pengguna minimal 2 karakter.', 400);
      if (!email.includes('@')) return jsonError('Format email tidak valid.', 400);
      if (!ALLOWED_ROLES.has(role)) return jsonError('Peran RBAC tidak valid.', 400);
      if (role === 'DIV_LEADER' && !departmentId) {
        return jsonError('Division Leader wajib memilih departemen.', 400);
      }
      if (password.length < 6) return jsonError('Kata sandi awal minimal 6 karakter.', 400);

      const exists = await db.get(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`, email);
      if (exists) return jsonError('Email sudah terdaftar.', 409);

      const newId = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const pwdHash = hashPassword(password);
      const pwdSig = computePasswordFingerprint(pwdHash);
      const deptRow = departmentId
        ? await db.get('SELECT code FROM departments WHERE id = ? LIMIT 1', departmentId)
        : null;
      const canonicalRole = mapRahmaRoleToCanonical(role, deptRow?.code || null);

      await db.run(
        `INSERT INTO users (id, department_id, name, email, role, title, password_hash, canonical_role, division_code, is_active, pwd_sig)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, true, ?)`,
        newId,
        departmentId,
        name,
        email,
        role,
        title || role,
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

      await logAudit({
        actor,
        action: 'USER_CREATE',
        entityType: 'USER',
        entityId: newId,
        summary: `Membuat akun ${email} (${role})`,
        details: { email, role, departmentId }
      });

      return jsonOk({ message: `Akun ${email} berhasil dibuat.`, userId: newId }, 201);
    }

    if (action === 'RESET_PASSWORD') {
      const userId = String(body.userId || '').trim();
      const newPassword = String(body.newPassword || '');
      if (!userId) return jsonError('userId wajib diisi.', 400);
      if (newPassword.length < 6) return jsonError('Kata sandi baru minimal 6 karakter.', 400);

      const target = await db.get(`SELECT id, email FROM users WHERE id = ?`, userId);
      if (!target) return jsonError('Pengguna tidak ditemukan.', 404);

      const pwdHash = hashPassword(newPassword);
      await db.run(`UPDATE users SET password_hash = ? WHERE id = ?`, pwdHash, userId);

      await logAudit({
        actor,
        action: 'USER_RESET_PASSWORD',
        entityType: 'USER',
        entityId: userId,
        summary: `Mereset kata sandi akun ${target.email}`,
        details: { email: target.email }
      });

      return jsonOk({ message: `Kata sandi untuk ${target.email} berhasil direset.` });
    }

    if (action === 'UPDATE_ROLE') {
      const userId = String(body.userId || '').trim();
      const role = String(body.role || '').toUpperCase();
      const departmentId = role === 'DIV_LEADER' ? String(body.departmentId || '').trim() || null : null;
      if (!userId || !ALLOWED_ROLES.has(role)) return jsonError('Data peran tidak valid.', 400);
      if (role === 'DIV_LEADER' && !departmentId) {
        return jsonError('Division Leader wajib memilih departemen.', 400);
      }

      const target = await db.get(`SELECT id, email FROM users WHERE id = ?`, userId);
      if (!target) return jsonError('Pengguna tidak ditemukan.', 404);

      await db.run(`UPDATE users SET role = ?, department_id = ? WHERE id = ?`, role, departmentId, userId);

      await logAudit({
        actor,
        action: 'USER_UPDATE_ROLE',
        entityType: 'USER',
        entityId: userId,
        summary: `Mengubah peran ${target.email} -> ${role}`,
        details: { email: target.email, role, departmentId }
      });

      return jsonOk({ message: `Peran ${target.email} diperbarui menjadi ${role}.` });
    }

    return jsonError('Aksi manajemen pengguna tidak dikenal.', 400);
  } catch (err) {
    return handleRouteError(err);
  }
}

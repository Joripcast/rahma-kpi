import { db } from '../../../../src/db.js';
import { requireAuth, getAuthenticatedUser } from '../../../../src/lib/auth.js';
import { isPhase4Enabled, mapRahmaRoleToCanonical } from '../../../../src/lib/canonical-rbac.js';
import { dispatchIdentitySync } from '../../../../src/lib/bridge.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function PUT(req) {
  try {
    if (isPhase4Enabled()) {
      return jsonError(
        'Perubahan profil & avatar dikelola terpusat di STAFFORD pada Phase 4.',
        403
      );
    }
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const nextName = String(body.name || '').trim();
    const nextTitle = String(body.title || '').trim();
    if (nextName.length < 2) {
      return jsonError('Nama lengkap minimal 2 karakter.', 400);
    }

    await db.run(
      `UPDATE users SET name = ?, title = ? WHERE id = ?`,
      nextName,
      nextTitle || user.title || '',
      user.id
    );
    const updatedUser = await getAuthenticatedUser(req);
    if (isPhase4Enabled() && updatedUser) {
      void dispatchIdentitySync({
        email: updatedUser.email,
        fullName: updatedUser.name,
        canonicalRole:
          updatedUser.canonical_role ||
          mapRahmaRoleToCanonical(updatedUser.role, updatedUser.department_code),
        divisionCode: updatedUser.division_code || updatedUser.department_code || null,
        avatarUrl: updatedUser.avatar_url ?? null,
        isActive: updatedUser.is_active !== false,
        invalidateSessions: false
      });
    }
    return jsonOk({
      message: 'Profil akun berhasil diperbarui.',
      user: updatedUser
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

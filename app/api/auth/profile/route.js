import { db } from '../../../../src/db.js';
import { requireAuth, getAuthenticatedUser, invalidateAuthUserCache } from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function PUT(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    if (body.clearAvatar === true) {
      await db.run(`UPDATE users SET avatar_url = NULL WHERE id = ?`, user.id);
      invalidateAuthUserCache(user.id);
      const updatedUser = await getAuthenticatedUser(req);
      return jsonOk({
        message: 'Foto avatar akun direset.',
        user: updatedUser
      });
    }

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
    invalidateAuthUserCache(user.id);
    const updatedUser = await getAuthenticatedUser(req);
    return jsonOk({
      message: 'Profil akun berhasil diperbarui.',
      user: updatedUser
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

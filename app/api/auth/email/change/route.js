import { db, verifyPassword } from '../../../../../src/db.js';
import {
  requireAuth,
  otpStore,
  verifyOtpTimingSafe,
  getAuthenticatedUser
} from '../../../../../src/lib/auth.js';
import { isPhase4Enabled } from '../../../../../src/lib/canonical-rbac.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    if (isPhase4Enabled()) {
      return jsonError(
        'Perubahan email dikelola terpusat di STAFFORD pada Phase 4.',
        403
      );
    }
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const newEmail = String(body.newEmail || '').trim().toLowerCase();
    const currentPassword = String(body.currentPassword || '');
    const otpCode = String(body.otpCode || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return jsonError('Format email baru tidak valid.', 400);
    }

    const recordKey = `${user.id}:email`;
    const record = otpStore.get(recordKey);
    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(recordKey);
      return jsonError('Kode OTP tidak ditemukan atau sudah kedaluwarsa.', 400);
    }
    if (record.targetEmail !== newEmail) {
      return jsonError('Email tujuan tidak cocok dengan permintaan OTP.', 400);
    }
    if (!verifyOtpTimingSafe(otpCode, record.code)) {
      record.attempts = (record.attempts || 0) + 1;
      if (record.attempts >= 5) {
        otpStore.delete(recordKey);
        return jsonError(
          'Kode OTP telah dibatalkan karena terlalu banyak percobaan salah (maks 5x). Silakan minta OTP baru.',
          429
        );
      }
      return jsonError('Kode OTP salah.', 400);
    }

    const dbRow = await db.get(`SELECT password_hash FROM users WHERE id = ?`, user.id);
    if (!dbRow || !verifyPassword(currentPassword, dbRow.password_hash)) {
      return jsonError('Kata sandi saat ini tidak sesuai.', 401);
    }

    await db.run(`UPDATE users SET email = ? WHERE id = ?`, newEmail, user.id);
    otpStore.delete(recordKey);
    const updatedUser = await getAuthenticatedUser(req);
    return jsonOk({
      message: `Email akun berhasil diubah menjadi ${newEmail}.`,
      user: updatedUser
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

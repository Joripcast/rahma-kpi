import { db, hashPassword, verifyPassword } from '../../../../../src/db.js';
import {
  requireAuth,
  otpStore,
  verifyOtpTimingSafe,
  revokeSessionTokenFromRequest,
  createSessionToken,
  isHttpsRequest,
  buildSessionCookieHeader
} from '../../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    const otpCode = String(body.otpCode || '').trim();

    const recordKey = `${user.id}:password`;
    const record = otpStore.get(recordKey);
    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(recordKey);
      return jsonError('Kode OTP tidak ditemukan atau sudah kedaluwarsa.', 400);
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
    if (newPassword.length < 6 || newPassword.length > 128) {
      return jsonError('Kata sandi baru harus antara 6 hingga 128 karakter.', 400);
    }

    const nextHash = hashPassword(newPassword);
    await db.run(`UPDATE users SET password_hash = ? WHERE id = ?`, nextHash, user.id);
    otpStore.delete(recordKey);
    revokeSessionTokenFromRequest(req);
    const refreshedToken = createSessionToken(user, nextHash);

    return jsonOk(
      { message: 'Kata sandi berhasil diperbarui. Seluruh sesi lama telah dicabut secara otomatis.' },
      200,
      { 'Set-Cookie': buildSessionCookieHeader(refreshedToken, 28800, isHttpsRequest(req)) }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

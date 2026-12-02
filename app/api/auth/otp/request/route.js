import crypto from 'node:crypto';
import { db } from '../../../../../src/db.js';
import {
  requireAuth,
  otpStore,
  getClientIp,
  checkRateLimit
} from '../../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const rl = checkRateLimit(`otp:${user.id}:${getClientIp(req)}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        `Terlalu banyak permintaan OTP. Silakan tunggu ${rl.retryAfterSec} detik.`,
        429,
        {},
        { 'Retry-After': String(rl.retryAfterSec) }
      );
    }

    const body = await parseJsonBody(req);
    const purpose = body.purpose === 'email' ? 'email' : 'password';
    const targetEmail =
      purpose === 'email' && body.targetEmail
        ? String(body.targetEmail).trim().toLowerCase()
        : user.email;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      return jsonError('Format email tujuan OTP tidak valid.', 400);
    }

    if (purpose === 'email') {
      const conflict = await db.get(
        `SELECT id FROM users WHERE LOWER(email) = LOWER(?) AND id != ?`,
        targetEmail,
        user.id
      );
      if (conflict) {
        return jsonError(`Email "${targetEmail}" sudah digunakan oleh akun lain.`, 409);
      }
    }

    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(`${user.id}:${purpose}`, {
      code,
      targetEmail,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0
    });

    console.log(`[RAHMA Email OTP] To: ${targetEmail} | Purpose: ${purpose} | Code: ${code}`);
    const isProd = process.env.NODE_ENV === 'production';
    return jsonOk({
      message: `Kode OTP 6-digit telah dikirim ke ${targetEmail} (berlaku 5 menit).`,
      targetEmail,
      devOtpPreview: isProd ? undefined : code
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

import { db, initDatabase, authenticateUser } from '../../../../src/db.js';
import {
  getClientIp,
  checkRateLimit,
  resetRateLimit,
  createSessionToken,
  checkCsrfOrigin,
  isHttpsRequest,
  buildSessionCookieHeader
} from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const csrfErr = checkCsrfOrigin(req);
    if (csrfErr) return csrfErr;
    await initDatabase();

    const body = await parseJsonBody(req);
    const clientIp = getClientIp(req);
    const emailKey = String(body.email || '').trim().toLowerCase();
    const limitKey = `login:${clientIp}:${emailKey}`;
    const rl = checkRateLimit(limitKey, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        `Terlalu banyak percobaan login gagal. Silakan coba kembali dalam ${rl.retryAfterSec} detik.`,
        429,
        {},
        { 'Retry-After': String(rl.retryAfterSec) }
      );
    }

    const user = await authenticateUser(body.email, body.password);
    if (!user) {
      return jsonError(
        'Email atau kata sandi tidak valid. Silakan periksa kembali kredensial Anda.',
        401
      );
    }

    resetRateLimit(limitKey);
    const pwdRow = await db.get(`SELECT password_hash FROM users WHERE id = ?`, user.id);
    const token = createSessionToken(user, pwdRow ? pwdRow.password_hash : '');

    return jsonOk(
      { message: `Selamat datang, ${user.name}`, user },
      200,
      { 'Set-Cookie': buildSessionCookieHeader(token, 28800, isHttpsRequest(req)) }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

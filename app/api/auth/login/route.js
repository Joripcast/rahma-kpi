import { initDatabase, authenticateUser } from '../../../../src/db.js';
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

    let authResult;
    try {
      authResult = await authenticateUser(body.email, body.password, { includePwdSig: true });
    } catch (err) {
      if (err && err.code === '42P01') {
        await initDatabase();
        authResult = await authenticateUser(body.email, body.password, { includePwdSig: true });
      } else {
        throw err;
      }
    }

    if (!authResult) {
      return jsonError(
        'Email atau kata sandi tidak valid. Silakan periksa kembali kredensial Anda.',
        401
      );
    }

    resetRateLimit(limitKey);
    const { user, passwordHash } = authResult;
    const token = createSessionToken(user, passwordHash || '');

    return jsonOk(
      { message: `Selamat datang, ${user.name}`, user },
      200,
      { 'Set-Cookie': buildSessionCookieHeader(token, 28800, isHttpsRequest(req)) }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

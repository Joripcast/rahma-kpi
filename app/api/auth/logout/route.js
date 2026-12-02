import {
  revokeSessionTokenFromRequest,
  checkCsrfOrigin,
  isHttpsRequest,
  buildSessionCookieHeader
} from '../../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const csrfErr = checkCsrfOrigin(req);
    if (csrfErr) return csrfErr;
    revokeSessionTokenFromRequest(req);
    return jsonOk(
      { message: 'Anda telah keluar dari sesi RAHMA.' },
      200,
      { 'Set-Cookie': buildSessionCookieHeader('', 0, isHttpsRequest(req)) }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

import {
  revokeSessionTokenFromRequest,
  getAuthenticatedUser,
  checkCsrfOrigin,
  isHttpsRequest,
  buildSessionCookieHeader
} from '../../../../src/lib/auth.js';
import { isPhase4Enabled } from '../../../../src/lib/canonical-rbac.js';
import { dispatchGlobalLogout } from '../../../../src/lib/bridge.js';
import { jsonOk, jsonError, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const csrfErr = checkCsrfOrigin(req);
    if (csrfErr) return csrfErr;

    const url = new URL(req.url);
    const isGlobal = url.searchParams.get('global') === '1';

    if (isGlobal && !isPhase4Enabled()) {
      return jsonError('Fitur Phase 4 (Global Logout) belum diaktifkan.', 403);
    }

    const user = isGlobal ? await getAuthenticatedUser(req) : null;
    revokeSessionTokenFromRequest(req);

    if (isGlobal && user?.email) {
      await dispatchGlobalLogout(user.email);
    }

    return jsonOk(
      {
        message: isGlobal
          ? 'Anda telah keluar dari seluruh aplikasi GSI Fleet.'
          : 'Anda telah keluar dari sesi RAHMA.',
        global: isGlobal
      },
      200,
      { 'Set-Cookie': buildSessionCookieHeader('', 0, isHttpsRequest(req)) }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

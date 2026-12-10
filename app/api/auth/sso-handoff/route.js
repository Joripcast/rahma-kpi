import {
  requireAuth,
  createSsoHandoffToken,
  getFleetBaseUrl
} from '../../../../src/lib/auth.js';
import { isPhase4Enabled } from '../../../../src/lib/canonical-rbac.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    if (!isPhase4Enabled()) {
      return jsonError('Fitur Phase 4 (Unified SSO) belum diaktifkan.', 403);
    }
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const targetApp = String(body.targetApp || body.target || '').trim().toUpperCase();
    if (targetApp !== 'PRESTON' && targetApp !== 'DERBY') {
      return jsonError('Aplikasi tujuan SSO tidak valid (gunakan PRESTON atau DERBY).', 400);
    }

    const baseUrl = getFleetBaseUrl(targetApp);
    if (!baseUrl) {
      return jsonError(
        `URL dasar untuk ${targetApp} (${targetApp}_BASE_URL) belum dikonfigurasi pada server.`,
        400
      );
    }

    const token = createSsoHandoffToken(user, targetApp, 60 * 1000);
    const rawTargetPath = String(body.targetPath || '').trim();
    const safeNext = rawTargetPath.startsWith('/') ? `&next=${encodeURIComponent(rawTargetPath)}` : '';
    const redirectUrl = `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}${safeNext}`;

    return jsonOk({
      ok: true,
      targetApp,
      token,
      redirectUrl,
      expiresInSec: 60
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

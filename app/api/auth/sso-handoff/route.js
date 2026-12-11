import {
  requireAuth,
  createSsoHandoffToken,
  getFleetBaseUrl
} from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const phase = Number.parseInt(process.env.RAHMA_ROLLOUT_PHASE || '1', 10);
    if (!Number.isInteger(phase) || phase < 4) {
      return jsonError('Fitur SSO Handoff GSI Fleet hanya tersedia pada Fase 4.', 403);
    }

    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const targetApp = String(body.targetApp || '').trim().toUpperCase();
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
    const redirectUrl = `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}`;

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

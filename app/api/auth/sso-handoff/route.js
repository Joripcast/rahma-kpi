import { NextResponse } from 'next/server.js';
import {
  requireAuth,
  resolveFleetAppUrl,
  createSsoHandoffToken
} from '../../../../src/lib/auth.js';
import { parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

const ALLOWED_TARGET_APPS = new Set(['PRESTON', 'DERBY']);

export async function POST(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const targetApp = String(body?.targetApp || '').trim().toUpperCase();
    if (!ALLOWED_TARGET_APPS.has(targetApp)) {
      return NextResponse.json(
        { error: 'Aplikasi tujuan tidak valid. Pilih PRESTON atau DERBY.' },
        { status: 400 }
      );
    }

    const baseUrl = resolveFleetAppUrl(targetApp);
    if (!baseUrl) {
      return NextResponse.json(
        { error: `URL dasar untuk ${targetApp} belum dikonfigurasi (${targetApp}_BASE_URL).` },
        { status: 400 }
      );
    }

    const token = createSsoHandoffToken(user, targetApp);
    const redirectUrl = `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}`;

    return NextResponse.json({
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

import { getAuditLogs } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const limit = Number(searchParams.get('limit')) || 100;
    const logs = await getAuditLogs(limit);

    return jsonOk({ logs });
  } catch (err) {
    return handleRouteError(err);
  }
}

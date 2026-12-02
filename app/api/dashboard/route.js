import { getDashboardSummary } from '../../../src/db.js';
import { requireAuth } from '../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = Number(searchParams.get('year') || 2026);
    const month = Number(searchParams.get('month') || 11);
    const mode = (searchParams.get('mode') || 'MONTHLY').toUpperCase();

    const summary = await getDashboardSummary({ year, month, mode });
    return jsonOk(summary);
  } catch (err) {
    return handleRouteError(err);
  }
}

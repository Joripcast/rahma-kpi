import { getDashboardSummary } from '../../../src/db.js';
import { requireAuth } from '../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../src/lib/api-utils.js';
import { getRolloutConfig } from '../../../src/lib/rollout-config.js';

export async function GET(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const now = new Date();
    const year = Number(searchParams.get('year') || now.getFullYear());
    const month = Number(searchParams.get('month') || (now.getMonth() + 1));
    const mode = (searchParams.get('mode') || 'MONTHLY').toUpperCase();
    const includeBootstrap = searchParams.get('includeBootstrap') === '1';

    const summary = await getDashboardSummary({ year, month, mode });
    if (includeBootstrap) {
      return jsonOk({
        ...summary,
        currentUser: user,
        config: getRolloutConfig()
      });
    }
    return jsonOk(summary);
  } catch (err) {
    return handleRouteError(err);
  }
}

import { db, getAllAttributes, getEnrichedKpis } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const [departments, attributes, kpis] = await Promise.all([
      db.all(`SELECT * FROM departments`),
      getAllAttributes(),
      getEnrichedKpis({ year: 2026, month: 11 })
    ]);

    return jsonOk({
      exportedAt: new Date().toISOString(),
      system: 'RAHMA Standalone KPI System - PT Global Service Indonesia',
      departments,
      attributes,
      kpis
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

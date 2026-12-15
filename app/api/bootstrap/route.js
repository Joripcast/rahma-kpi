import { db, getAllAttributes, isDepartmentVisibleInActivePhase } from '../../../src/db.js';
import { requireAuth } from '../../../src/lib/auth.js';
import { jsonOk, handleRouteError } from '../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const [rawDepartments, attributes] = await Promise.all([
      db.all(`SELECT * FROM departments WHERE is_active = 1 ORDER BY code ASC`),
      getAllAttributes()
    ]);
    const departments = rawDepartments.filter((d) => isDepartmentVisibleInActivePhase(d.code));

    const now = new Date();
    return jsonOk({
      organization: 'PT Global Service Indonesia (GSI)',
      systemName: 'RAHMA — Real-time Analytical Hub for Management & Accountability',
      defaultYear: now.getFullYear(),
      defaultMonth: now.getMonth() + 1,
      currentUser: user,
      departments,
      attributes
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

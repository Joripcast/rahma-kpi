import { db, initDatabase } from '../../../../src/db.js';
import { jsonOk, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET() {
  try {
    await initDatabase();
    const departments = await db.all(
      `SELECT id, code, name FROM departments WHERE is_active = 1 ORDER BY code ASC`
    );
    return jsonOk({ departments });
  } catch (err) {
    return handleRouteError(err);
  }
}

import { db } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const { departmentId = 'ALL', year = 2026, month = 11, locked = true } = body;

    if (departmentId === 'ALL') {
      await db.run(
        `UPDATE kpi_monthly_records SET is_locked = ? WHERE period_year = ? AND period_month = ?`,
        locked ? 1 : 0,
        Number(year),
        Number(month)
      );
    } else {
      await db.run(
        `UPDATE kpi_monthly_records
         SET is_locked = ?
         WHERE period_year = ? AND period_month = ?
           AND kpi_id IN (SELECT id FROM kpi_dictionary WHERE department_id = ?)`,
        locked ? 1 : 0,
        Number(year),
        Number(month),
        departmentId
      );
    }

    return jsonOk({
      message: locked
        ? 'Periode pelaporan berhasil dikunci oleh CPMD.'
        : 'Kunci periode pelaporan berhasil dibuka kembali.'
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

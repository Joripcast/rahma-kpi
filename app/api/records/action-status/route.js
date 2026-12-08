import { db, logAudit } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import {
  ALLOWED_ACTION_STATUSES,
  jsonOk,
  jsonError,
  parseJsonBody,
  handleRouteError
} from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const { user, errorResponse } = await requireAuth(req, { forbidExecutive: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const { recordId, actionStatus, actionPic, actionDueDate } = body;
    if (!recordId) {
      return jsonError('ID record mitigasi wajib disertakan.', 400);
    }

    const nextStatus = String(actionStatus || '').trim().toUpperCase();
    if (!ALLOWED_ACTION_STATUSES.has(nextStatus)) {
      return jsonError('Status tiket tindak lanjut harus OPEN, IN_PROGRESS, atau CLOSED.', 400);
    }

    const existingRec = await db.get(
      `SELECT r.*, k.department_id, k.code as kpi_code
       FROM kpi_monthly_records r
       JOIN kpi_dictionary k ON k.id = r.kpi_id
       WHERE r.id = ?`,
      recordId
    );
    if (!existingRec) {
      return jsonError('Tiket tindak lanjut mitigasi tidak ditemukan.', 404);
    }

    if (user.role === 'DIV_LEADER' && existingRec.department_id !== user.department_id) {
      return jsonError(
        'Akses ditolak (RBAC 403): Anda tidak dapat mengubah tiket mitigasi divisi lain.',
        403
      );
    }

    await db.run(
      `UPDATE kpi_monthly_records
       SET action_status = ?,
           action_pic = ?,
           action_due_date = ?,
           updated_by = ?,
           updated_at = CURRENT_TIMESTAMP::TEXT
       WHERE id = ?`,
      nextStatus,
      actionPic !== undefined ? String(actionPic).trim() : existingRec.action_pic || '',
      actionDueDate !== undefined ? String(actionDueDate).trim() : existingRec.action_due_date || '',
      user.name,
      recordId
    );

    await logAudit({
      actor: user,
      action: 'PICA_STATUS_UPDATE',
      entityType: 'PICA_TICKET',
      entityId: existingRec.kpi_code,
      summary: `Ubah status PICA ${existingRec.kpi_code} (Bulan ${existingRec.period_month}) -> ${nextStatus}`,
      details: { recordId, nextStatus }
    });

    return jsonOk({
      message: `Status tiket mitigasi ${existingRec.kpi_code} (Bulan ${existingRec.period_month}) diperbarui menjadi ${nextStatus}.`
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

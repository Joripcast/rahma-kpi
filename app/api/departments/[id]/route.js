import { db } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function PUT(req, context) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { id: deptId } = await context.params;
    const existing = await db.get(`SELECT * FROM departments WHERE id = ?`, deptId);
    if (!existing) {
      return jsonError('Departemen tidak ditemukan.', 404);
    }

    const body = await parseJsonBody(req);
    const nextCode = body.code && body.code.trim() ? body.code.trim().toUpperCase() : existing.code;
    const nextName = body.name && body.name.trim() ? body.name.trim() : existing.name;
    const nextLeader =
      body.leader_name && body.leader_name.trim() ? body.leader_name.trim() : existing.leader_name;
    const nextDesc =
      body.description !== undefined ? body.description.trim() : existing.description || '';

    const dup = await db.get(
      `SELECT id FROM departments WHERE UPPER(code) = UPPER(?) AND id != ?`,
      nextCode,
      deptId
    );
    if (dup) {
      return jsonError(`Kode departemen "${nextCode}" sudah digunakan departemen lain.`, 409);
    }

    await db.run(
      `UPDATE departments
       SET code = ?, name = ?, leader_name = ?, description = ?
       WHERE id = ?`,
      nextCode,
      nextName,
      nextLeader,
      nextDesc,
      deptId
    );

    const departments = await db.all(
      `SELECT * FROM departments WHERE is_active = 1 ORDER BY code ASC`
    );

    return jsonOk({
      message: `Departemen "${nextCode} — ${nextName}" berhasil diperbarui di seluruh sistem.`,
      departments
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req, context) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { id: deptId } = await context.params;
    const existing = await db.get(`SELECT * FROM departments WHERE id = ?`, deptId);
    if (!existing) {
      return jsonError('Departemen tidak ditemukan.', 404);
    }

    const kpiCount = await db.get(
      `SELECT COUNT(*) as cnt FROM kpi_dictionary WHERE department_id = ?`,
      deptId
    );
    if (kpiCount && Number(kpiCount.cnt) > 0) {
      return jsonError(
        `Departemen "${existing.code}" masih memiliki ${kpiCount.cnt} KPI aktif. Pindahkan atau hapus KPI tersebut terlebih dahulu.`,
        409
      );
    }

    await db.run(`DELETE FROM departments WHERE id = ?`, deptId);
    const departments = await db.all(
      `SELECT * FROM departments WHERE is_active = 1 ORDER BY code ASC`
    );

    return jsonOk({
      message: `Departemen "${existing.code} — ${existing.name}" berhasil dihapus.`,
      departments
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

import { db } from '../../../../src/db.js';
import {
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor
} from '../../../../src/engine.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function PUT(req, context) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { id: kpiId } = await context.params;
    const body = await parseJsonBody(req);
    const existing = await db.get(`SELECT * FROM kpi_dictionary WHERE id = ?`, kpiId);
    if (!existing) {
      return jsonError('KPI tidak ditemukan.', 404);
    }

    const {
      code = existing.code,
      title = existing.title,
      unit = existing.unit,
      weight = existing.weight,
      polarity = existing.polarity,
      ytd_method = existing.ytd_method,
      red_threshold = existing.red_threshold,
      yellow_threshold = existing.yellow_threshold,
      cap_score = existing.cap_score,
      baseline_target = existing.baseline_target,
      kpi_scope = existing.kpi_scope || 'DEPARTMENT',
      is_cla = existing.is_cla || 0,
      strategic_initiative = existing.strategic_initiative || '',
      attributeIds
    } = body;

    const normalizedScope = ['COMPANY', 'DEPARTMENT', 'HYBRID'].includes(String(kpi_scope).toUpperCase())
      ? String(kpi_scope).toUpperCase()
      : existing.kpi_scope || 'DEPARTMENT';

    await db.run(
      `UPDATE kpi_dictionary
       SET code = ?, title = ?, unit = ?, weight = ?, polarity = ?, ytd_method = ?,
           red_threshold = ?, yellow_threshold = ?, cap_score = ?, baseline_target = ?,
           kpi_scope = ?, is_cla = ?, strategic_initiative = ?
       WHERE id = ?`,
      code.trim().toUpperCase(),
      title.trim(),
      unit.trim(),
      Number(weight),
      polarity,
      ytd_method,
      Number(red_threshold),
      Number(yellow_threshold),
      Number(cap_score),
      Number(baseline_target),
      normalizedScope,
      is_cla ? 1 : 0,
      String(strategic_initiative || '').trim(),
      kpiId
    );

    if (Array.isArray(attributeIds)) {
      await db.run(`DELETE FROM kpi_attribute_assignments WHERE kpi_id = ?`, kpiId);
      for (const attrId of attributeIds) {
        await db.run(
          `INSERT OR IGNORE INTO kpi_attribute_assignments (kpi_id, attribute_id) VALUES (?, ?)`,
          kpiId,
          attrId
        );
      }
    }

    const records = await db.all(`SELECT * FROM kpi_monthly_records WHERE kpi_id = ?`, kpiId);
    for (const r of records) {
      if (r.actual_value !== null && r.actual_value !== undefined) {
        const ach = calculateAchievementPct(
          r.target_value,
          r.actual_value,
          polarity,
          Number(cap_score)
        );
        const wScore = calculateWeightedScore(ach, Number(weight));
        const st = classifyStatusColor(ach, Number(red_threshold), Number(yellow_threshold));
        await db.run(
          `UPDATE kpi_monthly_records
           SET achievement_pct = ?, weighted_score = ?, status_color = ?
           WHERE id = ?`,
          ach,
          wScore,
          st,
          r.id
        );
      }
    }

    return jsonOk({
      message: `Konfigurasi KPI "${code}" berhasil diperbarui dan skor histori telah direkalkulasi.`
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req, context) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { id: kpiId } = await context.params;
    const existing = await db.get(`SELECT * FROM kpi_dictionary WHERE id = ?`, kpiId);
    if (!existing) {
      return jsonError('KPI tidak ditemukan.', 404);
    }

    await db.run(`DELETE FROM kpi_dictionary WHERE id = ?`, kpiId);
    return jsonOk({
      message: `KPI "${existing.code}" berhasil dihapus dari Kamus KPI.`
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

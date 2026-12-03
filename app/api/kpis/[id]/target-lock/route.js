import { db, getEnrichedKpis } from '../../../../../src/db.js';
import {
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor
} from '../../../../../src/engine.js';
import { requireAuth } from '../../../../../src/lib/auth.js';
import {
  jsonOk,
  jsonError,
  parseJsonBody,
  handleRouteError
} from '../../../../../src/lib/api-utils.js';

export async function POST(req, context) {
  try {
    const { user, errorResponse } = await requireAuth(req, { forbidExecutive: true });
    if (errorResponse) return errorResponse;

    const params = await context.params;
    const kpiId = params?.id;
    const body = await parseJsonBody(req);
    const {
      action,
      year = 2026,
      month = 11,
      newTarget,
      relock = false
    } = body || {};

    const kpi = await db.get(`SELECT * FROM kpi_dictionary WHERE id = ?`, kpiId);
    if (!kpi) {
      return jsonError('KPI tidak ditemukan di dalam Kamus KPI.', 404);
    }

    if (user.role === 'DIV_LEADER' && kpi.department_id !== user.department_id) {
      return jsonError(
        `Akses ditolak (RBAC 403): Anda hanya diizinkan mengelola KPI milik departemen Anda sendiri (${user.department_code || 'Divisi Anda'}).`,
        403
      );
    }

    if (action === 'LOCK') {
      await db.run(`UPDATE kpi_dictionary SET target_locked = 1 WHERE id = ?`, kpiId);
      const updated = await getEnrichedKpis({ year: Number(year), month: Number(month) });
      return jsonOk({
        success: true,
        targetLocked: true,
        kpi: updated.find((k) => k.id === kpiId) || null
      });
    }

    if (action === 'UNLOCK') {
      await db.run(`UPDATE kpi_dictionary SET target_locked = 0 WHERE id = ?`, kpiId);
      const updated = await getEnrichedKpis({ year: Number(year), month: Number(month) });
      return jsonOk({
        success: true,
        targetLocked: false,
        kpi: updated.find((k) => k.id === kpiId) || null
      });
    }

    if (action === 'REVISE_TARGET') {
      const numYear = Number(year);
      const numMonth = Number(month);
      const numTarget = Number(newTarget);
      if (
        !Number.isInteger(numYear) ||
        numYear < 2020 ||
        numYear > 2100 ||
        !Number.isInteger(numMonth) ||
        numMonth < 1 ||
        numMonth > 12
      ) {
        return jsonError('Periode tahun atau bulan tidak valid.', 400);
      }
      if (newTarget === undefined || newTarget === null || newTarget === '' || !Number.isFinite(numTarget)) {
        return jsonError('Nilai Target revisi harus berupa angka yang valid.', 400);
      }

      for (let m = numMonth; m <= 12; m++) {
        const existing = await db.get(
          `SELECT * FROM kpi_monthly_records WHERE kpi_id = ? AND period_year = ? AND period_month = ?`,
          kpiId,
          numYear,
          m
        );
        if (existing) {
          if (existing.is_locked) continue;
          const hasActual = existing.actual_value !== null && existing.actual_value !== undefined;
          const achPct = hasActual
            ? calculateAchievementPct(numTarget, Number(existing.actual_value), kpi.polarity, kpi.cap_score)
            : null;
          const wScore = hasActual ? calculateWeightedScore(achPct, kpi.weight) : null;
          const statusColor = hasActual
            ? classifyStatusColor(achPct, kpi.red_threshold, kpi.yellow_threshold)
            : 'UNREPORTED';

          await db.run(
            `UPDATE kpi_monthly_records
             SET target_value = ?, achievement_pct = ?, weighted_score = ?, status_color = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP::TEXT
             WHERE id = ?`,
            numTarget,
            achPct,
            wScore,
            statusColor,
            user.name,
            existing.id
          );
        } else {
          const recId = `rec-${kpiId}-${numYear}-${m}`;
          await db.run(
            `INSERT INTO kpi_monthly_records (
               id, kpi_id, period_year, period_month, target_value, actual_value,
               achievement_pct, weighted_score, status_color, updated_by
             ) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, 'UNREPORTED', ?)`,
            recId,
            kpiId,
            numYear,
            m,
            numTarget,
            user.name
          );
        }
      }

      if (relock) {
        await db.run(`UPDATE kpi_dictionary SET target_locked = 1 WHERE id = ?`, kpiId);
      }

      const updated = await getEnrichedKpis({ year: numYear, month: numMonth });
      return jsonOk({
        success: true,
        revisedFromMonth: numMonth,
        revisedToMonth: 12,
        newTarget: numTarget,
        targetLocked: Boolean(relock),
        kpi: updated.find((k) => k.id === kpiId) || null
      });
    }

    return jsonError('Aksi target-lock tidak dikenali. Gunakan LOCK, UNLOCK, atau REVISE_TARGET.', 400);
  } catch (err) {
    return handleRouteError(err);
  }
}

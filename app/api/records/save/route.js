import { db, getEnrichedKpis, logAudit } from '../../../../src/db.js';
import {
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor,
  validateMitigationGate
} from '../../../../src/engine.js';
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
    const {
      kpiId,
      year = 2026,
      month = 11,
      targetValue,
      actualValue,
      problemIdentification = '',
      correctiveAction = '',
      needSupport = '',
      picaCode = '',
      actionPic = '',
      actionDueDate = '',
      actionStatus = 'OPEN',
      mitigationTagIds = [],
      isDraft = false
    } = body;
    const updatedBy = user.name;

    const kpi = await db.get(`SELECT * FROM kpi_dictionary WHERE id = ?`, kpiId);
    if (!kpi) {
      return jsonError('KPI tidak ditemukan di dalam Kamus KPI.', 404);
    }

    if (user.role === 'DIV_LEADER' && kpi.department_id !== user.department_id) {
      return jsonError(
        `Akses ditolak (RBAC 403): Anda hanya diizinkan menginput KPI milik departemen Anda sendiri (${user.department_code || 'Divisi Anda'}).`,
        403
      );
    }

    const numYear = Number(year);
    const numMonth = Number(month);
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

    const existing = await db.get(
      `SELECT * FROM kpi_monthly_records WHERE kpi_id = ? AND period_year = ? AND period_month = ?`,
      kpiId,
      numYear,
      numMonth
    );

    if (existing && existing.is_locked) {
      return jsonError('Periode pelaporan untuk KPI ini telah dikunci oleh Divisi CPMD.', 423);
    }

    const currentSavedTarget = existing ? Number(existing.target_value) : Number(kpi.baseline_target);
    const effectiveTarget =
      targetValue !== undefined && targetValue !== null && targetValue !== ''
        ? Number(targetValue)
        : currentSavedTarget;

    if (
      Number(kpi.target_locked) === 1 &&
      targetValue !== undefined &&
      targetValue !== null &&
      targetValue !== '' &&
      Number(targetValue) !== currentSavedTarget
    ) {
      return jsonError(
        'Target KPI ini sedang dikunci untuk tahun berjalan. Buka kunci target terlebih dahulu sebelum mengubah nilai target.',
        423
      );
    }

    if (!Number.isFinite(effectiveTarget)) {
      return jsonError('Nilai Target KPI harus berupa angka yang valid.', 400);
    }

    const hasActual = actualValue !== undefined && actualValue !== null && actualValue !== '';
    const numericActual = hasActual ? Number(actualValue) : null;
    if (hasActual && !Number.isFinite(numericActual)) {
      return jsonError('Nilai Actual KPI harus berupa angka yang valid.', 400);
    }

    const achievementPct = hasActual
      ? calculateAchievementPct(effectiveTarget, numericActual, kpi.polarity, kpi.cap_score)
      : null;
    const weightedScore = hasActual ? calculateWeightedScore(achievementPct, kpi.weight) : null;
    const statusColor = hasActual
      ? classifyStatusColor(achievementPct, kpi.red_threshold, kpi.yellow_threshold)
      : 'UNREPORTED';

    const normalizedActionStatus = String(actionStatus || 'OPEN').trim().toUpperCase();
    if (!ALLOWED_ACTION_STATUSES.has(normalizedActionStatus)) {
      return jsonError('Status tiket tindak lanjut harus OPEN, IN_PROGRESS, atau CLOSED.', 400);
    }

    const gateResult = validateMitigationGate({
      statusColor,
      problemIdentification,
      correctiveAction,
      needSupport,
      actionPic,
      actionDueDate,
      actionStatus: normalizedActionStatus,
      requireTicketFields: true,
      isDraft: Boolean(isDraft)
    });

    if (!gateResult.valid) {
      return jsonError(
        'GERBANG LOGIKA MITIGASI AKTIF: Status performa MERAH wajib melengkapi data mitigasi.',
        422,
        {
          gateBlocked: true,
          statusColor,
          achievementPct,
          validationErrors: gateResult.errors
        }
      );
    }

    const tagsJson = JSON.stringify(Array.isArray(mitigationTagIds) ? mitigationTagIds : []);

    if (existing) {
      await db.run(
        `UPDATE kpi_monthly_records
         SET target_value = ?,
             actual_value = ?,
             achievement_pct = ?,
             weighted_score = ?,
             status_color = ?,
             problem_identification = ?,
             corrective_action = ?,
             need_support = ?,
             mitigation_tags = ?,
             pica_code = ?,
             action_pic = ?,
             action_due_date = ?,
             action_status = ?,
             is_draft = ?,
             updated_by = ?,
             updated_at = CURRENT_TIMESTAMP::TEXT
         WHERE id = ?`,
        effectiveTarget,
        numericActual,
        achievementPct,
        weightedScore,
        statusColor,
        problemIdentification.trim(),
        correctiveAction.trim(),
        needSupport.trim(),
        tagsJson,
        String(picaCode || '').trim(),
        String(actionPic || '').trim(),
        String(actionDueDate || '').trim(),
        normalizedActionStatus,
        isDraft ? 1 : 0,
        updatedBy,
        existing.id
      );
    } else {
      const recId = `rec-${kpiId}-${numYear}-${numMonth}`;
      await db.run(
        `INSERT INTO kpi_monthly_records (
          id, kpi_id, period_year, period_month, target_value, actual_value,
          achievement_pct, weighted_score, status_color,
          problem_identification, corrective_action, need_support, mitigation_tags,
          pica_code, action_pic, action_due_date, action_status,
          is_draft, is_locked, updated_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        recId,
        kpiId,
        numYear,
        numMonth,
        effectiveTarget,
        numericActual,
        achievementPct,
        weightedScore,
        statusColor,
        problemIdentification.trim(),
        correctiveAction.trim(),
        needSupport.trim(),
        tagsJson,
        String(picaCode || '').trim(),
        String(actionPic || '').trim(),
        String(actionDueDate || '').trim(),
        normalizedActionStatus,
        isDraft ? 1 : 0,
        updatedBy
      );
    }

    const deptKpis = await getEnrichedKpis({
      departmentId: kpi.department_id,
      year: numYear,
      month: numMonth
    });
    const updatedKpi = deptKpis.find((item) => item.id === kpiId);

    await logAudit({
      actor: user,
      action: isDraft ? 'KPI_SAVE_DRAFT' : 'KPI_SUBMIT',
      entityType: 'KPI_RECORD',
      entityId: kpi.code,
      summary: `${isDraft ? 'Draft' : 'Submit'} ${kpi.code} (${numMonth}/${numYear}): Actual ${numericActual}, Ach ${achievementPct}% (${statusColor})`,
      details: { kpiId, year: numYear, month: numMonth, actual: numericActual, achievementPct, statusColor, picaCode }
    });

    return jsonOk({
      message: isDraft
        ? 'Draft realisasi KPI berhasil disimpan otomatis.'
        : 'Laporan realisasi KPI berhasil disubmit.',
      kpi: updatedKpi
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

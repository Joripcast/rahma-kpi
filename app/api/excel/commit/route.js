import { db } from '../../../../src/db.js';
import { parseXlsxBuffer } from '../../../../src/xlsx.js';
import { validateExcelImportRows } from '../../../../src/excel-import.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const { user, errorResponse } = await requireAuth(req, { forbidExecutive: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const numYear = Number(body.year || 2026);
    const numMonth = Number(body.month || 11);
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

    const fileBase64 = String(body.fileBase64 || '').trim();
    if (!fileBase64) {
      return jsonError('Berkas Excel (.xlsx) wajib diunggah.', 400);
    }

    let parsedSheet;
    try {
      const cleanB64 = fileBase64.includes(',') ? fileBase64.split(',').pop() : fileBase64;
      const buffer = Buffer.from(cleanB64, 'base64');
      parsedSheet = parseXlsxBuffer(buffer);
    } catch (parseErr) {
      return jsonError(
        `Gagal membaca berkas .xlsx: ${parseErr.message || 'Format berkas tidak valid.'}`,
        400
      );
    }

    const [kpis, existingRows] = await Promise.all([
      db.all(
        `SELECT k.*, d.code as department_code
         FROM kpi_dictionary k
         JOIN departments d ON d.id = k.department_id
         WHERE k.is_active = 1`
      ),
      db.all(
        `SELECT * FROM kpi_monthly_records WHERE period_year = ? AND period_month = ?`,
        numYear,
        numMonth
      )
    ]);
    const existingByKpi = new Map(existingRows.map((r) => [r.kpi_id, r]));

    const validation = validateExcelImportRows({
      rows: parsedSheet.rows,
      kpis,
      existingRecordsByKpiId: existingByKpi,
      authUser: user
    });

    if (validation.fatalError) {
      return jsonError(validation.fatalError, 400);
    }

    if (!validation.summary.canCommit) {
      return jsonError(
        validation.summary.errorCount > 0
          ? `Commit ditolak: terdapat ${validation.summary.errorCount} baris yang gagal validasi Dry-Run.`
          : 'Commit ditolak: tidak ada baris KPI yang memiliki nilai Actual untuk diimpor.',
        422,
        validation
      );
    }

    const validRows = validation.rows.filter((r) => r.status === 'VALID');
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      for (const r of validRows) {
        const existing = existingByKpi.get(r.kpiId);
        if (existing) {
          await client.query(
            `UPDATE kpi_monthly_records
             SET target_value = $1,
                 actual_value = $2,
                 achievement_pct = $3,
                 weighted_score = $4,
                 status_color = $5,
                 problem_identification = $6,
                 corrective_action = $7,
                 need_support = $8,
                 is_draft = 0,
                 updated_by = $9,
                 updated_at = CURRENT_TIMESTAMP::TEXT
             WHERE id = $10`,
            [
              r.targetValue,
              r.actualValue,
              r.achievementPct,
              r.weightedScore,
              r.statusColor,
              r.problemIdentification,
              r.correctiveAction,
              r.needSupport,
              user.name,
              existing.id
            ]
          );
        } else {
          const recId = `rec-${r.kpiId}-${numYear}-${numMonth}`;
          await client.query(
            `INSERT INTO kpi_monthly_records (
              id, kpi_id, period_year, period_month, target_value, actual_value,
              achievement_pct, weighted_score, status_color,
              problem_identification, corrective_action, need_support, mitigation_tags,
              is_draft, is_locked, updated_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, '[]', 0, 0, $13)`,
            [
              recId,
              r.kpiId,
              numYear,
              numMonth,
              r.targetValue,
              r.actualValue,
              r.achievementPct,
              r.weightedScore,
              r.statusColor,
              r.problemIdentification,
              r.correctiveAction,
              r.needSupport,
              user.name
            ]
          );
        }
      }
      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK').catch(() => {});
      throw txErr;
    } finally {
      client.release();
    }

    return jsonOk({
      message: `Smart Excel Import berhasil: ${validRows.length} indikator KPI telah disimpan ke PostgreSQL.`,
      importedCount: validRows.length
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

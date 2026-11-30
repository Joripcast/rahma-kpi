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

    return jsonOk({
      message: validation.summary.canCommit
        ? `Dry-Run berhasil: ${validation.summary.validCount} baris KPI valid dan siap disimpan ke PostgreSQL.`
        : `Dry-Run mendeteksi ${validation.summary.errorCount} baris bermasalah. Perbaiki berkas Excel sebelum commit.`,
      sheetName: parsedSheet.sheetName,
      ...validation
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

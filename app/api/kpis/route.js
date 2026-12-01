import { db, getEnrichedKpis } from '../../../src/db.js';
import { requireAuth } from '../../../src/lib/auth.js';
import {
  ALLOWED_POLARITIES,
  ALLOWED_YTD_METHODS,
  jsonOk,
  jsonError,
  parseJsonBody,
  handleRouteError
} from '../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const departmentId = searchParams.get('departmentId') || 'ALL';
    const year = Number(searchParams.get('year') || 2026);
    const month = Number(searchParams.get('month') || 11);

    const kpis = await getEnrichedKpis({ departmentId, year, month });
    return jsonOk({ kpis });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const {
      department_id,
      code,
      title,
      unit = '%',
      weight = 20,
      polarity = 'MAXIMIZE',
      ytd_method = 'SUM',
      red_threshold = 85,
      yellow_threshold = 100,
      cap_score = 120,
      baseline_target = 100,
      kpi_scope = 'DEPARTMENT',
      is_cla = 0,
      strategic_initiative = '',
      attributeIds = []
    } = body;

    const normalizedScope = ['COMPANY', 'DEPARTMENT', 'HYBRID'].includes(String(kpi_scope).toUpperCase())
      ? String(kpi_scope).toUpperCase()
      : 'DEPARTMENT';
    const normalizedCla = is_cla ? 1 : 0;

    if (!department_id || !code || !title) {
      return jsonError('Departemen, Kode KPI, dan Nama KPI wajib diisi.', 400);
    }
    if (!ALLOWED_POLARITIES.has(polarity) || !ALLOWED_YTD_METHODS.has(ytd_method)) {
      return jsonError('Nilai Polaritas atau Metode YTD tidak valid.', 400);
    }
    if (!Number.isFinite(Number(weight)) || Number(weight) <= 0 || Number(weight) > 100) {
      return jsonError('Bobot KPI harus berupa angka antara 0.5% hingga 100%.', 400);
    }

    const dup = await db.get(
      `SELECT id FROM kpi_dictionary WHERE UPPER(code) = UPPER(?)`,
      code.trim()
    );
    if (dup) {
      return jsonError(`Kode KPI "${code.trim()}" sudah terdaftar.`, 409);
    }

    const kpiId = `kpi-${Date.now()}`;
    await db.run(
      `INSERT INTO kpi_dictionary (
        id, department_id, code, title, unit, weight, polarity, ytd_method,
        red_threshold, yellow_threshold, cap_score, baseline_target, fiscal_year,
        kpi_scope, is_cla, strategic_initiative
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2026, ?, ?, ?)`,
      kpiId,
      department_id,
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
      normalizedCla,
      String(strategic_initiative || '').trim()
    );

    for (const attrId of attributeIds) {
      await db.run(
        `INSERT OR IGNORE INTO kpi_attribute_assignments (kpi_id, attribute_id) VALUES (?, ?)`,
        kpiId,
        attrId
      );
    }

    for (let m = 1; m <= 12; m++) {
      await db.run(
        `INSERT INTO kpi_monthly_records (
          id, kpi_id, period_year, period_month, target_value, actual_value, status_color
        ) VALUES (?, ?, 2026, ?, ?, NULL, 'UNREPORTED')`,
        `rec-${kpiId}-2026-${m}`,
        kpiId,
        m,
        Number(baseline_target)
      );
    }

    return jsonOk(
      {
        message: `KPI "${code.trim().toUpperCase()} - ${title.trim()}" berhasil ditambahkan ke Kamus KPI.`
      },
      201
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

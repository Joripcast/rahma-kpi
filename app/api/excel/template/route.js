import { NextResponse } from 'next/server';
import { db, getEnrichedKpis } from '../../../../src/db.js';
import { buildKpiExcelTemplateBuffer } from '../../../../src/excel-import.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonError, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { user, errorResponse } = await requireAuth(req, { forbidExecutive: true });
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = Number(searchParams.get('year') || 2026);
    const month = Number(searchParams.get('month') || 11);
    if (
      !Number.isInteger(year) ||
      year < 2020 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return jsonError('Periode tahun atau bulan tidak valid.', 400);
    }

    const requestedDept = searchParams.get('departmentId') || 'ALL';
    const departmentId =
      user.role === 'DIV_LEADER' && user.department_id ? user.department_id : requestedDept;

    const kpis = await getEnrichedKpis({ departmentId, year, month });
    let departmentLabel = 'Semua Divisi';
    if (departmentId !== 'ALL') {
      const deptRow = await db.get(`SELECT code, name FROM departments WHERE id = ?`, departmentId);
      if (deptRow) departmentLabel = `${deptRow.code} — ${deptRow.name}`;
    }

    const xlsxBuf = buildKpiExcelTemplateBuffer({
      kpis,
      year,
      month,
      departmentLabel
    });

    const fileTag =
      departmentId !== 'ALL' && kpis[0]?.department_code ? kpis[0].department_code : 'ALL';
    const fileName = `RAHMA-Template-KPI-${fileTag}-${year}-${String(month).padStart(2, '0')}.xlsx`;

    return new NextResponse(xlsxBuf, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Content-Length': String(xlsxBuf.length),
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

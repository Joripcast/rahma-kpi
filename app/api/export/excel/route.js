import { getDashboardSummary } from '../../../../src/db.js';
import { buildXlsxBuffer } from '../../../../src/xlsx.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { handleRouteError } from '../../../../src/lib/api-utils.js';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export async function GET(req) {
  try {
    const { user, errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const { searchParams } = new URL(req.url);
    const year = Number(searchParams.get('year')) || 2026;
    const month = Number(searchParams.get('month')) || 11;
    const mode = searchParams.get('mode') === 'YTD' ? 'YTD' : 'MONTHLY';

    const summary = await getDashboardSummary({ year, month, mode });
    const isYtd = mode === 'YTD';

    const visibleKpis =
      user.role === 'DIV_LEADER' && user.department_id
        ? summary.kpis.filter((k) => k.department_id === user.department_id)
        : summary.kpis;

    const kpiRows = [
      [
        'Kode KPI',
        'Nama Indikator',
        'Divisi',
        'Scope',
        'CLA GSI 2026',
        'Bobot (%)',
        'Polaritas',
        'Metode YTD',
        'Plan / Target',
        'Actual',
        'Capaian (%)',
        'Skor Bobot',
        'Status',
        'Capaian YTD (%)',
        'Status YTD',
        'MoM Delta (%)'
      ]
    ];

    const picaRows = [
      [
        'Kode PICA',
        'Periode',
        'Divisi',
        'Kode KPI',
        'Nama Indikator',
        'Problem Identification',
        'Corrective Action',
        'Need Support',
        'PIC',
        'Due Date',
        'Status Progres',
        'Carry-Over'
      ]
    ];

    for (const k of visibleKpis) {
      const cur = k.current || {};
      const activePlan = isYtd ? k.ytd?.ytdTarget ?? cur.target_value : cur.target_value;
      const activeActual = isYtd ? k.ytd?.ytdActual ?? cur.actual_value : cur.actual_value;
      const activeAch = isYtd ? k.ytd?.ytdAchievementPct : cur.achievement_pct;
      const activeWeight = isYtd ? k.ytd?.ytdWeightedScore : cur.weighted_score;
      const activeStatus = isYtd ? k.ytd?.ytdStatusColor : cur.status_color;

      kpiRows.push([
        k.code,
        k.title,
        k.department_code,
        k.kpi_scope || 'DEPARTMENT',
        k.is_cla ? 'Ya (*)' : 'Tidak',
        k.weight,
        k.polarity,
        k.ytd_method,
        activePlan ?? '',
        activeActual ?? '',
        activeAch ?? '',
        activeWeight ?? '',
        activeStatus || 'UNREPORTED',
        k.ytd?.ytdAchievementPct ?? '',
        k.ytd?.ytdStatusColor || 'UNREPORTED',
        k.momDeltaPct ?? ''
      ]);

      const hasCurPica =
        cur.status_color === 'RED' ||
        String(cur.problem_identification || '').trim().length > 0 ||
        String(cur.corrective_action || '').trim().length > 0 ||
        String(cur.pica_code || '').trim().length > 0;

      if (hasCurPica) {
        picaRows.push([
          String(cur.pica_code || '').trim() || `PICA-${k.code}-${SHORT_MONTHS[month - 1].toUpperCase()}`,
          `${SHORT_MONTHS[month - 1]} ${year}`,
          k.department_code,
          k.code,
          k.title,
          cur.problem_identification || '-',
          cur.corrective_action || '-',
          cur.need_support || '-',
          cur.action_pic || k.leader_name || '-',
          cur.action_due_date || '-',
          (cur.action_status || 'OPEN').toUpperCase(),
          'Bulan Berjalan'
        ]);
      }

      for (const co of k.carryOverMitigations || []) {
        if (Number(co.period_month) === Number(month) && Number(co.period_year) === Number(year)) continue;
        picaRows.push([
          String(co.pica_code || '').trim() || `PICA-${k.code}-${SHORT_MONTHS[(co.period_month || 1) - 1].toUpperCase()}`,
          `${SHORT_MONTHS[(co.period_month || 1) - 1]} ${co.period_year}`,
          k.department_code,
          k.code,
          k.title,
          co.problem_identification || '-',
          co.corrective_action || '-',
          co.need_support || '-',
          co.action_pic || k.leader_name || '-',
          co.action_due_date || '-',
          (co.action_status || 'OPEN').toUpperCase(),
          'Carry-Over'
        ]);
      }
    }

    const buffer = buildXlsxBuffer([
      { name: 'Rekap KPI', rows: kpiRows },
      { name: 'Monitoring PICA', rows: picaRows }
    ]);

    const fileName = `RAHMA-Rekap-KPI-PICA-${year}-${String(month).padStart(2, '0')}-${mode}.xlsx`;
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

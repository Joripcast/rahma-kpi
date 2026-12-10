import crypto from 'node:crypto';
import { NextResponse } from 'next/server.js';
import { db, initDatabase } from '../../../../../src/db.js';
import {
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor
} from '../../../../../src/engine.js';
import { verifyBridgeRequest } from '../../../../../src/lib/bridge.js';

const ALLOWED_EVENT_TYPES = new Set([
  'preston.kpi.monthly_snapshot',
  'derby.kpi.monthly_snapshot'
]);
const ALLOWED_DEPARTMENTS = new Set(['HCGA', 'ITDT']);
const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

export async function POST(req) {
  let rawBody = '';
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: 'Body permintaan tidak dapat dibaca.' }, { status: 400 });
  }

  const authCheck = verifyBridgeRequest(req.headers, rawBody);
  if (!authCheck.ok) {
    return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody || '{}');
  } catch {
    return NextResponse.json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
  }

  const eventType = String(payload.eventType || '').trim();
  const departmentCode = String(payload.departmentCode || '').trim().toUpperCase();
  const kpiCode = String(payload.kpiCode || '').trim().toUpperCase();
  const year = Number(payload.year);
  const month = Number(payload.month);
  const actual = Number(payload.actual);

  if (!ALLOWED_EVENT_TYPES.has(eventType)) {
    return NextResponse.json(
      { error: 'eventType tidak didukung. Gunakan preston.kpi.monthly_snapshot atau derby.kpi.monthly_snapshot.' },
      { status: 400 }
    );
  }
  if (!ALLOWED_DEPARTMENTS.has(departmentCode)) {
    return NextResponse.json(
      { error: 'departmentCode tidak diizinkan untuk Bridge Sync (hanya HCGA atau ITDT).' },
      { status: 400 }
    );
  }
  if (!kpiCode || !Number.isInteger(year) || year < 2020 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isFinite(actual)) {
    return NextResponse.json(
      { error: 'Parameter kpiCode, year, month, dan actual wajib valid.' },
      { status: 400 }
    );
  }

  await initDatabase();
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    // Idempotency gate: claim event_id atomically inside the transaction
    const eventInsert = await client.query(
      `INSERT INTO processed_bridge_events (event_id, source_app, event_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (event_id) DO NOTHING
       RETURNING event_id`,
      [authCheck.eventId, authCheck.source, eventType]
    );

    if (eventInsert.rowCount === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({
        ok: true,
        duplicate: true,
        eventId: authCheck.eventId
      });
    }

    const kpiRes = await client.query(
      `SELECT k.*, d.code AS dept_code
       FROM kpi_dictionary k
       JOIN departments d ON d.id = k.department_id
       WHERE UPPER(k.code) = $1 AND UPPER(d.code) = $2
       LIMIT 1`,
      [kpiCode, departmentCode]
    );

    if (kpiRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: `Indikator KPI "${kpiCode}" pada departemen "${departmentCode}" tidak ditemukan.` },
        { status: 404 }
      );
    }

    const kpi = kpiRes.rows[0];
    const existingRes = await client.query(
      `SELECT * FROM kpi_monthly_records
       WHERE kpi_id = $1 AND period_year = $2 AND period_month = $3
       LIMIT 1`,
      [kpi.id, year, month]
    );
    const existing = existingRes.rows[0] || null;

    if (existing && Number(existing.is_locked) === 1) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        { error: 'Periode pelaporan untuk KPI ini telah dikunci oleh Divisi CPMD.' },
        { status: 423 }
      );
    }

    const effectiveTarget = existing ? Number(existing.target_value) : Number(kpi.baseline_target);
    const achievementPct = calculateAchievementPct(effectiveTarget, actual, kpi.polarity, kpi.cap_score);
    const weightedScore = calculateWeightedScore(achievementPct, kpi.weight);
    const statusColor = classifyStatusColor(achievementPct);

    const recordId = existing ? existing.id : `rec-${crypto.randomUUID().slice(0, 8)}`;
    const defaultPicaCode = `PICA-${kpi.code}-${MONTH_ABBR[month - 1] || String(month).padStart(2, '0')}`;
    const nextPicaCode =
      statusColor === 'RED'
        ? (existing?.pica_code && existing.pica_code.trim() ? existing.pica_code : defaultPicaCode)
        : existing?.pica_code || '';
    const nextActionStatus =
      statusColor === 'RED'
        ? (existing?.action_status === 'IN_PROGRESS' || existing?.action_status === 'CLOSED'
            ? existing.action_status
            : 'OPEN')
        : existing?.action_status || 'OPEN';
    const nextProblem =
      statusColor === 'RED' && !(existing?.problem_identification || '').trim()
        ? `[GSI Bridge: ${authCheck.source}] Capaian otomatis tercatat ${achievementPct}% (< 85%). Perlu identifikasi akar masalah & mitigasi PICA.`
        : existing?.problem_identification || '';

    const updatedBy = `GSI Bridge (${authCheck.source})`;

    await client.query(
      `INSERT INTO kpi_monthly_records (
         id, kpi_id, period_year, period_month, target_value, actual_value,
         achievement_pct, weighted_score, status_color,
         problem_identification, corrective_action, need_support, mitigation_tags,
         pica_code, action_pic, action_due_date, action_status,
         is_draft, is_locked, updated_by, updated_at
       ) VALUES (
         $1, $2, $3, $4, $5, $6,
         $7, $8, $9,
         $10, $11, $12, $13,
         $14, $15, $16, $17,
         0, 0, $18, CURRENT_TIMESTAMP::TEXT
       )
       ON CONFLICT (kpi_id, period_year, period_month) DO UPDATE SET
         actual_value = EXCLUDED.actual_value,
         achievement_pct = EXCLUDED.achievement_pct,
         weighted_score = EXCLUDED.weighted_score,
         status_color = EXCLUDED.status_color,
         problem_identification = EXCLUDED.problem_identification,
         pica_code = EXCLUDED.pica_code,
         action_status = EXCLUDED.action_status,
         is_draft = 0,
         updated_by = EXCLUDED.updated_by,
         updated_at = CURRENT_TIMESTAMP::TEXT`,
      [
        recordId,
        kpi.id,
        year,
        month,
        effectiveTarget,
        actual,
        achievementPct,
        weightedScore,
        statusColor,
        nextProblem,
        existing?.corrective_action || '',
        existing?.need_support || '',
        existing?.mitigation_tags || '[]',
        nextPicaCode,
        existing?.action_pic || '',
        existing?.action_due_date || '',
        nextActionStatus,
        updatedBy
      ]
    );

    await client.query('COMMIT');

    return NextResponse.json({
      ok: true,
      duplicate: false,
      eventId: authCheck.eventId,
      sourceApp: authCheck.source,
      departmentCode,
      kpiCode,
      year,
      month,
      actual,
      achievementPct,
      weightedScore,
      statusColor,
      mitigationRequired: statusColor === 'RED'
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[GSI Bridge kpi-sync error]', err);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat memproses sinkronisasi KPI.' },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

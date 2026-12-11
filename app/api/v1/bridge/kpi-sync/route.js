import crypto from 'node:crypto';
import { db, initDatabase } from '../../../../../src/db.js';
import {
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor
} from '../../../../../src/engine.js';
import { verifyBridgeRequest } from '../../../../../src/lib/bridge.js';
import { jsonOk, jsonError, handleRouteError } from '../../../../../src/lib/api-utils.js';

const ALLOWED_EVENT_TYPES = new Set([
  'preston.kpi.monthly_snapshot',
  'derby.kpi.monthly_snapshot'
]);
const ALLOWED_BRIDGE_DEPTS = new Set(['HCGA', 'ITDT']);

export async function POST(req) {
  try {
    const phase = Number.parseInt(process.env.RAHMA_ROLLOUT_PHASE || '1', 10);
    if (!Number.isInteger(phase) || phase < 4) {
      return jsonError('Fitur GSI Fleet Bridge hanya tersedia pada Fase 4.', 403);
    }

    const rawBody = await req.text();
    const authRes = verifyBridgeRequest({ headers: req.headers, rawBody });
    if (!authRes.ok) {
      return jsonError(authRes.error, authRes.status || 401);
    }

    let body;
    try {
      body = rawBody ? JSON.parse(rawBody) : {};
    } catch {
      return jsonError('Payload JSON GSI Bridge tidak valid.', 400);
    }

    const eventType = String(body.eventType || '').trim();
    const departmentCode = String(body.departmentCode || '').trim().toUpperCase();
    const kpiCode = String(body.kpiCode || '').trim();
    const year = Number(body.year);
    const month = Number(body.month);
    const numericActual = Number(body.actual);

    if (!ALLOWED_EVENT_TYPES.has(eventType)) {
      return jsonError(`Tipe event "${eventType || '-'}" tidak didukung.`, 400);
    }
    if (!ALLOWED_BRIDGE_DEPTS.has(departmentCode)) {
      return jsonError(
        `Departemen "${departmentCode || '-'}" tidak diizinkan untuk sinkronisasi bridge (hanya HCGA atau ITDT).`,
        400
      );
    }
    if (!kpiCode) {
      return jsonError('Kode indikator KPI (kpiCode) wajib diisi.', 400);
    }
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
    if (!Number.isFinite(numericActual)) {
      return jsonError('Nilai realisasi (actual) harus berupa angka yang valid.', 400);
    }

    await initDatabase();
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const eventInsert = await client.query(
        `INSERT INTO processed_bridge_events (event_id, source_app, event_type)
         VALUES ($1, $2, $3)
         ON CONFLICT (event_id) DO NOTHING
         RETURNING event_id`,
        [authRes.eventId, authRes.source, eventType]
      );

      if (eventInsert.rowCount === 0) {
        await client.query('COMMIT');
        return jsonOk({
          ok: true,
          duplicate: true,
          eventId: authRes.eventId,
          source: authRes.source,
          eventType
        });
      }

      const kpiRes = await client.query(
        `SELECT k.*, d.code AS department_code
         FROM kpi_dictionary k
         JOIN departments d ON d.id = k.department_id
         WHERE UPPER(k.code) = UPPER($1) AND UPPER(d.code) = UPPER($2)
         LIMIT 1`,
        [kpiCode, departmentCode]
      );

      if (kpiRes.rowCount === 0) {
        await client.query('ROLLBACK');
        return jsonError(
          `Indikator KPI "${kpiCode}" pada departemen "${departmentCode}" tidak ditemukan.`,
          404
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

      if (existing && existing.is_locked) {
        await client.query('ROLLBACK');
        return jsonError('Periode pelaporan untuk KPI ini telah dikunci oleh Divisi CPMD.', 423);
      }

      const effectiveTarget = existing ? Number(existing.target_value) : Number(kpi.baseline_target);
      const achievementPct = calculateAchievementPct(
        effectiveTarget,
        numericActual,
        kpi.polarity,
        kpi.cap_score
      );
      const weightedScore = calculateWeightedScore(achievementPct, kpi.weight);
      const statusColor = classifyStatusColor(achievementPct);
      const mitigationRequired = achievementPct < 85;

      const picaCode =
        existing?.pica_code ||
        (mitigationRequired ? `PICA-${kpi.code}-${String(month).padStart(2, '0')}` : '');
      const problemIdentification =
        existing?.problem_identification ||
        (mitigationRequired
          ? `[GSI Bridge ${authRes.source}] Capaian sinkronisasi (${achievementPct}%) berada di bawah ambang batas 85%; mohon lengkapi analisis akar masalah.`
          : '');
      const correctiveAction = existing?.corrective_action || '';
      const needSupport = existing?.need_support || '';
      const actionPic = existing?.action_pic || '';
      const actionDueDate = existing?.action_due_date || '';
      const actionStatus = mitigationRequired
        ? existing?.action_status === 'IN_PROGRESS'
          ? 'IN_PROGRESS'
          : 'OPEN'
        : existing?.action_status || 'OPEN';
      const mitigationTags = existing?.mitigation_tags || '[]';

      const recordId = existing ? existing.id : `rec-${kpi.id}-${year}-${month}`;

      await client.query(
        `INSERT INTO kpi_monthly_records (
           id, kpi_id, period_year, period_month, target_value, actual_value,
           achievement_pct, weighted_score, status_color,
           problem_identification, corrective_action, need_support, pica_code,
           action_pic, action_due_date, action_status, mitigation_tags,
           is_draft, updated_by, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9,
           $10, $11, $12, $13,
           $14, $15, $16, $17,
           0, $18, CURRENT_TIMESTAMP::TEXT
         )
         ON CONFLICT (kpi_id, period_year, period_month) DO UPDATE SET
           target_value = EXCLUDED.target_value,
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
          numericActual,
          achievementPct,
          weightedScore,
          statusColor,
          problemIdentification,
          correctiveAction,
          needSupport,
          picaCode,
          actionPic,
          actionDueDate,
          actionStatus,
          mitigationTags,
          `GSI Bridge (${authRes.source})`
        ]
      );

      await client.query(
        `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, details_json)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          `audit-${crypto.randomUUID()}`,
          `bridge:${authRes.source.toLowerCase()}`,
          `GSI Bridge (${authRes.source})`,
          'BRIDGE_SYSTEM',
          'BRIDGE_KPI_SYNC',
          'KPI_RECORD',
          recordId,
          `Sinkronisasi bridge ${kpi.department_code} ${kpi.code} (${month}/${year}) = ${numericActual} (${achievementPct}%)`,
          JSON.stringify({
            eventId: authRes.eventId,
            eventType,
            source: authRes.source,
            departmentCode: kpi.department_code,
            kpiCode: kpi.code,
            achievementPct,
            statusColor,
            mitigationRequired
          })
        ]
      );

      await client.query('COMMIT');

      return jsonOk({
        ok: true,
        duplicate: false,
        eventId: authRes.eventId,
        source: authRes.source,
        eventType,
        departmentCode: kpi.department_code,
        kpiCode: kpi.code,
        year,
        month,
        actual: numericActual,
        achievementPct,
        weightedScore,
        statusColor,
        mitigationRequired
      });
    } catch (txErr) {
      await client.query('ROLLBACK').catch(() => {});
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    return handleRouteError(err);
  }
}

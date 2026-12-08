import { db, logAudit } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../../src/lib/api-utils.js';

export async function POST(req) {
  try {
    const { user: actor, errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const snapshot = body?.snapshot && typeof body.snapshot === 'object' ? body.snapshot : body;

    const departments = Array.isArray(snapshot?.departments) ? snapshot.departments : [];
    const attributes = Array.isArray(snapshot?.attributes) ? snapshot.attributes : [];
    const kpis = Array.isArray(snapshot?.kpis) ? snapshot.kpis : [];

    if (departments.length === 0 && kpis.length === 0) {
      return jsonError('Format JSON backup tidak valid (departments / kpis kosong).', 400);
    }

    let restoredDepts = 0;
    let restoredAttrs = 0;
    let restoredKpis = 0;
    let restoredRecords = 0;

    await db.transaction(async (tx) => {
      for (const d of departments) {
        if (!d.id || !d.code || !d.name) continue;
        await tx.run(
          `INSERT INTO departments (id, code, name, leader_name, description)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET
             code = EXCLUDED.code,
             name = EXCLUDED.name,
             leader_name = EXCLUDED.leader_name,
             description = EXCLUDED.description`,
          d.id,
          d.code,
          d.name,
          d.leader_name || '-',
          d.description || ''
        );
        restoredDepts += 1;
      }

      for (const a of attributes) {
        if (!a.id || !a.name || !a.hex_color) continue;
        await tx.run(
          `INSERT INTO kpi_attributes (id, attribute_group, name, hex_color, description)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET
             attribute_group = EXCLUDED.attribute_group,
             name = EXCLUDED.name,
             hex_color = EXCLUDED.hex_color,
             description = EXCLUDED.description`,
          a.id,
          a.attribute_group || 'CUSTOM',
          a.name,
          a.hex_color,
          a.description || ''
        );
        restoredAttrs += 1;
      }

      for (const k of kpis) {
        if (!k.id || !k.department_id || !k.code || !k.title) continue;
        await tx.run(
          `INSERT INTO kpi_dictionary (
             id, department_id, code, title, unit, polarity, ytd_method,
             weight, cap_score, red_threshold, yellow_threshold, baseline_target,
             kpi_scope, strategic_initiative, is_cla, target_locked, fiscal_year
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET
             department_id = EXCLUDED.department_id,
             code = EXCLUDED.code,
             title = EXCLUDED.title,
             unit = EXCLUDED.unit,
             polarity = EXCLUDED.polarity,
             ytd_method = EXCLUDED.ytd_method,
             weight = EXCLUDED.weight,
             cap_score = EXCLUDED.cap_score,
             red_threshold = EXCLUDED.red_threshold,
             yellow_threshold = EXCLUDED.yellow_threshold,
             baseline_target = EXCLUDED.baseline_target,
             kpi_scope = EXCLUDED.kpi_scope,
             strategic_initiative = EXCLUDED.strategic_initiative,
             is_cla = EXCLUDED.is_cla,
             target_locked = EXCLUDED.target_locked`,
          k.id,
          k.department_id,
          k.code,
          k.title,
          k.unit || '%',
          k.polarity || 'MAXIMIZE',
          k.ytd_method || 'AVG',
          Number(k.weight || 0),
          Number(k.cap_score || 120),
          Number(k.red_threshold || 85),
          Number(k.yellow_threshold || 100),
          Number(k.baseline_target || 0),
          k.kpi_scope || 'DEPARTMENT',
          k.strategic_initiative || '',
          k.is_cla ? 1 : 0,
          k.target_locked ? 1 : 0,
          Number(k.fiscal_year || 2026)
        );
        restoredKpis += 1;

        for (const r of k.monthlySeries || []) {
          if (!r.period_year || !r.period_month) continue;
          const recId = r.id || `rec-${k.id}-${r.period_year}-${r.period_month}`;
          await tx.run(
            `INSERT INTO kpi_monthly_records (
               id, kpi_id, period_year, period_month, target_value, actual_value,
               achievement_pct, weighted_score, status_color,
               problem_identification, corrective_action, need_support, mitigation_tags,
               pica_code, action_pic, action_due_date, action_status, is_draft, is_locked, updated_by
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (kpi_id, period_year, period_month) DO UPDATE SET
               target_value = EXCLUDED.target_value,
               actual_value = EXCLUDED.actual_value,
               achievement_pct = EXCLUDED.achievement_pct,
               weighted_score = EXCLUDED.weighted_score,
               status_color = EXCLUDED.status_color,
               problem_identification = EXCLUDED.problem_identification,
               corrective_action = EXCLUDED.corrective_action,
               need_support = EXCLUDED.need_support,
               mitigation_tags = EXCLUDED.mitigation_tags,
               pica_code = EXCLUDED.pica_code,
               action_pic = EXCLUDED.action_pic,
               action_due_date = EXCLUDED.action_due_date,
               action_status = EXCLUDED.action_status,
               is_draft = EXCLUDED.is_draft,
               is_locked = EXCLUDED.is_locked,
               updated_by = EXCLUDED.updated_by`,
            recId,
            k.id,
            Number(r.period_year),
            Number(r.period_month),
            Number(r.target_value ?? k.baseline_target ?? 0),
            r.actual_value === null || r.actual_value === undefined ? null : Number(r.actual_value),
            r.achievement_pct === null || r.achievement_pct === undefined ? null : Number(r.achievement_pct),
            r.weighted_score === null || r.weighted_score === undefined ? null : Number(r.weighted_score),
            r.status_color || 'UNREPORTED',
            r.problem_identification || '',
            r.corrective_action || '',
            r.need_support || '',
            typeof r.mitigation_tags === 'string' ? r.mitigation_tags : JSON.stringify(r.mitigation_tags || []),
            r.pica_code || '',
            r.action_pic || '',
            r.action_due_date || '',
            r.action_status || 'OPEN',
            r.is_draft ? 1 : 0,
            r.is_locked ? 1 : 0,
            r.updated_by || actor.name
          );
          restoredRecords += 1;
        }
      }
    });

    await logAudit({
      actor,
      action: 'BACKUP_RESTORE',
      entityType: 'SYSTEM',
      entityId: 'rahma_kpi',
      summary: `Restore backup JSON (${restoredDepts} divisi, ${restoredKpis} KPI, ${restoredRecords} record)`,
      details: { restoredDepts, restoredAttrs, restoredKpis, restoredRecords }
    });

    return jsonOk({
      message: `Restore berhasil: ${restoredDepts} divisi, ${restoredKpis} KPI, dan ${restoredRecords} record bulanan dipulihkan.`,
      restoredDepts,
      restoredAttrs,
      restoredKpis,
      restoredRecords
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

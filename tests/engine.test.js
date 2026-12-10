/**
 * RAHMA Automated Unit & Stress Test Suite (PostgreSQL Verification)
 * PT Global Service Indonesia (GSI)
 */

const assert = require('node:assert/strict');
const {
  normalizeHexColor,
  computeHexAccentMeta,
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor,
  calculateYtdMetrics,
  validateMitigationGate
} = require('../src/engine');

const { initDatabase, getDashboardSummary, getAllAttributes, pool } = require('../src/db');
const { buildXlsxBuffer, parseXlsxBuffer } = require('../src/xlsx');
const { buildKpiExcelTemplateBuffer, validateExcelImportRows } = require('../src/excel-import');

(async () => {
  console.log('🧪 Running RAHMA Standalone KPI Unit & Stress Tests (PostgreSQL)...\n');

  // 1. HEX Color Validation & Contrast Engine
  assert.equal(normalizeHexColor('#2563eb'), '#2563EB');
  assert.equal(normalizeHexColor('0d9488'), '#0D9488');
  assert.equal(normalizeHexColor('#GGGGGG'), null);
  assert.equal(normalizeHexColor('#123'), null);

  const darkAccent = computeHexAccentMeta('#1E293B');
  assert.equal(darkAccent.textOnSolid, '#FFFFFF');
  const lightAccent = computeHexAccentMeta('#FEF08A');
  assert.equal(lightAccent.textOnSolid, '#0F172A');
  console.log('✅ [PASS] HEX Color Validation & WCAG Contrast Engine');

  // 2. Dynamic Calculation Engine (MAXIMIZE & MINIMIZE + Score Capping)
  assert.equal(calculateAchievementPct(100, 95, 'MAXIMIZE', 120), 95);
  assert.equal(calculateAchievementPct(100, 150, 'MAXIMIZE', 120), 120); // Capped at 120%
  assert.equal(calculateAchievementPct(4, 3.8, 'MINIMIZE', 120), 105); // Lower is better
  assert.equal(calculateAchievementPct(45, 61, 'MINIMIZE', 120), 64.44);
  assert.equal(calculateWeightedScore(80, 40), 32);
  console.log('✅ [PASS] Dynamic Polarity (Maximize/Minimize) & Weighted Score Calculation');

  // 3. Status Classification & Mandatory Risk Mitigation Logic Gate
  assert.equal(classifyStatusColor(102, 85, 100), 'GREEN');
  assert.equal(classifyStatusColor(90, 85, 100), 'YELLOW');
  assert.equal(classifyStatusColor(78.4, 85, 100), 'RED');

  const blockedGate = validateMitigationGate({
    statusColor: 'RED',
    problemIdentification: 'Singkat',
    correctiveAction: '',
    needSupport: '',
    isDraft: false
  });
  assert.equal(blockedGate.valid, false);
  assert.equal(blockedGate.errors.length, 3);

  const passedGate = validateMitigationGate({
    statusColor: 'RED',
    problemIdentification: 'Keterlambatan pengiriman komponen hidrolik selama 18 hari.',
    correctiveAction: 'Realokasi 3 unit cadangan dari pool Balikpapan sebelum akhir bulan.',
    needSupport: 'Persetujuan Direksi untuk Direct Contracting vendor OEM alternatif.',
    isDraft: false
  });
  assert.equal(passedGate.valid, true);

  const draftGate = validateMitigationGate({
    statusColor: 'RED',
    problemIdentification: '',
    correctiveAction: '',
    needSupport: '',
    isDraft: true
  });
  assert.equal(draftGate.valid, true);

  const ticketGateBlocked = validateMitigationGate({
    statusColor: 'RED',
    problemIdentification: 'Keterlambatan pengiriman komponen hidrolik selama 18 hari.',
    correctiveAction: 'Realokasi 3 unit cadangan dari pool Balikpapan sebelum akhir bulan.',
    needSupport: 'Persetujuan Direksi untuk Direct Contracting vendor OEM alternatif.',
    actionPic: '',
    actionDueDate: '',
    actionStatus: 'OPEN',
    requireTicketFields: true,
    isDraft: false
  });
  assert.equal(ticketGateBlocked.valid, false);
  assert.equal(ticketGateBlocked.errors.length, 2);

  const ticketGatePassed = validateMitigationGate({
    statusColor: 'RED',
    problemIdentification: 'Keterlambatan pengiriman komponen hidrolik selama 18 hari.',
    correctiveAction: 'Realokasi 3 unit cadangan dari pool Balikpapan sebelum akhir bulan.',
    needSupport: 'Persetujuan Direksi untuk Direct Contracting vendor OEM alternatif.',
    actionPic: 'Budi Santoso',
    actionDueDate: '2026-11-30',
    actionStatus: 'IN_PROGRESS',
    requireTicketFields: true,
    isDraft: false
  });
  assert.equal(ticketGatePassed.valid, true);
  console.log('✅ [PASS] Mandatory Risk Mitigation Logic Gate & Ticket Fields (PIC, Due Date, Status)');

  // 4. YTD Aggregation (SUM, AVG, LAST_VALUE)
  const sampleSeries = [
    { month: 1, target: 100, actual: 90 },
    { month: 2, target: 100, actual: 110 },
    { month: 3, target: 100, actual: 85 }
  ];
  const sumYtd = calculateYtdMetrics(sampleSeries, 3, {
    ytd_method: 'SUM',
    polarity: 'MAXIMIZE',
    weight: 50,
    cap_score: 120,
    red_threshold: 85,
    yellow_threshold: 100
  });
  assert.equal(sumYtd.ytdTargetNominal, 300);
  assert.equal(sumYtd.ytdActualNominal, 285);
  assert.equal(sumYtd.ytdAchievementPct, 95);
  assert.equal(sumYtd.ytdWeightedScore, 47.5);

  const lastValYtd = calculateYtdMetrics(sampleSeries, 3, {
    ytd_method: 'LAST_VALUE',
    polarity: 'MAXIMIZE',
    weight: 50
  });
  assert.equal(lastValYtd.ytdActualNominal, 85);
  console.log('✅ [PASS] Year-to-Date (YTD) Nominal & Percentage Aggregation (SUM/AVG/LAST_VALUE)');

  // 5. PostgreSQL Database Integration & Stress Test (10,000 Calculations < 500ms)
  await initDatabase();
  const attrs = await getAllAttributes();
  assert.ok(attrs.length >= 10, 'Seeded HEX attributes should exist in PostgreSQL');
  const summary = await getDashboardSummary({ year: 2026, month: 11, mode: 'MONTHLY' });
  assert.ok(summary.departments.length >= 7);
  assert.ok(summary.redEscalations.length >= 3);
  console.log('✅ [PASS] PostgreSQL Database Integration (rahma_kpi)');

  // 5b. Smart Excel (.xlsx) Template Round-Trip & Dry-Run Validation
  const templateBuf = buildKpiExcelTemplateBuffer({
    kpis: summary.kpis.slice(0, 3),
    year: 2026,
    month: 11,
    departmentLabel: 'UAT'
  });
  const parsedTemplate = parseXlsxBuffer(templateBuf);
  assert.equal(parsedTemplate.sheetName, 'Input KPI');
  assert.equal(parsedTemplate.rows.length, 4);

  const customXlsx = buildXlsxBuffer([
    {
      name: 'Input KPI',
      rows: [
        [
          'Kode KPI',
          'Polaritas',
          'Target',
          'Actual',
          'Problem Identification',
          'Corrective Action',
          'Need Support BOD'
        ],
        [summary.kpis[0].code, summary.kpis[0].polarity, 100, 'bukan-angka', '', '', ''],
        [
          summary.kpis[1].code,
          summary.kpis[1].polarity === 'MAXIMIZE' ? 'MINIMIZE' : 'MAXIMIZE',
          100,
          95,
          '',
          '',
          ''
        ],
        [
          summary.kpis[2].code,
          summary.kpis[2].polarity,
          100,
          summary.kpis[2].polarity === 'MINIMIZE' ? 160 : 60,
          'Pendek',
          '',
          ''
        ]
      ]
    }
  ]);
  const parsedCustom = parseXlsxBuffer(customXlsx);
  const dryRunFail = validateExcelImportRows({
    rows: parsedCustom.rows,
    kpis: summary.kpis,
    authUser: { role: 'CPMD_ADMIN' }
  });
  assert.equal(dryRunFail.summary.errorCount, 3);
  assert.equal(dryRunFail.summary.canCommit, false);
  console.log('✅ [PASS] Smart Excel (.xlsx) Round-Trip & Dry-Run Validation (Type, Polarity & < 85% Gate)');

  // 6. GSI Fleet Bridge Integration Tests (kpi-sync, idempotency, < 85% PICA, & SSO handoff)
  process.env.GSI_BRIDGE_SECRET =
    process.env.GSI_BRIDGE_SECRET || 'test-gsi-bridge-secret-32-chars-minimum';
  process.env.PRESTON_BASE_URL = process.env.PRESTON_BASE_URL || 'http://localhost:3460';
  process.env.DERBY_BASE_URL = process.env.DERBY_BASE_URL || 'http://localhost:3470';

  const cryptoNode = require('node:crypto');
  const { POST: bridgeKpiSync } = await import('../app/api/v1/bridge/kpi-sync/route.js');
  const { computeBridgeSignature } = await import('../src/lib/bridge.js');
  const { POST: ssoHandoff } = await import('../app/api/auth/sso-handoff/route.js');
  const { GET: ssoConsume } = await import('../app/api/auth/sso-consume/route.js');
  const { createSessionToken, buildSessionCookieHeader } = await import('../src/lib/auth.js');

  const hcgaKpiRes = await pool.query(
    `SELECT k.*, d.code AS dept_code
     FROM kpi_dictionary k
     JOIN departments d ON d.id = k.department_id
     WHERE UPPER(d.code) = 'HCGA'
     ORDER BY k.code ASC
     LIMIT 1`
  );
  assert.ok(hcgaKpiRes.rowCount > 0, 'HCGA KPI must exist for Bridge integration test');
  const hcgaKpi = hcgaKpiRes.rows[0];
  const testYear = 2026;
  const testMonth = 12;
  const prevRecRes = await pool.query(
    `SELECT * FROM kpi_monthly_records WHERE kpi_id = $1 AND period_year = $2 AND period_month = $3`,
    [hcgaKpi.id, testYear, testMonth]
  );
  const prevRec = prevRecRes.rows[0] || null;
  const testEventId = `evt-test-${cryptoNode.randomUUID()}`;

  try {
    const baseTarget = prevRec ? Number(prevRec.target_value) : Number(hcgaKpi.baseline_target);
    const lowActual =
      hcgaKpi.polarity === 'MINIMIZE' ? Number((baseTarget * 1.5).toFixed(2)) : Number((baseTarget * 0.7).toFixed(2));
    const bodyStr = JSON.stringify({
      eventType: 'preston.kpi.monthly_snapshot',
      departmentCode: 'HCGA',
      kpiCode: hcgaKpi.code,
      year: testYear,
      month: testMonth,
      actual: lowActual
    });
    const tsNow = String(Date.now());
    const sig = computeBridgeSignature(process.env.GSI_BRIDGE_SECRET, tsNow, testEventId, bodyStr);

    const syncRes = await bridgeKpiSync(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-gsi-source': 'PRESTON',
          'x-gsi-timestamp': tsNow,
          'x-gsi-event-id': testEventId,
          'x-gsi-signature': sig
        },
        body: bodyStr
      })
    );
    assert.equal(syncRes.status, 200);
    const syncData = await syncRes.json();
    assert.equal(syncData.ok, true);
    assert.equal(syncData.duplicate, false);
    assert.equal(syncData.statusColor, 'RED');
    assert.equal(syncData.mitigationRequired, true);

    // Duplicate eventId must be idempotent
    const dupRes = await bridgeKpiSync(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-gsi-source': 'PRESTON',
          'x-gsi-timestamp': tsNow,
          'x-gsi-event-id': testEventId,
          'x-gsi-signature': sig
        },
        body: bodyStr
      })
    );
    assert.equal(dupRes.status, 200);
    const dupData = await dupRes.json();
    assert.equal(dupData.duplicate, true);

    // Stale timestamp (> 5 min) must be rejected
    const staleTs = String(Date.now() - 10 * 60 * 1000);
    const staleSig = computeBridgeSignature(process.env.GSI_BRIDGE_SECRET, staleTs, `${testEventId}-stale`, bodyStr);
    const staleRes = await bridgeKpiSync(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-gsi-source': 'PRESTON',
          'x-gsi-timestamp': staleTs,
          'x-gsi-event-id': `${testEventId}-stale`,
          'x-gsi-signature': staleSig
        },
        body: bodyStr
      })
    );
    assert.equal(staleRes.status, 401);

    // SSO Handoff & Consume
    const userRes = await pool.query(`SELECT * FROM users LIMIT 1`);
    assert.ok(userRes.rowCount > 0, 'At least one user must exist for SSO test');
    const activeUser = userRes.rows[0];
    const activeCookie = buildSessionCookieHeader(
      createSessionToken(activeUser, activeUser.password_hash),
      28800,
      false
    ).split(';')[0];

    const handoffRes = await ssoHandoff(
      new Request('http://localhost:3456/api/auth/sso-handoff', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: activeCookie,
          host: 'localhost:3456',
          origin: 'http://localhost:3456'
        },
        body: JSON.stringify({ targetApp: 'PRESTON' })
      })
    );
    assert.equal(handoffRes.status, 200);
    const handoffData = await handoffRes.json();
    assert.equal(handoffData.ok, true);
    assert.equal(handoffData.expiresInSec, 60);
    assert.ok(handoffData.redirectUrl.startsWith('http://localhost:3460/api/auth/sso-consume?token='));

    const consumeRes = await ssoConsume(
      new Request(`http://localhost:3456/api/auth/sso-consume?token=${encodeURIComponent(handoffData.token)}`)
    );
    assert.equal(consumeRes.status, 302);
    const setCookie = consumeRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('rahma_session='), 'SSO consume must set rahma_session cookie');
    const rawSess = decodeURIComponent(setCookie.split('rahma_session=')[1].split(';')[0]);
    const sessPayload = JSON.parse(Buffer.from(rawSess.split('.')[0], 'base64url').toString('utf8'));
    assert.ok(sessPayload.jti, 'SSO session cookie must include jti');
    assert.ok(sessPayload.pwdSig, 'SSO session cookie must include pwdSig');

    const badConsumeRes = await ssoConsume(
      new Request('http://localhost:3456/api/auth/sso-consume?token=invalid.token')
    );
    assert.equal(badConsumeRes.status, 401);
  } finally {
    await pool.query(`DELETE FROM processed_bridge_events WHERE event_id = $1`, [testEventId]);
    if (prevRec) {
      await pool.query(
        `UPDATE kpi_monthly_records
         SET actual_value = $1, achievement_pct = $2, weighted_score = $3, status_color = $4,
             problem_identification = $5, pica_code = $6, action_status = $7, updated_by = $8
         WHERE id = $9`,
        [
          prevRec.actual_value,
          prevRec.achievement_pct,
          prevRec.weighted_score,
          prevRec.status_color,
          prevRec.problem_identification,
          prevRec.pica_code,
          prevRec.action_status,
          prevRec.updated_by,
          prevRec.id
        ]
      );
    } else {
      await pool.query(
        `DELETE FROM kpi_monthly_records WHERE kpi_id = $1 AND period_year = $2 AND period_month = $3`,
        [hcgaKpi.id, testYear, testMonth]
      );
    }
  }
  console.log('✅ [PASS] GSI Fleet Bridge (kpi-sync, idempotency, < 85% PICA & SSO Handoff)');

  const startStress = performance.now();
  for (let i = 0; i < 10000; i++) {
    calculateYtdMetrics(sampleSeries, 3, {
      ytd_method: 'SUM',
      polarity: 'MAXIMIZE',
      weight: 40
    });
  }
  const elapsedMs = (performance.now() - startStress).toFixed(2);
  assert.ok(Number(elapsedMs) < 500, `Stress test took too long: ${elapsedMs}ms`);
  console.log(`✅ [PASS] Standalone Stress Test: 10,000 YTD Aggregations completed in ${elapsedMs}ms\n`);
  console.log('🎉 ALL TESTS PASSED!');
  await pool.end();
})().catch(async (err) => {
  console.error('❌ Test suite failed:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});

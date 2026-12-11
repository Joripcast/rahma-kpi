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
  console.log(`✅ [PASS] Standalone Stress Test: 10,000 YTD Aggregations completed in ${elapsedMs}ms`);

  // 8. GSI Fleet Bridge (/api/v1/bridge/kpi-sync), Idempotency & SSO Handoff
  const { registerHooks } = require('node:module');
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'next/server') {
        return nextResolve('next/server.js', context);
      }
      return nextResolve(specifier, context);
    }
  });
  process.env.GSI_BRIDGE_SECRET =
    process.env.GSI_BRIDGE_SECRET || 'rahma_test_bridge_secret_minimum_32_characters_long';
  process.env.PRESTON_BASE_URL = process.env.PRESTON_BASE_URL || 'http://localhost:3460';
  process.env.DERBY_BASE_URL = process.env.DERBY_BASE_URL || 'http://localhost:3470';

  const { computeBridgeSignature } = await import('../src/lib/bridge.js');
  const { POST: bridgeSyncPost } = await import('../app/api/v1/bridge/kpi-sync/route.js');
  const { POST: ssoHandoffPost } = await import('../app/api/auth/sso-handoff/route.js');
  const { GET: ssoConsumeGet } = await import('../app/api/auth/sso-consume/route.js');
  const { createSessionToken, createSsoHandoffToken } = await import('../src/lib/auth.js');

  const hcgaKpiRes = await pool.query(
    `SELECT k.id, k.code, k.polarity, k.baseline_target
     FROM kpi_dictionary k
     JOIN departments d ON d.id = k.department_id
     WHERE d.code = 'HCGA'
     ORDER BY k.code ASC
     LIMIT 1`
  );
  assert.ok(hcgaKpiRes.rowCount >= 1, 'Expected at least 1 HCGA KPI in database');
  const hcgaKpi = hcgaKpiRes.rows[0];
  const testYear = 2026;
  const testMonth = 12;
  const testEventId = `evt-test-${Date.now()}`;

  const prevRecordRes = await pool.query(
    `SELECT * FROM kpi_monthly_records WHERE kpi_id = $1 AND period_year = $2 AND period_month = $3`,
    [hcgaKpi.id, testYear, testMonth]
  );
  const prevRecord = prevRecordRes.rows[0] || null;

  try {
    const baseTarget = prevRecord ? Number(prevRecord.target_value) : Number(hcgaKpi.baseline_target);
    const lowActual =
      hcgaKpi.polarity === 'MINIMIZE' ? baseTarget * 1.5 : baseTarget * 0.6;
    const syncBody = JSON.stringify({
      eventType: 'preston.kpi.monthly_snapshot',
      departmentCode: 'HCGA',
      kpiCode: hcgaKpi.code,
      year: testYear,
      month: testMonth,
      actual: lowActual,
      anomalySummary: '3 paket serah terima divisi ITDT melewati batas H-7 tanpa verifikasi Mentor',
      targetPath: '/handover/ITDT-03',
      evidence: [
        { label: '14 dari 15 kontrak selesai di bawah SLA 3 hari', detail: '93.3% SLA' },
        { label: '2 sistem aktif berstatus Bus-Factor Tinggi', detail: 'Perlu Mentor Review' }
      ]
    });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = computeBridgeSignature({
      timestamp: ts,
      eventId: testEventId,
      rawBody: syncBody,
      secret: process.env.GSI_BRIDGE_SECRET
    });

    // Reject invalid signature
    const badSigRes = await bridgeSyncPost(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'PRESTON',
          'X-GSI-Timestamp': ts,
          'X-GSI-Event-Id': testEventId,
          'X-GSI-Signature': '0'.repeat(64)
        },
        body: syncBody
      })
    );
    assert.equal(badSigRes.status, 401);

    // Reject stale timestamp (> 5 min)
    const staleTs = String(Math.floor(Date.now() / 1000) - 600);
    const staleSig = computeBridgeSignature({
      timestamp: staleTs,
      eventId: `${testEventId}-stale`,
      rawBody: syncBody,
      secret: process.env.GSI_BRIDGE_SECRET
    });
    const staleRes = await bridgeSyncPost(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'PRESTON',
          'X-GSI-Timestamp': staleTs,
          'X-GSI-Event-Id': `${testEventId}-stale`,
          'X-GSI-Signature': staleSig
        },
        body: syncBody
      })
    );
    assert.equal(staleRes.status, 401);

    // Accept valid signed snapshot and trigger < 85% mitigation
    const okSyncRes = await bridgeSyncPost(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'PRESTON',
          'X-GSI-Timestamp': ts,
          'X-GSI-Event-Id': testEventId,
          'X-GSI-Signature': sig
        },
        body: syncBody
      })
    );
    assert.equal(okSyncRes.status, 200);
    const okSyncJson = await okSyncRes.json();
    assert.equal(okSyncJson.ok, true);
    assert.equal(okSyncJson.duplicate, false);
    assert.equal(okSyncJson.statusColor, 'RED');
    assert.equal(okSyncJson.mitigationRequired, true);

    const decSummary = await getDashboardSummary({ year: testYear, month: testMonth, mode: 'MONTHLY' });
    const syncedRed = decSummary.redEscalations.find((r) => r.code === hcgaKpi.code);
    assert.ok(syncedRed, 'Synced < 85% KPI must surface in dashboard redEscalations');
    assert.equal(syncedRed.current.action_status, 'OPEN');
    assert.equal(
      syncedRed.current.problem_identification,
      '3 paket serah terima divisi ITDT melewati batas H-7 tanpa verifikasi Mentor'
    );
    assert.equal(syncedRed.current.bridge_source, 'PRESTON');
    assert.equal(syncedRed.current.bridge_evidence.items.length, 2);
    assert.ok(Array.isArray(decSummary.continuityAlerts));
    assert.ok(decSummary.fleetExecutiveSummary && decSummary.fleetExecutiveSummary.preston);

    // Duplicate event_id must be idempotent
    const dupSyncRes = await bridgeSyncPost(
      new Request('http://localhost:3456/api/v1/bridge/kpi-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'PRESTON',
          'X-GSI-Timestamp': ts,
          'X-GSI-Event-Id': testEventId,
          'X-GSI-Signature': sig
        },
        body: syncBody
      })
    );
    assert.equal(dupSyncRes.status, 200);
    const dupSyncJson = await dupSyncRes.json();
    assert.equal(dupSyncJson.duplicate, true);

    // SSO Handoff & Consume (Phase 4 enabled)
    const prevPhase = process.env.RAHMA_ROLLOUT_PHASE;
    process.env.RAHMA_ROLLOUT_PHASE = '4';
    const activeUserRes = await pool.query(
      `SELECT id, department_id, name, email, role, password_hash FROM users WHERE is_active = true AND pwd_sig IS NULL LIMIT 1`
    );
    assert.ok(activeUserRes.rowCount >= 1);
    const activeUser = activeUserRes.rows[0];
    const sessionCookieToken = createSessionToken(activeUser, activeUser.password_hash || '');

    const unauthHandoff = await ssoHandoffPost(
      new Request('http://localhost:3456/api/auth/sso-handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetApp: 'PRESTON' })
      })
    );
    assert.equal(unauthHandoff.status, 401);

    const handoffRes = await ssoHandoffPost(
      new Request('http://localhost:3456/api/auth/sso-handoff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `rahma_session=${encodeURIComponent(sessionCookieToken)}`
        },
        body: JSON.stringify({ targetApp: 'PRESTON', targetPath: '/interns/42' })
      })
    );
    assert.equal(handoffRes.status, 200);
    const handoffJson = await handoffRes.json();
    assert.equal(handoffJson.expiresInSec, 60);
    assert.ok(handoffJson.redirectUrl.startsWith(`${process.env.PRESTON_BASE_URL}/api/auth/sso-consume?token=`));
    assert.ok(handoffJson.redirectUrl.includes('&next=%2Finterns%2F42'));

    const rahmaToken = createSsoHandoffToken(activeUser, 'RAHMA', 60 * 1000);
    const consumeRes = await ssoConsumeGet(
      new Request(`http://localhost:3456/api/auth/sso-consume?token=${encodeURIComponent(rahmaToken)}`)
    );
    assert.equal(consumeRes.status, 302);
    const setCookieHeader = consumeRes.headers.get('set-cookie') || '';
    assert.ok(setCookieHeader.includes('rahma_session='), 'Expected rahma_session cookie on SSO consume');
    const cookieVal = decodeURIComponent(setCookieHeader.split(';')[0].split('=')[1] || '');
    const decodedPayload = JSON.parse(
      Buffer.from(cookieVal.split('.')[0], 'base64url').toString('utf8')
    );
    assert.ok(decodedPayload.jti, 'Issued session token must include jti');
    assert.ok(decodedPayload.pwdSig, 'Issued session token must include pwdSig');

    // Expired SSO token must be rejected
    const expiredToken = createSsoHandoffToken(activeUser, 'RAHMA', -5000);
    const expiredConsume = await ssoConsumeGet(
      new Request(`http://localhost:3456/api/auth/sso-consume?token=${encodeURIComponent(expiredToken)}`)
    );
    assert.equal(expiredConsume.status, 401);

    console.log('✅ [PASS] GSI Fleet Bridge (/api/v1/bridge/kpi-sync), Idempotency & SSO Handoff\n');

    // Phase 4: Dual-Hash, Canonical RBAC, Gate (403), Identity Sync Idempotency & SSO Anti-Replay
    const bcrypt = require('bcryptjs');
    const { verifyPassword } = require('../src/db');
    const {
      isPhase4Enabled,
      mapCanonicalToRahmaRole,
      getFleetRolesForCanonical
    } = await import('../src/lib/canonical-rbac.js');
    const { POST: identitySyncPost } = await import('../app/api/v1/bridge/identity-sync/route.js');

    const bcryptHash = bcrypt.hashSync('Phase4Secret!', 10);
    assert.equal(verifyPassword('Phase4Secret!', bcryptHash), true);
    assert.equal(verifyPassword('WrongSecret!', bcryptHash), false);

    assert.deepEqual(mapCanonicalToRahmaRole('INTERN'), { role: 'INTERN_READONLY', departmentCode: null });
    assert.equal(getFleetRolesForCanonical('SYSTEM_ADMIN').PRESTON, 'ADMIN');

    process.env.RAHMA_ROLLOUT_PHASE = '3';
    assert.equal(isPhase4Enabled(), false);
    const blockedSyncRes = await identitySyncPost(
      new Request('http://localhost:3456/api/v1/bridge/identity-sync', { method: 'POST', body: '{}' })
    );
    assert.equal(blockedSyncRes.status, 403);

    process.env.RAHMA_ROLLOUT_PHASE = '4';
    const p4Email = 'phase4.rahma.sync@gsi.co.id';
    const p4EventId = `evt-p4-${Date.now()}`;
    const p4Ts = String(Math.floor(Date.now() / 1000));
    const p4Body = JSON.stringify({
      eventType: 'user.identity.synced',
      user: {
        email: p4Email,
        fullName: 'Phase 4 Rahma User',
        passwordHash: bcryptHash,
        canonicalRole: 'HC_OFFICER',
        divisionCode: 'HCGA',
        isActive: true
      }
    });
    const p4Sig = computeBridgeSignature({
      timestamp: p4Ts,
      eventId: p4EventId,
      rawBody: p4Body,
      secret: process.env.GSI_BRIDGE_SECRET
    });

    const syncRes1 = await identitySyncPost(
      new Request('http://localhost:3456/api/v1/bridge/identity-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'PRESTON',
          'X-GSI-Timestamp': p4Ts,
          'X-GSI-Event-Id': p4EventId,
          'X-GSI-Signature': p4Sig
        },
        body: p4Body
      })
    );
    assert.equal(syncRes1.status, 200);
    const syncJson1 = await syncRes1.json();
    assert.equal(syncJson1.idempotent, false);
    assert.equal(syncJson1.localRole, 'DIV_LEADER');

    const syncRes2 = await identitySyncPost(
      new Request('http://localhost:3456/api/v1/bridge/identity-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'PRESTON',
          'X-GSI-Timestamp': p4Ts,
          'X-GSI-Event-Id': p4EventId,
          'X-GSI-Signature': p4Sig
        },
        body: p4Body
      })
    );
    assert.equal(syncRes2.status, 200);
    const syncJson2 = await syncRes2.json();
    assert.equal(syncJson2.idempotent, true);

    const p4SsoToken = createSsoHandoffToken(
      { email: p4Email, name: 'Phase 4 Rahma User', role: 'DIV_LEADER', canonical_role: 'HC_OFFICER', division_code: 'HCGA' },
      'RAHMA',
      60 * 1000
    );
    const consumeRes1 = await ssoConsumeGet(
      new Request(`http://localhost:3456/api/auth/sso-consume?token=${encodeURIComponent(p4SsoToken)}`)
    );
    assert.equal(consumeRes1.status, 302);
    const consumeReplay = await ssoConsumeGet(
      new Request(`http://localhost:3456/api/auth/sso-consume?token=${encodeURIComponent(p4SsoToken)}`)
    );
    assert.equal(consumeReplay.status, 401);

    await pool.query(`DELETE FROM users WHERE email = $1`, [p4Email]);
    await pool.query(`DELETE FROM processed_bridge_events WHERE event_id = $1`, [p4EventId]);
    await pool.query(`DELETE FROM sso_consumed_nonces WHERE email = $1`, [p4Email]);
    if (prevPhase === undefined) delete process.env.RAHMA_ROLLOUT_PHASE;
    else process.env.RAHMA_ROLLOUT_PHASE = prevPhase;
    console.log('✅ [PASS] Phase 4 Dual-Hash, Canonical RBAC, Identity Sync & SSO Anti-Replay\n');
  } finally {
    await pool.query(`DELETE FROM processed_bridge_events WHERE event_id = $1`, [testEventId]);
    await pool.query(`DELETE FROM audit_logs WHERE details_json LIKE $1`, [`%${testEventId}%`]);
    if (prevRecord) {
      await pool.query(
        `UPDATE kpi_monthly_records
         SET actual_value = $1, achievement_pct = $2, weighted_score = $3, status_color = $4,
             problem_identification = $5, pica_code = $6, action_status = $7,
             bridge_source = $8, bridge_evidence_json = $9, updated_by = $10
         WHERE id = $11`,
        [
          prevRecord.actual_value,
          prevRecord.achievement_pct,
          prevRecord.weighted_score,
          prevRecord.status_color,
          prevRecord.problem_identification,
          prevRecord.pica_code,
          prevRecord.action_status,
          prevRecord.bridge_source || '',
          prevRecord.bridge_evidence_json || '{}',
          prevRecord.updated_by,
          prevRecord.id
        ]
      );
    } else {
      await pool.query(
        `DELETE FROM kpi_monthly_records WHERE kpi_id = $1 AND period_year = $2 AND period_month = $3`,
        [hcgaKpi.id, testYear, testMonth]
      );
    }
  }

  console.log('🎉 ALL TESTS PASSED!');
  await pool.end();
})().catch(async (err) => {
  console.error('❌ Test suite failed:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});

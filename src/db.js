/**
 * RAHMA Relational Database Layer (PostgreSQL via node-postgres `pg`)
 * PT Global Service Indonesia (GSI)
 */

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { Pool, Client, types } = require('pg');
const {
  normalizeHexColor,
  computeHexAccentMeta,
  calculateAchievementPct,
  calculateWeightedScore,
  classifyStatusColor,
  calculateYtdMetrics
} = require('./engine');
const { STRATEGIC_ATTRIBUTES, STRATEGIC_2026_KPIS, STRATEGIC_KPI_ORDER } = require('./strategic-2026-seed');

const STRATEGIC_KPI_ORDER_MAP = new Map();
STRATEGIC_KPI_ORDER.forEach((id, idx) => {
  STRATEGIC_KPI_ORDER_MAP.set(id, idx);
  const kpiDef = STRATEGIC_2026_KPIS.find((k) => k.id === id);
  if (kpiDef?.code) {
    STRATEGIC_KPI_ORDER_MAP.set(kpiDef.code, idx);
  }
});

// Parse PostgreSQL BIGINT (COUNT(*), OID 20) and NUMERIC (OID 1700) into native JS Numbers
types.setTypeParser(20, (val) => (val === null ? null : Number(val)));
types.setTypeParser(1700, (val) => (val === null ? null : Number(val)));

const PG_CONFIG = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.PGHOST || '127.0.0.1',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password:
        process.env.PGPASSWORD && process.env.PGPASSWORD !== 'NULL'
          ? process.env.PGPASSWORD
          : undefined,
      database: process.env.PGDATABASE || 'rahma_kpi',
      max: 15,
      idleTimeoutMillis: 30000
    };

const pool = new Pool(PG_CONFIG);

function normalizeSqlForPg(sql) {
  let index = 0;
  let converted = sql.replace(
    /INSERT\s+OR\s+IGNORE\s+INTO\s+kpi_attribute_assignments\s*\(([^)]+)\)\s*VALUES\s*\(([^)]+)\)/gi,
    'INSERT INTO kpi_attribute_assignments ($1) VALUES ($2) ON CONFLICT (kpi_id, attribute_id) DO NOTHING'
  );
  converted = converted.replace(/\?/g, () => `$${++index}`);
  return converted;
}

const db = {
  pool,
  pgConfig: PG_CONFIG,
  async query(sql, params = []) {
    return pool.query(normalizeSqlForPg(sql), params);
  },
  async all(sql, ...params) {
    const flatParams =
      params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
    const res = await pool.query(normalizeSqlForPg(sql), flatParams);
    return res.rows;
  },
  async get(sql, ...params) {
    const flatParams =
      params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
    const res = await pool.query(normalizeSqlForPg(sql), flatParams);
    return res.rows[0] || null;
  },
  async run(sql, ...params) {
    const flatParams =
      params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
    const res = await pool.query(normalizeSqlForPg(sql), flatParams);
    return { rowCount: res.rowCount, rows: res.rows };
  }
};

function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (/^\$2[aby]\$\d{2}\$/.test(storedHash)) {
    try {
      return bcrypt.compareSync(String(plainPassword), storedHash);
    } catch {
      return false;
    }
  }
  const normalized = storedHash.startsWith('scrypt:')
    ? storedHash.slice(7)
    : storedHash;
  if (!normalized.includes(':')) return false;
  const [salt, keyHex] = normalized.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(String(plainPassword), salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

async function ensureDatabaseExists() {
  if (process.env.DATABASE_URL) return;
  const dbName = String(PG_CONFIG.database || 'rahma_kpi');
  if (!/^[a-zA-Z0-9_]{1,63}$/.test(dbName)) {
    throw new Error('Invalid PostgreSQL database identifier.');
  }
  const adminClient = new Client({
    ...PG_CONFIG,
    database: 'postgres'
  });
  try {
    await adminClient.connect();
    const res = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );
    if (res.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
    }
  } finally {
    await adminClient.end().catch(() => {});
  }
}

async function initSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      leader_name TEXT NOT NULL,
      description TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      nrp TEXT,
      role TEXT NOT NULL,
      title TEXT,
      password_hash TEXT,
      canonical_role TEXT,
      division_code TEXT,
      avatar_url TEXT,
      is_active BOOLEAN NOT NULL DEFAULT true,
      pwd_sig TEXT,
      min_token_iat BIGINT
    );

    ALTER TABLE users ADD COLUMN IF NOT EXISTS nrp TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS canonical_role TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS division_code TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS pwd_sig TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS min_token_iat BIGINT;

    CREATE TABLE IF NOT EXISTS sso_consumed_nonces (
      jti TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kpi_attributes (
      id TEXT PRIMARY KEY,
      attribute_group TEXT NOT NULL,
      name TEXT UNIQUE NOT NULL,
      hex_color TEXT NOT NULL,
      description TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT
    );

    CREATE TABLE IF NOT EXISTS kpi_dictionary (
      id TEXT PRIMARY KEY,
      department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      unit TEXT NOT NULL,
      weight DOUBLE PRECISION NOT NULL,
      polarity TEXT NOT NULL DEFAULT 'MAXIMIZE',
      ytd_method TEXT NOT NULL DEFAULT 'SUM',
      red_threshold DOUBLE PRECISION NOT NULL DEFAULT 85,
      yellow_threshold DOUBLE PRECISION NOT NULL DEFAULT 100,
      cap_score DOUBLE PRECISION NOT NULL DEFAULT 120,
      baseline_target DOUBLE PRECISION NOT NULL DEFAULT 100,
      fiscal_year INTEGER NOT NULL DEFAULT 2026,
      kpi_scope TEXT NOT NULL DEFAULT 'DEPARTMENT',
      is_cla INTEGER NOT NULL DEFAULT 0,
      strategic_initiative TEXT DEFAULT '',
      target_locked INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT
    );

    ALTER TABLE kpi_dictionary ADD COLUMN IF NOT EXISTS kpi_scope TEXT NOT NULL DEFAULT 'DEPARTMENT';
    ALTER TABLE kpi_dictionary ADD COLUMN IF NOT EXISTS is_cla INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE kpi_dictionary ADD COLUMN IF NOT EXISTS strategic_initiative TEXT DEFAULT '';
    ALTER TABLE kpi_dictionary ADD COLUMN IF NOT EXISTS target_locked INTEGER NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS kpi_attribute_assignments (
      kpi_id TEXT NOT NULL REFERENCES kpi_dictionary(id) ON DELETE CASCADE,
      attribute_id TEXT NOT NULL REFERENCES kpi_attributes(id) ON DELETE CASCADE,
      PRIMARY KEY (kpi_id, attribute_id)
    );

    CREATE TABLE IF NOT EXISTS kpi_monthly_records (
      id TEXT PRIMARY KEY,
      kpi_id TEXT NOT NULL REFERENCES kpi_dictionary(id) ON DELETE CASCADE,
      period_year INTEGER NOT NULL,
      period_month INTEGER NOT NULL,
      target_value DOUBLE PRECISION NOT NULL,
      actual_value DOUBLE PRECISION,
      achievement_pct DOUBLE PRECISION,
      weighted_score DOUBLE PRECISION,
      status_color TEXT DEFAULT 'UNREPORTED',
      problem_identification TEXT DEFAULT '',
      corrective_action TEXT DEFAULT '',
      need_support TEXT DEFAULT '',
      mitigation_tags TEXT DEFAULT '[]',
      pica_code TEXT DEFAULT '',
      action_pic TEXT DEFAULT '',
      action_due_date TEXT DEFAULT '',
      action_status TEXT DEFAULT 'OPEN',
      is_draft INTEGER DEFAULT 0,
      is_locked INTEGER DEFAULT 0,
      updated_by TEXT DEFAULT 'System Seed',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT,
      UNIQUE(kpi_id, period_year, period_month)
    );

    ALTER TABLE kpi_monthly_records ADD COLUMN IF NOT EXISTS pica_code TEXT DEFAULT '';
    ALTER TABLE kpi_monthly_records ADD COLUMN IF NOT EXISTS action_pic TEXT DEFAULT '';
    ALTER TABLE kpi_monthly_records ADD COLUMN IF NOT EXISTS action_due_date TEXT DEFAULT '';
    ALTER TABLE kpi_monthly_records ADD COLUMN IF NOT EXISTS action_status TEXT DEFAULT 'OPEN';
    ALTER TABLE kpi_monthly_records ADD COLUMN IF NOT EXISTS bridge_source TEXT DEFAULT '';
    ALTER TABLE kpi_monthly_records ADD COLUMN IF NOT EXISTS bridge_evidence_json TEXT DEFAULT '{}';

    CREATE TABLE IF NOT EXISTS bridge_continuity_signals (
      id TEXT PRIMARY KEY,
      source_app TEXT NOT NULL,
      person_name TEXT NOT NULL,
      project_name TEXT NOT NULL,
      department_code TEXT NOT NULL,
      contract_days_left INTEGER NOT NULL,
      handover_status TEXT NOT NULL,
      handover_code TEXT DEFAULT '',
      target_path TEXT DEFAULT '',
      risk_summary TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_records_period ON kpi_monthly_records(period_year, period_month);
    CREATE INDEX IF NOT EXISTS idx_kpi_dept ON kpi_dictionary(department_id, fiscal_year);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      summary TEXT NOT NULL,
      details_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

    CREATE TABLE IF NOT EXISTS processed_bridge_events (
      event_id TEXT PRIMARY KEY,
      source_app TEXT NOT NULL,
      event_type TEXT NOT NULL,
      processed_at TEXT DEFAULT CURRENT_TIMESTAMP::TEXT
    );
  `);
}

async function ensureUserPasswordColumn() {
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;`);
  const usersWithoutPwd = await db.all(
    `SELECT id FROM users WHERE password_hash IS NULL OR password_hash = ''`
  );
  if (usersWithoutPwd.length > 0) {
    const defaultHash = hashPassword('rahma2026');
    for (const u of usersWithoutPwd) {
      await db.run(`UPDATE users SET password_hash = $1 WHERE id = $2`, defaultHash, u.id);
    }
  }
}

async function seedInitialDataIfEmpty() {
  const countRow = await db.get(`SELECT COUNT(*) as cnt FROM departments`);
  if (countRow && Number(countRow.cnt) > 0) return;

  const departments = [
    {
      id: 'dept-ops',
      code: 'OPS',
      name: 'Operations & Heavy Fleet Service',
      leader_name: 'Budi Santoso (VP Operations)',
      description: 'Operasional pemeliharaan alat berat, utilitas armada, dan SLA lapangan PT GSI.'
    },
    {
      id: 'dept-com',
      code: 'COM',
      name: 'Commercial & B2B Solution',
      leader_name: 'Ratna Dewi (GM Commercial)',
      description: 'Akuisisi kontrak B2B, retensi klien korporasi, dan pertumbuhan pendapatan jasa.'
    },
    {
      id: 'dept-fin',
      code: 'FIN',
      name: 'Finance, Accounting & Cost Control',
      leader_name: 'Hendra Wijaya (GM Finance)',
      description: 'Kolektibilitas piutang (AR), efisiensi OPEX, dan ketepatan laporan keuangan.'
    },
    {
      id: 'dept-hc',
      code: 'HCGA',
      name: 'Human Capital, HSE & General Affairs',
      leader_name: 'Siti Rahmawati (GM HC & HSE)',
      description: 'Keselamatan kerja (Zero Accident), pemenuhan kompetensi teknisi, dan produktivitas SDM.'
    },
    {
      id: 'dept-it',
      code: 'ITDT',
      name: 'IT & Digital Transformation',
      leader_name: 'Arif Pratama (Head of IT)',
      description: 'Ketersediaan infrastruktur sistem internal, keamanan siber, dan otomasi proses.'
    }
  ];

  for (const d of departments) {
    await db.run(
      `INSERT INTO departments (id, code, name, leader_name, description)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      d.id,
      d.code,
      d.name,
      d.leader_name,
      d.description
    );
  }

  const defaultHash = hashPassword('rahma2026');
  const users = [
    {
      id: 'usr-cpmd',
      department_id: null,
      name: 'Nadia Putri (CPMD Lead Analyst)',
      email: 'nadia.cpmd@gsi.co.id',
      role: 'CPMD_ADMIN',
      title: 'Corporate Planning & Management Development'
    },
    {
      id: 'usr-bod',
      department_id: null,
      name: 'Ir. Darmawan Putra (Direktur Utama PT GSI)',
      email: 'darmawan.bod@gsi.co.id',
      role: 'EXECUTIVE',
      title: 'Board of Directors (BOD)'
    },
    {
      id: 'usr-ops',
      department_id: 'dept-ops',
      name: 'Budi Santoso (Leader Divisi OPS)',
      email: 'budi.ops@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'VP Operations & Heavy Fleet'
    },
    {
      id: 'usr-com',
      department_id: 'dept-com',
      name: 'Ratna Dewi (Leader Divisi COM)',
      email: 'ratna.com@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'GM Commercial & B2B'
    },
    {
      id: 'usr-fin',
      department_id: 'dept-fin',
      name: 'Hendra Wijaya (Leader Divisi FIN)',
      email: 'hendra.fin@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'GM Finance & Cost Control'
    },
    {
      id: 'usr-hc',
      department_id: 'dept-hc',
      name: 'Siti Rahmawati (Leader Divisi HCGA)',
      email: 'siti.hc@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'GM HC, HSE & GA'
    },
    {
      id: 'usr-it',
      department_id: 'dept-it',
      name: 'Arif Pratama (Leader Divisi ITDT)',
      email: 'arif.it@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'Head of IT & Digital'
    }
  ];

  for (const u of users) {
    await db.run(
      `INSERT INTO users (id, department_id, name, email, role, title, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      u.id,
      u.department_id,
      u.name,
      u.email,
      u.role,
      u.title,
      defaultHash
    );
  }

  const attributes = [
    {
      id: 'attr-fin',
      attribute_group: 'PERSPECTIVE',
      name: 'Finance',
      hex_color: '#0D9488',
      description: '1. FINANCE — Metrik pertumbuhan pendapatan, arus kas, dan efisiensi biaya PT GSI.'
    },
    {
      id: 'attr-cust',
      attribute_group: 'PERSPECTIVE',
      name: 'Customer',
      hex_color: '#2563EB',
      description: '2. CUSTOMER — Kepuasan pelanggan B2B, ketepatan waktu layanan, dan retensi kontrak.'
    },
    {
      id: 'attr-ops',
      attribute_group: 'PERSPECTIVE',
      name: 'Internal Process',
      hex_color: '#7C3AED',
      description: '3. INTERNAL PROCESS — Kesiapan alat/armada, keandalan sistem, dan produktivitas proses internal.'
    },
    {
      id: 'attr-hse',
      attribute_group: 'CATEGORY',
      name: 'HSE & Zero Accident',
      hex_color: '#F68400',
      description: 'Kepatuhan K3LH, keselamatan kerja lapangan, dan standar lingkungan.'
    },
    {
      id: 'attr-strat',
      attribute_group: 'PRIORITY',
      name: 'Strategic Key Priority',
      hex_color: '#DB2777',
      description: 'Inisiatif prioritas utama yang dipantau langsung oleh Direksi PT GSI.'
    },
    {
      id: 'attr-core',
      attribute_group: 'CATEGORY',
      name: 'Core Routine SLA',
      hex_color: '#4F46E5',
      description: 'Indikator operasional rutin bulanan berfrekuensi tinggi.'
    },
    {
      id: 'attr-tag-vendor',
      attribute_group: 'MITIGATION_TAG',
      name: 'Kendala Vendor / Sparepart',
      hex_color: '#DC2626',
      description: 'Keterlambatan pengiriman suku cadang atau performa sub-kontraktor.'
    },
    {
      id: 'attr-tag-sdm',
      attribute_group: 'MITIGATION_TAG',
      name: 'Keterbatasan Man-Power',
      hex_color: '#F68400',
      description: 'Kekurangan teknisi bersertifikasi atau perputaran personel lapangan.'
    },
    {
      id: 'attr-tag-bod',
      attribute_group: 'MITIGATION_TAG',
      name: 'Butuh Keputusan / Capex BOD',
      hex_color: '#9333EA',
      description: 'Memerlukan persetujuan anggaran khusus atau eskalasi kontrak lintas divisi.'
    },
    {
      id: 'attr-tag-client',
      attribute_group: 'MITIGATION_TAG',
      name: 'Revisi Jadwal Klien / Cuaca',
      hex_color: '#0284C7',
      description: 'Penundaan akses site oleh klien atau faktor cuaca ekstrem di lokasi proyek.'
    }
  ];

  for (const a of attributes) {
    await db.run(
      `INSERT INTO kpi_attributes (id, attribute_group, name, hex_color, description)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      a.id,
      a.attribute_group,
      a.name,
      a.hex_color,
      a.description
    );
  }

  const kpis = [
    {
      id: 'kpi-ops-1',
      department_id: 'dept-ops',
      code: 'KPI-OPS-01',
      title: 'Physical Availability (PA) Unit Alat Berat',
      unit: '%',
      weight: 40,
      polarity: 'MAXIMIZE',
      ytd_method: 'AVG',
      red_threshold: 88,
      yellow_threshold: 95,
      cap_score: 115,
      baseline_target: 95,
      attrs: ['attr-ops', 'attr-strat'],
      monthlyTargets: [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95],
      monthlyActuals: [94.5, 95.2, 93.0, 91.2, 89.5, 87.0, 86.2, 84.5, 83.0, 81.5, 78.4, null],
      novMitigation: {
        problem: '[Kendala Vendor / Sparepart] Lead-time impor komponen hidrolik utama mundur 18 hari akibat antrean kargo pelabuhan, menyebabkan 6 unit excavator standby di site Kalimantan.',
        action: 'Realokasi 3 unit cadangan dari pool Balikpapan & pengadaan kontrak konsinyasi suku cadang fast-moving sebelum 28 Nov 2026 (PIC: VP Ops).',
        support: 'Persetujuan Direksi untuk mekanisme Direct Contracting vendor suku cadang OEM alternatif senilai Rp 480 Juta.',
        tags: ['attr-tag-vendor', 'attr-tag-bod']
      }
    },
    {
      id: 'kpi-ops-2',
      department_id: 'dept-ops',
      code: 'KPI-OPS-02',
      title: 'Mean Time To Repair (MTTR) Gangguan Kritis',
      unit: 'Jam',
      weight: 35,
      polarity: 'MINIMIZE',
      ytd_method: 'AVG',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 120,
      baseline_target: 4.0,
      attrs: ['attr-ops', 'attr-core'],
      monthlyTargets: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
      monthlyActuals: [3.8, 3.9, 4.0, 4.1, 3.9, 3.8, 4.0, 4.2, 4.1, 3.9, 3.8, null]
    },
    {
      id: 'kpi-ops-3',
      department_id: 'dept-ops',
      code: 'KPI-OPS-03',
      title: 'Penyelesaian Preventive Maintenance Terjadwal',
      unit: 'Unit',
      weight: 25,
      polarity: 'MAXIMIZE',
      ytd_method: 'SUM',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 120,
      baseline_target: 120,
      attrs: ['attr-ops', 'attr-hse'],
      monthlyTargets: [120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120],
      monthlyActuals: [122, 118, 121, 120, 124, 119, 121, 120, 118, 122, 121, null]
    },
    {
      id: 'kpi-com-1',
      department_id: 'dept-com',
      code: 'KPI-COM-01',
      title: 'Realisasi Pendapatan Kontrak Baru B2B',
      unit: 'Miliar Rp',
      weight: 45,
      polarity: 'MAXIMIZE',
      ytd_method: 'SUM',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 120,
      baseline_target: 12.5,
      attrs: ['attr-fin', 'attr-strat'],
      monthlyTargets: [12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5, 12.5],
      monthlyActuals: [12.8, 12.1, 13.0, 11.9, 12.4, 11.2, 10.8, 10.2, 9.8, 9.5, 8.9, null],
      novMitigation: {
        problem: '[Revisi Jadwal Klien / Cuaca] Penandatanganan perpanjangan 2 tender jasa penunjang tambang senilai Rp 3,6 Miliar ditunda oleh komite pengadaan klien ke awal Desember.',
        action: 'Mengakselerasi closing 4 kontrak proyek jasa maintenance jangka pendek (spot contract) pada minggu ke-4 November (PIC: GM Commercial).',
        support: 'Dukungan Direksi untuk menghadiri Executive Alignment Meeting bersama Direksi Klien Utama pada tanggal 24 November 2026.',
        tags: ['attr-tag-client', 'attr-tag-bod']
      }
    },
    {
      id: 'kpi-com-2',
      department_id: 'dept-com',
      code: 'KPI-COM-02',
      title: 'Customer Satisfaction Index (CSI) Korporasi',
      unit: 'Skor %',
      weight: 30,
      polarity: 'MAXIMIZE',
      ytd_method: 'AVG',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 115,
      baseline_target: 92,
      attrs: ['attr-cust', 'attr-core'],
      monthlyTargets: [92, 92, 92, 92, 92, 92, 92, 92, 92, 92, 92, 92],
      monthlyActuals: [91.5, 92.4, 93.0, 92.2, 91.8, 92.5, 93.1, 92.8, 92.0, 92.6, 93.2, null]
    },
    {
      id: 'kpi-com-3',
      department_id: 'dept-com',
      code: 'KPI-COM-03',
      title: 'Tingkat Retensi Kontrak Tahunan Eksisting',
      unit: '%',
      weight: 25,
      polarity: 'MAXIMIZE',
      ytd_method: 'LAST_VALUE',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 110,
      baseline_target: 95,
      attrs: ['attr-cust', 'attr-fin'],
      monthlyTargets: [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95],
      monthlyActuals: [96, 96, 95, 95, 95, 96, 96, 95, 95, 96, 96, null]
    },
    {
      id: 'kpi-fin-1',
      department_id: 'dept-fin',
      code: 'KPI-FIN-01',
      title: 'Collection Days / Rata-Rata Umur Piutang (AR Days)',
      unit: 'Hari',
      weight: 40,
      polarity: 'MINIMIZE',
      ytd_method: 'AVG',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 120,
      baseline_target: 45,
      attrs: ['attr-fin', 'attr-strat'],
      monthlyTargets: [45, 45, 45, 45, 45, 45, 45, 45, 45, 45, 45, 45],
      monthlyActuals: [44, 46, 45, 48, 49, 51, 52, 54, 56, 58, 61, null],
      novMitigation: {
        problem: '[Kendala Vendor / Sparepart] Proses verifikasi berita acara serah terima pekerjaan (BAST) dari lapangan terlambat rata-rata 14 hari sehingga penagihan invoice ikut mundur.',
        action: 'Menerapkan digitalisasi persetujuan BAST mingguan bersama tim Operations dan menerbitkan surat peringatan jatuh tempo piutang >45 hari (PIC: GM Finance).',
        support: 'Instruksi lintas divisi dari BOD agar penandatanganan BAST proyek wajib diselesaikan maksimal H+3 setelah pekerjaan selesai.',
        tags: ['attr-tag-bod', 'attr-tag-client']
      }
    },
    {
      id: 'kpi-fin-2',
      department_id: 'dept-fin',
      code: 'KPI-FIN-02',
      title: 'Rasio Realisasi Biaya Operasional (OPEX) terhadap Anggaran',
      unit: '%',
      weight: 35,
      polarity: 'MINIMIZE',
      ytd_method: 'AVG',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 115,
      baseline_target: 98,
      attrs: ['attr-fin', 'attr-core'],
      monthlyTargets: [98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98],
      monthlyActuals: [96.5, 97.2, 98.0, 97.5, 96.8, 97.1, 97.9, 98.2, 97.4, 96.9, 97.0, null]
    },
    {
      id: 'kpi-fin-3',
      department_id: 'dept-fin',
      code: 'KPI-FIN-03',
      title: 'Ketepatan Waktu Tutup Buku & Pelaporan Pajak Bulanan',
      unit: '%',
      weight: 25,
      polarity: 'MAXIMIZE',
      ytd_method: 'AVG',
      red_threshold: 90,
      yellow_threshold: 100,
      cap_score: 105,
      baseline_target: 100,
      attrs: ['attr-fin', 'attr-core'],
      monthlyTargets: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100],
      monthlyActuals: [100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, null]
    },
    {
      id: 'kpi-hc-1',
      department_id: 'dept-hc',
      code: 'KPI-HC-01',
      title: 'Pemenuhan Sertifikasi & Jam Pelatihan Teknisi Lapangan',
      unit: 'Jam-Orang',
      weight: 55,
      polarity: 'MAXIMIZE',
      ytd_method: 'SUM',
      red_threshold: 85,
      yellow_threshold: 100,
      cap_score: 120,
      baseline_target: 320,
      attrs: ['attr-hse', 'attr-ops'],
      monthlyTargets: [320, 320, 320, 320, 320, 320, 320, 320, 320, 320, 320, 320],
      monthlyActuals: [330, 315, 325, 340, 318, 322, 310, 305, 312, 298, 250, null],
      novMitigation: {
        problem: '[Keterbatasan Man-Power] 24 teknisi senior tidak dapat mengikuti batch sertifikasi K3 bulan November karena ditarik untuk penanganan overhaul darurat di site proyek.',
        action: 'Menyelenggarakan In-House Training & Sertifikasi Gelombang Susulan secara hybrid di site proyek pada tanggal 5-7 Desember 2026 (PIC: GM HC & HSE).',
        support: 'Persetujuan dispensasi jadwal kerja bergilir dari VP Operations selama 2 hari pelaksanaan ujian sertifikasi di site.',
        tags: ['attr-tag-sdm']
      }
    },
    {
      id: 'kpi-hc-2',
      department_id: 'dept-hc',
      code: 'KPI-HC-02',
      title: 'Kepatuhan Inspeksi Keselamatan Kerja (HSE Audit Score)',
      unit: '%',
      weight: 45,
      polarity: 'MAXIMIZE',
      ytd_method: 'AVG',
      red_threshold: 90,
      yellow_threshold: 100,
      cap_score: 110,
      baseline_target: 98,
      attrs: ['attr-hse', 'attr-strat'],
      monthlyTargets: [98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98, 98],
      monthlyActuals: [98.5, 99.0, 98.2, 98.8, 99.1, 98.4, 98.0, 98.6, 99.2, 98.9, 99.0, null]
    },
    {
      id: 'kpi-it-1',
      department_id: 'dept-it',
      code: 'KPI-IT-01',
      title: 'Uptime Infrastruktur & Aplikasi Inti Perusahaan',
      unit: '%',
      weight: 50,
      polarity: 'MAXIMIZE',
      ytd_method: 'AVG',
      red_threshold: 95,
      yellow_threshold: 99.5,
      cap_score: 105,
      baseline_target: 99.5,
      attrs: ['attr-ops', 'attr-core'],
      monthlyTargets: [99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5, 99.5],
      monthlyActuals: [99.8, 99.7, 99.6, 99.9, 99.5, 99.7, 99.8, 99.6, 99.7, 99.8, 99.7, null],
      novDraft: true
    },
    {
      id: 'kpi-it-2',
      department_id: 'dept-it',
      code: 'KPI-IT-02',
      title: 'Penyelesaian Tiket Helpdesk & Otomasi Internal SLA',
      unit: '%',
      weight: 50,
      polarity: 'MAXIMIZE',
      ytd_method: 'AVG',
      red_threshold: 85,
      yellow_threshold: 95,
      cap_score: 115,
      baseline_target: 95,
      attrs: ['attr-ops', 'attr-cust'],
      monthlyTargets: [95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95, 95],
      monthlyActuals: [96, 95, 97, 94, 96, 95, 97, 96, 95, 96, null, null],
      novDraft: true
    }
  ];

  for (const k of kpis) {
    await db.run(
      `INSERT INTO kpi_dictionary (
         id, department_id, code, title, unit, weight, polarity, ytd_method,
         red_threshold, yellow_threshold, cap_score, baseline_target, fiscal_year
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 2026)
       ON CONFLICT (id) DO NOTHING`,
      k.id,
      k.department_id,
      k.code,
      k.title,
      k.unit,
      k.weight,
      k.polarity,
      k.ytd_method,
      k.red_threshold,
      k.yellow_threshold,
      k.cap_score,
      k.baseline_target
    );

    for (const rawAttrId of k.attrs) {
      const resolvedAttrId = attrIdMap.get(rawAttrId) || rawAttrId;
      await db.run(
        `INSERT INTO kpi_attribute_assignments (kpi_id, attribute_id)
         VALUES ($1, $2)
         ON CONFLICT (kpi_id, attribute_id) DO NOTHING`,
        k.id,
        resolvedAttrId
      );
    }

    for (let m = 1; m <= 12; m++) {
      const targetVal = k.monthlyTargets[m - 1];
      const actualVal = k.monthlyActuals[m - 1];
      const hasActual = actualVal !== null && actualVal !== undefined;
      const achPct = hasActual
        ? calculateAchievementPct(targetVal, actualVal, k.polarity, k.cap_score)
        : null;
      const wScore = hasActual ? calculateWeightedScore(achPct, k.weight) : null;
      const statusColor = hasActual
        ? classifyStatusColor(achPct, k.red_threshold, k.yellow_threshold)
        : 'UNREPORTED';

      let prob = '';
      let corr = '';
      let supp = '';
      let tagsJson = '[]';

      if (m === 11 && k.novMitigation) {
        prob = k.novMitigation.problem;
        corr = k.novMitigation.action;
        supp = k.novMitigation.support;
        tagsJson = JSON.stringify(k.novMitigation.tags || []);
      } else if (statusColor === 'RED') {
        prob = `Deviasi capaian bulan ke-${m} di bawah ambang batas (${achPct}%) akibat fluktuasi beban operasional lapangan.`;
        corr = `Penyesuaian alokasi sumber daya mingguan dan evaluasi vendor oleh kepala divisi pada bulan ke-${m}.`;
        supp = `Koordinasi percepatan persetujuan operasional lintas departemen.`;
      }

      const isDraft = m === 11 && k.novDraft ? 1 : 0;
      const isLocked = m < 11 ? 1 : 0;

      await db.run(
        `INSERT INTO kpi_monthly_records (
           id, kpi_id, period_year, period_month, target_value, actual_value,
           achievement_pct, weighted_score, status_color,
           problem_identification, corrective_action, need_support, mitigation_tags,
           is_draft, is_locked
         ) VALUES ($1, $2, 2026, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         ON CONFLICT (id) DO NOTHING`,
        `rec-${k.id}-2026-${m}`,
        k.id,
        m,
        targetVal,
        actualVal,
        achPct,
        wScore,
        statusColor,
        prob,
        corr,
        supp,
        tagsJson,
        isDraft,
        isLocked
      );
    }
  }
}

async function syncStrategic2026Catalog() {
  const attrIdMap = new Map();
  for (const a of STRATEGIC_ATTRIBUTES) {
    const existingAttr = await db.get(
      `SELECT id, name FROM kpi_attributes WHERE id = $1 OR LOWER(name) = LOWER($2) LIMIT 1`,
      a.id,
      a.name
    );
    if (existingAttr) {
      if (['attr-fin', 'attr-cust', 'attr-ops', 'attr-lg'].includes(existingAttr.id)) {
        await db.run(
          `UPDATE kpi_attributes SET name = $1, description = $2 WHERE id = $3`,
          a.name,
          a.description,
          existingAttr.id
        );
      }
      attrIdMap.set(a.id, existingAttr.id);
    } else {
      await db.run(
        `INSERT INTO kpi_attributes (id, attribute_group, name, hex_color, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        a.id,
        a.attribute_group,
        a.name,
        a.hex_color,
        a.description
      );
      attrIdMap.set(a.id, a.id);
    }
  }

  const hasStrategicCatalog = await db.get(
    `SELECT id FROM kpi_dictionary WHERE id = 'kpi-fin-rev' OR code = 'KPI-FIN-01' LIMIT 1`
  );
  if (hasStrategicCatalog) {
    // Ensure canonical perspective & attributes stay accurate for all 24 strategic KPIs
    const perspectiveIds = ['attr-fin', 'attr-cust', 'attr-ops', 'attr-lg'];
    for (const k of STRATEGIC_2026_KPIS) {
      const kpiRow = await db.get(
        `SELECT id FROM kpi_dictionary WHERE id = $1 OR code = $2 LIMIT 1`,
        k.id,
        k.code
      );
      if (!kpiRow) continue;
      const canonicalPersp = attrIdMap.get(k.attrs[0]) || k.attrs[0];
      const wrongPersps = perspectiveIds.filter((pid) => pid !== canonicalPersp);
      for (const wp of wrongPersps) {
        await db.run(
          `DELETE FROM kpi_attribute_assignments WHERE kpi_id = $1 AND attribute_id = $2`,
          kpiRow.id,
          wp
        );
      }
      for (const rawAttrId of k.attrs) {
        const resolvedAttrId = attrIdMap.get(rawAttrId) || rawAttrId;
        await db.run(
          `INSERT INTO kpi_attribute_assignments (kpi_id, attribute_id)
           VALUES ($1, $2)
           ON CONFLICT (kpi_id, attribute_id) DO NOTHING`,
          kpiRow.id,
          resolvedAttrId
        );
      }
    }
    return;
  }

  // Deactivate legacy placeholder KPIs if present so each department's active weight sums to 100%
  await db.run(
    `UPDATE kpi_dictionary SET is_active = 0
     WHERE id IN (
       'kpi-ops-1', 'kpi-ops-2', 'kpi-ops-3',
       'kpi-com-1', 'kpi-com-2',
       'kpi-fin-1', 'kpi-fin-2',
       'kpi-hc-1', 'kpi-hc-2',
       'kpi-it-1', 'kpi-it-2'
     )`
  );

  for (const k of STRATEGIC_2026_KPIS) {
    const kpiRow = await db.get(
      `INSERT INTO kpi_dictionary (
         id, department_id, code, title, unit, weight, polarity, ytd_method,
         red_threshold, yellow_threshold, cap_score, baseline_target, fiscal_year,
         kpi_scope, is_cla, strategic_initiative, is_active
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 2026, $13, $14, $15, 1)
       ON CONFLICT (code) DO UPDATE SET
         title = EXCLUDED.title,
         department_id = EXCLUDED.department_id,
         unit = EXCLUDED.unit,
         weight = EXCLUDED.weight,
         polarity = EXCLUDED.polarity,
         ytd_method = EXCLUDED.ytd_method,
         baseline_target = EXCLUDED.baseline_target,
         kpi_scope = EXCLUDED.kpi_scope,
         is_cla = EXCLUDED.is_cla,
         strategic_initiative = EXCLUDED.strategic_initiative,
         is_active = 1
       RETURNING id`,
      k.id,
      k.department_id,
      k.code,
      k.title,
      k.unit,
      k.weight,
      k.polarity,
      k.ytd_method,
      k.red_threshold,
      k.yellow_threshold,
      k.cap_score,
      k.baseline_target,
      k.kpi_scope || 'DEPARTMENT',
      k.is_cla ? 1 : 0,
      k.strategic_initiative || ''
    );
    const resolvedKpiId = kpiRow?.id || k.id;

    for (const rawAttrId of k.attrs) {
      const resolvedAttrId = attrIdMap.get(rawAttrId) || rawAttrId;
      await db.run(
        `INSERT INTO kpi_attribute_assignments (kpi_id, attribute_id)
         VALUES ($1, $2)
         ON CONFLICT (kpi_id, attribute_id) DO NOTHING`,
        resolvedKpiId,
        resolvedAttrId
      );
    }

    for (let m = 1; m <= 12; m++) {
      const targetVal = k.monthlyTargets[m - 1];
      const actualVal = k.monthlyActuals[m - 1];
      const hasActual = actualVal !== null && actualVal !== undefined;
      const achPct = hasActual
        ? calculateAchievementPct(targetVal, actualVal, k.polarity, k.cap_score)
        : null;
      const wScore = hasActual ? calculateWeightedScore(achPct, k.weight) : null;
      const statusColor = hasActual
        ? classifyStatusColor(achPct, k.red_threshold, k.yellow_threshold)
        : 'UNREPORTED';

      let prob = '';
      let corr = '';
      let supp = '';
      let pic = '';
      let due = '';
      let actStatus = 'OPEN';
      let tagsJson = '[]';

      if (m === 11 && k.novMitigation) {
        prob = k.novMitigation.problem;
        corr = k.novMitigation.action;
        supp = k.novMitigation.support;
        pic = k.novMitigation.pic || '';
        due = k.novMitigation.dueDate || '';
        actStatus = k.novMitigation.status || 'OPEN';
        tagsJson = JSON.stringify(k.novMitigation.tags || []);
      } else if (statusColor === 'RED') {
        prob = `Deviasi capaian bulan ke-${m} di bawah ambang batas (${achPct}%) akibat fluktuasi beban operasional lapangan.`;
        corr = `Penyesuaian alokasi sumber daya mingguan dan evaluasi vendor oleh kepala divisi pada bulan ke-${m}.`;
        supp = `Koordinasi percepatan persetujuan operasional lintas departemen.`;
        due = `2026-${String(m).padStart(2, '0')}-28`;
      }

      const isLocked = m < 11 ? 1 : 0;

      await db.run(
        `INSERT INTO kpi_monthly_records (
           id, kpi_id, period_year, period_month, target_value, actual_value,
           achievement_pct, weighted_score, status_color,
           problem_identification, corrective_action, need_support, mitigation_tags,
           action_pic, action_due_date, action_status, is_draft, is_locked
         ) VALUES ($1, $2, 2026, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 0, $16)
         ON CONFLICT (kpi_id, period_year, period_month) DO NOTHING`,
        `rec-${resolvedKpiId}-2026-${m}`,
        resolvedKpiId,
        m,
        targetVal,
        actualVal,
        achPct,
        wScore,
        statusColor,
        prob,
        corr,
        supp,
        tagsJson,
        pic,
        due,
        actStatus,
        isLocked
      );
    }
  }
}

let initPromise = null;
async function initDatabase() {
  if (!initPromise) {
    initPromise = (async () => {
      await ensureDatabaseExists();
      await initSchema();
      await seedInitialDataIfEmpty();
      await syncStrategic2026Catalog();
      await syncExtendedGsiDepartments();
      await ensureUserPasswordColumn();
    })();
  }
  return initPromise;
}

async function syncExtendedGsiDepartments() {
  // Rename COM -> MKT (Marketing) and merge HC + GA -> HCGA (Human Capital & General Affairs)
  await db.run(
    `UPDATE departments SET code = 'MKT', name = 'Marketing', leader_name = 'Ratna Dewi (GM Marketing)' WHERE id = 'dept-com'`
  );
  await db.run(
    `UPDATE departments SET code = 'HCGA', name = 'Human Capital & General Affairs', leader_name = 'Siti Rahmawati (GM HC & GA)', description = 'Pengembangan SDM, keselamatan kerja (HSE), layanan umum (GA), dan kontribusi sosial PT GSI.' WHERE id = 'dept-hc'`
  );

  const extraDepts = [
    {
      id: 'dept-scs',
      code: 'SCS',
      name: 'Sales & Commercial Solution',
      leader_name: 'Rendra Pratama (GM Sales)',
      description: 'Akuisisi kontrak B2B, konversi pipeline penjualan, dan perluasan pelanggan Non-AHEMCE PT GSI.',
      kpi: {
        id: 'kpi-scs-01',
        code: 'KPI-SCS-01',
        title: 'B2B Sales Pipeline & Contract Closing Rate',
        unit: '%',
        target: 90,
        actuals: [88, 90, 91, 92, 90.5, 93, 94, 92.5, 95, 94, 96],
        attrId: 'attr-cust',
        attrName: 'Customer'
      }
    },
    {
      id: 'dept-mkt-extra',
      targetDeptId: 'dept-com',
      skipDeptInsert: true,
      kpi: {
        id: 'kpi-mkt-01',
        code: 'KPI-MKT-01',
        title: 'Marketing Qualified Lead & Brand Engagement Rate',
        unit: '%',
        target: 90,
        actuals: [89, 91, 90, 92, 93, 91.5, 94, 93, 95, 94.5, 95.2],
        attrId: 'attr-cust',
        attrName: 'Customer'
      }
    },
    {
      id: 'dept-ps',
      code: 'PS',
      name: 'Process Solution',
      leader_name: 'Dimas Pratama (Head of Process Solution)',
      description: 'Optimalisasi proses bisnis, standar operasional, dan solusi rekayasa proses klien PT GSI.',
      kpi: {
        id: 'kpi-ps-01',
        code: 'KPI-PS-01',
        title: 'Business Process Improvement Implementation Rate',
        unit: '%',
        target: 90,
        actuals: [88, 90, 91, 92, 91.5, 93, 94, 93.5, 95, 94.5, 96],
        attrId: 'attr-ops',
        attrName: 'Internal Process'
      }
    },
    {
      id: 'dept-ms',
      code: 'MS',
      name: 'Manpower Solution',
      leader_name: 'Andi Wijaya (Head of Manpower Solution)',
      description: 'Penyediaan, penempatan, dan pengelolaan tenaga kerja operasional serta teknisi ahli PT GSI.',
      kpi: {
        id: 'kpi-ms-01',
        code: 'KPI-MS-01',
        title: 'Manpower Deployment & Fulfillment SLA',
        unit: '%',
        target: 95,
        actuals: [94, 95, 95.5, 96, 96.5, 95, 97, 96.8, 97.5, 98, 98.2],
        attrId: 'attr-lg',
        attrName: 'Learning & Growth'
      }
    }
  ];

  for (const d of extraDepts) {
    const targetDeptId = d.targetDeptId || d.id;
    if (!d.skipDeptInsert) {
      await db.run(
        `INSERT INTO departments (id, code, name, leader_name, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        d.id,
        d.code,
        d.name,
        d.leader_name,
        d.description
      );
    }

    const existingKpi = await db.get(
      `SELECT id FROM kpi_dictionary WHERE id = $1 OR code = $2 LIMIT 1`,
      d.kpi.id,
      d.kpi.code
    );
    if (!existingKpi) {
      await db.run(
        `INSERT INTO kpi_dictionary (
           id, department_id, code, title, unit, polarity, ytd_method,
           weight, cap_score, red_threshold, yellow_threshold, baseline_target,
           kpi_scope, strategic_initiative, is_cla
         ) VALUES ($1, $2, $3, $4, $5, 'MAXIMIZE', 'AVG', 100, 120, 85, 100, $6, 'DEPARTMENT', '', 0)
         ON CONFLICT (id) DO NOTHING`,
        d.kpi.id,
        targetDeptId,
        d.kpi.code,
        d.kpi.title,
        d.kpi.unit,
        d.kpi.target
      );
      const attrRow = await db.get(
        `SELECT id FROM kpi_attributes WHERE id = $1 OR LOWER(name) = LOWER($2) LIMIT 1`,
        d.kpi.attrId,
        d.kpi.attrName
      );
      if (attrRow) {
        await db.run(
          `INSERT INTO kpi_attribute_assignments (kpi_id, attribute_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          d.kpi.id,
          attrRow.id
        );
      }
      for (let m = 1; m <= 11; m++) {
        const act = d.kpi.actuals[m - 1];
        const ach = calculateAchievementPct(act, d.kpi.target, 'MAXIMIZE', 120);
        const wScore = calculateWeightedScore(ach, 100);
        const st = classifyStatusColor(ach, 85, 100);
        await db.run(
          `INSERT INTO kpi_monthly_records (
             id, kpi_id, period_year, period_month, target_value, actual_value,
             achievement_pct, weighted_score, status_color, is_draft, is_locked
           ) VALUES ($1, $2, 2026, $3, $4, $5, $6, $7, $8, 0, $9)
           ON CONFLICT (kpi_id, period_year, period_month) DO NOTHING`,
          `rec-${d.kpi.id}-2026-${m}`,
          d.kpi.id,
          m,
          d.kpi.target,
          act,
          ach,
          wScore,
          st,
          m < 11 ? 1 : 0
        );
      }
    }
  }

  // Realign KPIs to their most relevant GSI departments & keep every department at 100% weight
  const kpiRealignments = [
    // MKT (100%): Customer Satisfaction + Marketing Qualified Lead
    { code: 'KPI-COM-01', deptId: 'dept-com', weight: 50 },
    { code: 'KPI-MKT-01', deptId: 'dept-com', weight: 50 },
    // SCS (100%): New Customer Non-AHEMCE + B2B Sales Pipeline & Closing Rate
    { code: 'KPI-COM-02', deptId: 'dept-scs', weight: 50 },
    { code: 'KPI-SCS-01', deptId: 'dept-scs', weight: 50 },
    // HCGA (100%): HC (60%) + GA/CSR (20%) + HSE/ESG AFR/AGC/AFC (20%)
    { code: 'KPI-HC-01', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-HC-02', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-HC-03', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-HC-04', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-HC-05', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-HC-06', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-COM-03', deptId: 'dept-hc', weight: 5 },
    { code: 'KPI-COM-04', deptId: 'dept-hc', weight: 5 },
    { code: 'KPI-GA-01', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-OPS-01', deptId: 'dept-hc', weight: 10 },
    { code: 'KPI-OPS-05', deptId: 'dept-hc', weight: 5 },
    { code: 'KPI-OPS-06', deptId: 'dept-hc', weight: 5 },
    // PS (100%): Process Improvement + Productivity Asset + Governance & Compliance + ICSA + ACMS
    { code: 'KPI-PS-01', deptId: 'dept-ps', weight: 30 },
    { code: 'KPI-OPS-02', deptId: 'dept-ps', weight: 25 },
    { code: 'KPI-OPS-04', deptId: 'dept-ps', weight: 20 },
    { code: 'KPI-FIN-04', deptId: 'dept-ps', weight: 15 },
    { code: 'KPI-OPS-07', deptId: 'dept-ps', weight: 10 },
    // MS (100%): Manpower Deployment SLA + Manpower Productivity Ratio
    { code: 'KPI-MS-01', deptId: 'dept-ms', weight: 50 },
    { code: 'KPI-OPS-03', deptId: 'dept-ms', weight: 50 },
    // FAT (100%)
    { code: 'KPI-FIN-01', deptId: 'dept-fin', weight: 40 },
    { code: 'KPI-FIN-02', deptId: 'dept-fin', weight: 35 },
    { code: 'KPI-FIN-03', deptId: 'dept-fin', weight: 25 }
  ];

  for (const r of kpiRealignments) {
    await db.run(
      `UPDATE kpi_dictionary SET department_id = $1, weight = $2 WHERE code = $3`,
      r.deptId,
      r.weight,
      r.code
    );
  }

  // Reassign any users from merged dept-ga / removed dept-ops and delete dept-ga & dept-ops
  await db.run(`UPDATE users SET department_id = 'dept-hc' WHERE department_id = 'dept-ga'`);
  await db.run(`UPDATE users SET department_id = 'dept-ps' WHERE department_id = 'dept-ops'`);
  await db.run(`DELETE FROM departments WHERE id IN ('dept-ga', 'dept-ops')`);

  // Ensure GA, PS, MS KPIs have perspective attributes assigned and recompute weighted_score after weight changes
  const extraAttrBindings = [
    { kpiCode: 'KPI-GA-01', attrId: 'attr-ops', attrName: 'Internal Process' },
    { kpiCode: 'KPI-PS-01', attrId: 'attr-ops', attrName: 'Internal Process' },
    { kpiCode: 'KPI-MS-01', attrId: 'attr-lg', attrName: 'Learning & Growth' }
  ];
  for (const b of extraAttrBindings) {
    const kRow = await db.get(`SELECT id FROM kpi_dictionary WHERE code = $1 LIMIT 1`, b.kpiCode);
    const aRow = await db.get(
      `SELECT id FROM kpi_attributes WHERE id = $1 OR LOWER(name) = LOWER($2) LIMIT 1`,
      b.attrId,
      b.attrName
    );
    if (kRow && aRow) {
      await db.run(
        `INSERT INTO kpi_attribute_assignments (kpi_id, attribute_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        kRow.id,
        aRow.id
      );
    }
  }

  await db.run(`
    UPDATE kpi_monthly_records r
    SET weighted_score = ROUND(((r.achievement_pct * k.weight) / 100.0)::numeric, 2)
    FROM kpi_dictionary k
    WHERE r.kpi_id = k.id AND r.achievement_pct IS NOT NULL
  `);

  // Remove duplicate test KPI-HC-002 so HC sums cleanly to 100%
  await db.run(`DELETE FROM kpi_dictionary WHERE code = 'KPI-HC-002'`);

  // Seed default Division Leader accounts for GA, PS, and MS
  const extraUsers = [
    {
      id: 'usr-scs',
      department_id: 'dept-scs',
      name: 'Rendra Pratama (GM Sales)',
      email: 'rendra.scs@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'GM Sales & Commercial Solution'
    },
    {
      id: 'usr-ga',
      department_id: 'dept-hc',
      name: 'Rini Kartika (Manager GA)',
      email: 'rini.ga@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'Manager General Affairs'
    },
    {
      id: 'usr-ps',
      department_id: 'dept-ps',
      name: 'Dimas Pratama (Head of Process Solution)',
      email: 'dimas.ps@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'Head of Process Solution'
    },
    {
      id: 'usr-ms',
      department_id: 'dept-ms',
      name: 'Andi Wijaya (Head of Manpower Solution)',
      email: 'andi.ms@gsi.co.id',
      role: 'DIV_LEADER',
      title: 'Head of Manpower Solution'
    }
  ];
  const defaultHash = hashPassword('rahma2026');
  for (const u of extraUsers) {
    await db.run(
      `INSERT INTO users (id, department_id, name, email, role, title, password_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (email) DO NOTHING`,
      u.id,
      u.department_id,
      u.name,
      u.email,
      u.role,
      u.title,
      defaultHash
    );
  }
}

async function authenticateUser(email, password) {
  if (!email || !password) return null;
  const user = await db.get(
    `SELECT u.id, u.department_id, u.name, u.email, u.role, u.title, u.password_hash,
            d.code as department_code, d.name as department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE LOWER(u.email) = LOWER($1)`,
    email.trim()
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return null;
  }
  const { password_hash, ...safeUser } = user;
  return safeUser;
}

const PERSPECTIVE_PRIORITY_ORDER = {
  'attr-fin': 1,
  'attr-cust': 2,
  'attr-ops': 3,
  'attr-lg': 4
};

function getAttributePriorityRank(attr) {
  if (!attr) return 999;
  if (PERSPECTIVE_PRIORITY_ORDER[attr.id] !== undefined) {
    return PERSPECTIVE_PRIORITY_ORDER[attr.id];
  }
  const nameNorm = String(attr.name || '').trim().toLowerCase();
  if (nameNorm === 'finance' || nameNorm === 'financial perspective') return 1;
  if (nameNorm === 'customer' || nameNorm === 'customer & sla') return 2;
  if (nameNorm === 'internal process' || nameNorm === 'internal process & ops') return 3;
  if (nameNorm === 'learning & growth') return 4;
  return 999;
}

function compareAttributesByPriority(a, b) {
  const rankA = getAttributePriorityRank(a);
  const rankB = getAttributePriorityRank(b);
  if (rankA !== rankB) return rankA - rankB;
  const groupCmp = String(a.attribute_group || '').localeCompare(String(b.attribute_group || ''));
  if (groupCmp !== 0) return groupCmp;
  return String(a.name || '').localeCompare(String(b.name || ''));
}

async function getAllAttributes() {
  const rows = await db.all(
    `SELECT a.*,
      (SELECT COUNT(*) FROM kpi_attribute_assignments ka WHERE ka.attribute_id = a.id) as usage_count
     FROM kpi_attributes a
     ORDER BY a.attribute_group ASC, a.name ASC`
  );

  return rows
    .map((r) => ({
      ...r,
      usage_count: Number(r.usage_count || 0),
      is_active: Boolean(r.is_active),
      accent: computeHexAccentMeta(r.hex_color)
    }))
    .sort(compareAttributesByPriority);
}

async function getEnrichedKpis({ departmentId = null, year = 2026, month = 11 } = {}) {
  const allAttrs = await getAllAttributes();
  const attrMap = new Map(allAttrs.map((a) => [a.id, a]));

  let sql = `
    SELECT k.*, d.code as department_code, d.name as department_name, d.leader_name
    FROM kpi_dictionary k
    JOIN departments d ON d.id = k.department_id
    WHERE k.fiscal_year = $1 AND k.is_active = 1
  `;
  const params = [Number(year)];
  if (departmentId && departmentId !== 'ALL') {
    sql += ` AND k.department_id = $2`;
    params.push(departmentId);
  }
  sql += ` ORDER BY d.code ASC, k.code ASC`;

  const [kpis, assignRows, recordRows] = await Promise.all([
    db.all(sql, params),
    db.all(`SELECT kpi_id, attribute_id FROM kpi_attribute_assignments`),
    db.all(
      `SELECT * FROM kpi_monthly_records WHERE period_year = $1 ORDER BY period_month ASC`,
      Number(year)
    )
  ]);

  const assignByKpi = new Map();
  for (const row of assignRows) {
    if (!assignByKpi.has(row.kpi_id)) assignByKpi.set(row.kpi_id, []);
    const attr = attrMap.get(row.attribute_id);
    if (attr) assignByKpi.get(row.kpi_id).push(attr);
  }

  const recordsByKpi = new Map();
  for (const rec of recordRows) {
    if (!recordsByKpi.has(rec.kpi_id)) recordsByKpi.set(rec.kpi_id, []);
    recordsByKpi.get(rec.kpi_id).push(rec);
  }

  const enriched = kpis.map((kpi) => {
    const attributes = (assignByKpi.get(kpi.id) || []).slice().sort(compareAttributesByPriority);
    const primaryAccent = attributes[0]?.accent || computeHexAccentMeta('#2563EB');
    const monthlyRecords = recordsByKpi.get(kpi.id) || [];

    const currentRecord = monthlyRecords.find((r) => Number(r.period_month) === Number(month)) || {
      kpi_id: kpi.id,
      period_year: Number(year),
      period_month: Number(month),
      target_value: kpi.baseline_target,
      actual_value: null,
      achievement_pct: null,
      weighted_score: null,
      status_color: 'UNREPORTED',
      problem_identification: '',
      corrective_action: '',
      need_support: '',
      mitigation_tags: '[]',
      pica_code: '',
      action_pic: '',
      action_due_date: '',
      action_status: 'OPEN',
      is_draft: 0,
      is_locked: 0
    };

    const carryOverMitigations = monthlyRecords
      .filter((r) => {
        const m = Number(r.period_month);
        if (m > Number(month)) return false;
        const st = (r.action_status || 'OPEN').toUpperCase();
        if (st === 'CLOSED') return false;
        const hasMitigation =
          r.status_color === 'RED' ||
          String(r.problem_identification || '').trim().length > 0 ||
          String(r.corrective_action || '').trim().length > 0 ||
          String(r.need_support || '').trim().length > 0 ||
          String(r.pica_code || '').trim().length > 0;
        return hasMitigation;
      })
      .map((r) => ({
        recordId: r.id,
        kpi_id: kpi.id,
        period_year: Number(r.period_year),
        period_month: Number(r.period_month),
        achievement_pct: r.achievement_pct,
        status_color: r.status_color,
        problem_identification: r.problem_identification || '',
        corrective_action: r.corrective_action || '',
        need_support: r.need_support || '',
        pica_code: r.pica_code || '',
        action_pic: r.action_pic || kpi.leader_name || '',
        action_due_date: r.action_due_date || '',
        action_status: (r.action_status || 'OPEN').toUpperCase()
      }));

    const prevRecord =
      Number(month) > 1
        ? monthlyRecords.find((r) => Number(r.period_month) === Number(month) - 1)
        : null;

    const seriesForYtd = monthlyRecords.map((r) => ({
      month: Number(r.period_month),
      target: r.target_value,
      actual: r.actual_value
    }));
    const ytd = calculateYtdMetrics(seriesForYtd, Number(month), kpi);

    let momDeltaPct = null;
    if (
      currentRecord.achievement_pct !== null &&
      currentRecord.achievement_pct !== undefined &&
      prevRecord &&
      prevRecord.achievement_pct !== null &&
      prevRecord.achievement_pct !== undefined
    ) {
      momDeltaPct = Number(
        (Number(currentRecord.achievement_pct) - Number(prevRecord.achievement_pct)).toFixed(2)
      );
    }

    const startSpark = Math.max(1, Number(month) - 5);
    const sparkline = [];
    for (let m = startSpark; m <= Number(month); m++) {
      const r = monthlyRecords.find((item) => Number(item.period_month) === m);
      sparkline.push({
        month: m,
        achievement_pct: r && r.achievement_pct !== null ? Number(r.achievement_pct) : null,
        status_color: r ? r.status_color : 'UNREPORTED'
      });
    }

    let parsedMitigationTags = [];
    try {
      parsedMitigationTags = JSON.parse(currentRecord.mitigation_tags || '[]');
    } catch {
      parsedMitigationTags = [];
    }
    const mitigationTagObjects = parsedMitigationTags
      .map((id) => attrMap.get(id))
      .filter(Boolean);

    let parsedBridgeEvidence = {};
    try {
      parsedBridgeEvidence = JSON.parse(currentRecord.bridge_evidence_json || '{}');
    } catch {
      parsedBridgeEvidence = {};
    }

    return {
      ...kpi,
      target_locked: Boolean(kpi.target_locked),
      attributes,
      primaryAccent,
      current: {
        ...currentRecord,
        action_pic: currentRecord.action_pic || '',
        action_due_date: currentRecord.action_due_date || '',
        action_status: (currentRecord.action_status || 'OPEN').toUpperCase(),
        bridge_source: currentRecord.bridge_source || parsedBridgeEvidence.source || '',
        bridge_evidence: parsedBridgeEvidence,
        is_draft: Boolean(currentRecord.is_draft),
        is_locked: Boolean(currentRecord.is_locked),
        mitigationTagIds: parsedMitigationTags,
        mitigationTagObjects
      },
      carryOverMitigations,
      ytd,
      momDeltaPct,
      sparkline,
      monthlyHistory: monthlyRecords.map((r) => {
        let rTagIds = [];
        try {
          rTagIds = JSON.parse(r.mitigation_tags || '[]');
        } catch {
          rTagIds = [];
        }
        return {
          month: Number(r.period_month),
          target_value: r.target_value,
          actual_value: r.actual_value,
          achievement_pct: r.achievement_pct,
          weighted_score: r.weighted_score,
          status_color: r.status_color,
          is_draft: Boolean(r.is_draft),
          problem_identification: r.problem_identification || '',
          corrective_action: r.corrective_action || '',
          need_support: r.need_support || '',
          mitigationTagIds: rTagIds,
          mitigationTagObjects: rTagIds.map((id) => attrMap.get(id)).filter(Boolean)
        };
      })
    };
  });

  return enriched.sort((a, b) => {
    const rankA = getAttributePriorityRank(a.attributes?.[0]);
    const rankB = getAttributePriorityRank(b.attributes?.[0]);
    if (rankA !== rankB) return rankA - rankB;
    const orderA = STRATEGIC_KPI_ORDER_MAP.has(a.id)
      ? STRATEGIC_KPI_ORDER_MAP.get(a.id)
      : STRATEGIC_KPI_ORDER_MAP.has(a.code)
      ? STRATEGIC_KPI_ORDER_MAP.get(a.code)
      : 9999;
    const orderB = STRATEGIC_KPI_ORDER_MAP.has(b.id)
      ? STRATEGIC_KPI_ORDER_MAP.get(b.id)
      : STRATEGIC_KPI_ORDER_MAP.has(b.code)
      ? STRATEGIC_KPI_ORDER_MAP.get(b.code)
      : 9999;
    if (orderA !== orderB) return orderA - orderB;
    const deptCmp = String(a.department_code || '').localeCompare(String(b.department_code || ''));
    if (deptCmp !== 0) return deptCmp;
    return String(a.code || '').localeCompare(String(b.code || ''));
  });
}

async function getDashboardSummary({ year = 2026, month = 11, mode = 'MONTHLY' } = {}) {
  const [departments, attributes, kpis] = await Promise.all([
    db.all(`SELECT * FROM departments WHERE is_active = 1 ORDER BY code ASC`),
    getAllAttributes(),
    getEnrichedKpis({ year, month })
  ]);

  const departmentSummaries = departments.map((dept) => {
    const deptKpis = kpis.filter((k) => k.department_id === dept.id);
    const totalWeight = Number(
      deptKpis.reduce((acc, k) => acc + Number(k.weight || 0), 0).toFixed(2)
    );

    let monthlyWeightedSum = 0;
    let ytdWeightedSum = 0;
    let reportedCount = 0;
    let submittedFinalCount = 0;
    let redCount = 0;
    let yellowCount = 0;
    let greenCount = 0;

    for (const k of deptKpis) {
      const hasActual =
        k.current.actual_value !== null && k.current.actual_value !== undefined;
      if (hasActual) {
        reportedCount++;
        if (!k.current.is_draft) {
          submittedFinalCount++;
        }
      }

      const activeStatus =
        mode === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color;
      if (activeStatus === 'RED') redCount++;
      else if (activeStatus === 'YELLOW') yellowCount++;
      else if (activeStatus === 'GREEN') greenCount++;

      monthlyWeightedSum += Number(k.current.weighted_score || 0);
      ytdWeightedSum += Number(k.ytd.ytdWeightedScore || 0);
    }

    const monthlyScore = Number(monthlyWeightedSum.toFixed(2));
    const ytdScore = Number(ytdWeightedSum.toFixed(2));
    const activeScore = mode === 'YTD' ? ytdScore : monthlyScore;
    const statusColor = classifyStatusColor(activeScore, 85, 100);

    let submissionStatus = 'NOT_STARTED';
    if (deptKpis.length > 0 && submittedFinalCount === deptKpis.length) {
      submissionStatus = 'SUBMITTED';
    } else if (reportedCount > 0) {
      submissionStatus = 'DRAFT';
    }

    const monthlyHeatmap = [];
    for (let m = 1; m <= 12; m++) {
      let mScore = 0;
      let mReported = 0;
      for (const k of deptKpis) {
        const h = k.monthlyHistory.find((item) => item.month === m);
        if (h && h.actual_value !== null && h.actual_value !== undefined) {
          mReported++;
          mScore += Number(h.weighted_score || 0);
        }
      }
      const roundedScore = mReported > 0 ? Number(mScore.toFixed(1)) : null;
      monthlyHeatmap.push({
        month: m,
        score: roundedScore,
        status_color:
          roundedScore !== null ? classifyStatusColor(roundedScore, 85, 100) : 'UNREPORTED'
      });
    }

    return {
      ...dept,
      kpiCount: deptKpis.length,
      totalWeight,
      isWeightValid: Math.abs(totalWeight - 100) < 0.01,
      reportedCount,
      submittedFinalCount,
      submissionStatus,
      monthlyScore,
      ytdScore,
      activeScore,
      statusColor,
      counts: {
        green: greenCount,
        yellow: yellowCount,
        red: redCount
      },
      monthlyHeatmap
    };
  });

  const activeDepts = departmentSummaries.filter((d) => d.kpiCount > 0);
  const corporateMonthlyScore =
    activeDepts.length > 0
      ? Number(
          (
            activeDepts.reduce((acc, d) => acc + d.monthlyScore, 0) / activeDepts.length
          ).toFixed(2)
        )
      : 0;
  const corporateYtdScore =
    activeDepts.length > 0
      ? Number(
          (
            activeDepts.reduce((acc, d) => acc + d.ytdScore, 0) / activeDepts.length
          ).toFixed(2)
        )
      : 0;
  const corporateActiveScore = mode === 'YTD' ? corporateYtdScore : corporateMonthlyScore;

  const redEscalations = kpis.filter((k) => {
    const st = mode === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color;
    return st === 'RED' || k.current.status_color === 'RED';
  });

  const bodSupportRequests = [];
  for (const k of kpis) {
    const curSupport = String(k.current.need_support || '').trim();
    if (curSupport.length > 0) {
      bodSupportRequests.push({
        recordId: k.current.id || null,
        kpiId: k.id,
        code: k.code,
        title: k.title,
        department_id: k.department_id,
        department_code: k.department_code,
        department_name: k.department_name,
        leader_name: k.leader_name,
        period_year: Number(year),
        period_month: Number(month),
        achievement_pct: k.current.achievement_pct,
        status_color: k.current.status_color,
        problem_identification: k.current.problem_identification || '',
        corrective_action: k.current.corrective_action || '',
        need_support: curSupport,
        pica_code: k.current.pica_code || '',
        action_pic: k.current.action_pic || k.leader_name || '',
        action_due_date: k.current.action_due_date || '',
        action_status: k.current.action_status || 'OPEN',
        isCarryOver: false
      });
    }
    for (const co of k.carryOverMitigations || []) {
      if (Number(co.period_month) === Number(month) && Number(co.period_year) === Number(year)) continue;
      const coSupport = String(co.need_support || '').trim();
      if (coSupport.length > 0) {
        bodSupportRequests.push({
          recordId: co.recordId,
          kpiId: k.id,
          code: k.code,
          title: k.title,
          department_id: k.department_id,
          department_code: k.department_code,
          department_name: k.department_name,
          leader_name: k.leader_name,
          period_year: co.period_year,
          period_month: co.period_month,
          achievement_pct: co.achievement_pct,
          status_color: co.status_color,
          problem_identification: co.problem_identification || '',
          corrective_action: co.corrective_action || '',
          need_support: coSupport,
          pica_code: co.pica_code || '',
          action_pic: co.action_pic || k.leader_name || '',
          action_due_date: co.action_due_date || '',
          action_status: co.action_status || 'OPEN',
          isCarryOver: true
        });
      }
    }
  }

  const submittedDepts = departmentSummaries.filter((d) => d.submissionStatus === 'SUBMITTED');
  const pendingDepts = departmentSummaries.filter((d) => d.submissionStatus !== 'SUBMITTED');

  const claKpis = kpis.filter((k) => Number(k.is_cla) === 1 || k.kpi_scope === 'COMPANY' || k.kpi_scope === 'HYBRID');
  const claAchList = claKpis
    .map((k) => (mode === 'YTD' ? k.ytd.ytdAchievementPct : k.current.achievement_pct))
    .filter((v) => v !== null && v !== undefined);
  const companyClaScore =
    claAchList.length > 0
      ? Number((claAchList.reduce((acc, v) => acc + Number(v), 0) / claAchList.length).toFixed(2))
      : 0;

  let continuityAlerts = await db.all(
    `SELECT * FROM bridge_continuity_signals ORDER BY contract_days_left ASC, id ASC`
  );
  if (continuityAlerts.length === 0) {
    const defaultSignals = [
      {
        id: 'cont-preston-derby-01',
        source_app: 'PRESTON_DERBY',
        person_name: 'Raka Pratama (Intern Data Engineer)',
        project_name: 'Integrasi Telemetri Armada Tambang',
        department_code: 'ITDT',
        contract_days_left: 14,
        handover_status: 'PENDING_MENTOR_REVIEW',
        handover_code: 'HO-ITDT-2026-11',
        target_path: '/handover/HO-ITDT-2026-11',
        risk_summary: 'Kontrak magang berakhir dalam 14 hari (PRESTON), namun paket serah terima di DERBY masih berstatus PENDING_MENTOR_REVIEW (belum VERIFIED & LOCKED).'
      },
      {
        id: 'cont-preston-derby-02',
        source_app: 'PRESTON_DERBY',
        person_name: 'Salsa Nabila (Intern HCGA Analytics)',
        project_name: 'Otomatisasi SLA Kontrak Vendor',
        department_code: 'HCGA',
        contract_days_left: 24,
        handover_status: 'DRAFT',
        handover_code: 'HO-HCGA-2026-09',
        target_path: '/handover/HO-HCGA-2026-09',
        risk_summary: 'Kontrak magang berakhir dalam 24 hari (PRESTON), sedangkan dokumentasi handover di DERBY masih DRAFT (belum VERIFIED & LOCKED).'
      }
    ];
    for (const sig of defaultSignals) {
      await db.run(
        `INSERT INTO bridge_continuity_signals (
           id, source_app, person_name, project_name, department_code,
           contract_days_left, handover_status, handover_code, target_path, risk_summary
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        sig.id,
        sig.source_app,
        sig.person_name,
        sig.project_name,
        sig.department_code,
        sig.contract_days_left,
        sig.handover_status,
        sig.handover_code,
        sig.target_path,
        sig.risk_summary
      );
    }
    continuityAlerts = await db.all(
      `SELECT * FROM bridge_continuity_signals ORDER BY contract_days_left ASC, id ASC`
    );
  }

  const criticalContinuityAlerts = continuityAlerts.filter(
    (c) =>
      Number(c.contract_days_left) <= 30 &&
      String(c.handover_status || '').toUpperCase() !== 'VERIFIED_AND_LOCKED'
  );
  const hcgaDept = departmentSummaries.find((d) => d.code === 'HCGA');
  const dsDept = departmentSummaries.find((d) => d.code === 'DS' || d.code === 'ITDT');
  const fleetExecutiveSummary = {
    preston: {
      departmentCode: 'HCGA',
      scorePct: hcgaDept ? hcgaDept.monthlyScore : null,
      ytdPct: hcgaDept ? hcgaDept.ytdScore : null,
      expiringInternsCount: criticalContinuityAlerts.length,
      slaSummary: hcgaDept
        ? `${hcgaDept.kpiCount} KPI HCGA aktif • Capaian ${hcgaDept.monthlyScore}%`
        : 'Data rekrutmen & magang PRESTON tersinkronisasi'
    },
    derby: {
      departmentCode: dsDept ? dsDept.code : 'ITDT',
      scorePct: dsDept ? dsDept.monthlyScore : null,
      ytdPct: dsDept ? dsDept.ytdScore : null,
      unverifiedHandoversCount: criticalContinuityAlerts.length,
      transferSummary: dsDept
        ? `${dsDept.kpiCount} KPI Digital/ITDT aktif • Capaian ${dsDept.monthlyScore}%`
        : 'Kesehatan transfer pengetahuan DERBY tersinkronisasi'
    },
    criticalContinuityCount: criticalContinuityAlerts.length
  };

  return {
    period: {
      year: Number(year),
      month: Number(month),
      mode
    },
    corporate: {
      monthlyScore: corporateMonthlyScore,
      ytdScore: corporateYtdScore,
      activeScore: corporateActiveScore,
      companyClaScore,
      claCount: claKpis.length,
      companyCount: kpis.filter((k) => k.kpi_scope === 'COMPANY').length,
      hybridCount: kpis.filter((k) => k.kpi_scope === 'HYBRID').length,
      departmentCount: kpis.filter((k) => (k.kpi_scope || 'DEPARTMENT') === 'DEPARTMENT').length,
      statusColor: classifyStatusColor(corporateActiveScore, 85, 100),
      totalKpis: kpis.length,
      greenCount: kpis.filter(
        (k) =>
          (mode === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color) === 'GREEN'
      ).length,
      yellowCount: kpis.filter(
        (k) =>
          (mode === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color) === 'YELLOW'
      ).length,
      redCount: kpis.filter(
        (k) =>
          (mode === 'YTD' ? k.ytd.ytdStatusColor : k.current.status_color) === 'RED'
      ).length
    },
    submissionTracker: {
      totalDepartments: departmentSummaries.length,
      submittedCount: submittedDepts.length,
      pendingCount: pendingDepts.length,
      pendingDepartments: pendingDepts.map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        leader_name: d.leader_name,
        status: d.submissionStatus,
        progress: `${d.submittedFinalCount}/${d.kpiCount} KPI`
      }))
    },
    departments: departmentSummaries,
    attributes,
    redEscalations,
    bodSupportRequests,
    continuityAlerts: criticalContinuityAlerts,
    fleetExecutiveSummary,
    kpis
  };
}

async function logAudit({ actor, action, entityType, entityId = '', summary, details = {} }) {
  try {
    const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await db.run(
      `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, details_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      id,
      actor?.id || 'system',
      actor?.name || 'System',
      actor?.role || 'SYSTEM',
      action,
      entityType,
      String(entityId || ''),
      summary,
      JSON.stringify(details || {})
    );
  } catch (_err) {
    // Non-fatal audit logging
  }
}

async function getAuditLogs(limit = 100) {
  const safeLimit = Math.max(1, Math.min(300, Number(limit) || 100));
  return db.all(
    `SELECT id, actor_id, actor_name, actor_role, action, entity_type, entity_id, summary, details_json, created_at
     FROM audit_logs
     ORDER BY created_at DESC
     LIMIT $1`,
    safeLimit
  );
}

module.exports = {
  db,
  pool,
  initDatabase,
  getAllAttributes,
  getEnrichedKpis,
  getDashboardSummary,
  normalizeHexColor,
  computeHexAccentMeta,
  hashPassword,
  verifyPassword,
  authenticateUser,
  logAudit,
  getAuditLogs
};

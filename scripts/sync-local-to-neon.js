/**
 * Sync Local PostgreSQL (127.0.0.1:5432/rahma_kpi) -> Hosted Neon (DATABASE_URL)
 * serta menyelaraskan avatar_url Vercel Blob dari Neon ke Local agar 100% identik.
 *
 * Penggunaan:
 *   node --env-file=.env scripts/sync-local-to-neon.js
 */

const { Pool } = require('pg');

const DB_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!DB_URL) {
  console.error('❌ DATABASE_URL tidak ditemukan di environment (.env).');
  process.exit(1);
}

const localPool = new Pool({
  host: process.env.LOCAL_PGHOST || '127.0.0.1',
  port: Number(process.env.LOCAL_PGPORT || 5432),
  user: process.env.LOCAL_PGUSER || 'postgres',
  password:
    process.env.LOCAL_PGPASSWORD && process.env.LOCAL_PGPASSWORD !== 'NULL'
      ? process.env.LOCAL_PGPASSWORD
      : undefined,
  database: process.env.LOCAL_PGDATABASE || 'rahma_kpi'
});

const neonPool = new Pool({
  connectionString: DB_URL,
  ssl: /localhost|127\.0\.0\.1/i.test(DB_URL) ? false : { rejectUnauthorized: false }
});

async function getSharedColumns(localDb, neonDb, tableName) {
  const [lCols, nCols] = await Promise.all([
    localDb.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [tableName]),
    neonDb.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [tableName])
  ]);
  const neonSet = new Set(nCols.rows.map((r) => r.column_name));
  return lCols.rows.map((r) => r.column_name).filter((c) => neonSet.has(c));
}

async function copyTable(localDb, neonClient, tableName, transformRow = null) {
  const cols = await getSharedColumns(localDb, neonClient, tableName);
  if (cols.length === 0) return 0;
  const colList = cols.map((c) => `"${c}"`).join(', ');
  const { rows } = await localDb.query(`SELECT ${colList} FROM "${tableName}"`);
  if (rows.length === 0) return 0;

  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  const sql = `INSERT INTO "${tableName}" (${colList}) VALUES (${placeholders})`;
  for (const rawRow of rows) {
    const row = transformRow ? transformRow(rawRow) : rawRow;
    const values = cols.map((c) => row[c]);
    await neonClient.query(sql, values);
  }
  return rows.length;
}

async function main() {
  const neonClient = await neonPool.connect();
  try {
    // 1. Ambil avatar_url Vercel Blob terbaru dari Neon berdasarkan email agar tidak tertimpa
    const neonAvatars = await neonClient.query(
      `SELECT LOWER(email) AS email_key, avatar_url FROM users WHERE avatar_url LIKE '/api/avatar/view%'`
    );
    const neonAvatarByEmail = new Map(neonAvatars.rows.map((r) => [r.email_key, r.avatar_url]));

    // 2. Pastikan kolom avatar_url tersedia di Local dan salin avatar Blob dari Neon
    await localPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;`);
    for (const [emailKey, avUrl] of neonAvatarByEmail.entries()) {
      await localPool.query(`UPDATE users SET avatar_url = $1 WHERE LOWER(email) = $2`, [avUrl, emailKey]);
    }

    await neonClient.query('BEGIN');
    await neonClient.query(
      `TRUNCATE TABLE kpi_attribute_assignments, kpi_monthly_records, kpi_dictionary, kpi_attributes, users, departments, audit_logs, processed_bridge_events CASCADE`
    );

    const deptCount = await copyTable(localPool, neonClient, 'departments');
    const userCount = await copyTable(localPool, neonClient, 'users', (u) => ({
      ...u,
      avatar_url: neonAvatarByEmail.get(String(u.email || '').toLowerCase()) || u.avatar_url || null
    }));
    const attrCount = await copyTable(localPool, neonClient, 'kpi_attributes');
    const kpiCount = await copyTable(localPool, neonClient, 'kpi_dictionary');
    const assignCount = await copyTable(localPool, neonClient, 'kpi_attribute_assignments');
    const recCount = await copyTable(localPool, neonClient, 'kpi_monthly_records');
    const auditCount = await copyTable(localPool, neonClient, 'audit_logs');
    const bridgeCount = await copyTable(localPool, neonClient, 'processed_bridge_events');

    await neonClient.query('COMMIT');
    console.log(
      `✅ Sinkronisasi selesai: ${deptCount} dept, ${userCount} users, ${attrCount} attrs, ${kpiCount} KPI, ${assignCount} relasi, ${recCount} records, ${auditCount} audit, ${bridgeCount} bridge.`
    );
  } catch (err) {
    await neonClient.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    neonClient.release();
    await localPool.end();
    await neonPool.end();
  }
}

main().catch((err) => {
  console.error('❌ Gagal sinkronisasi DB:', err);
  process.exit(1);
});

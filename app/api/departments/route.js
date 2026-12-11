import { db, isDepartmentVisibleInActivePhase } from '../../../src/db.js';
import { requireAuth } from '../../../src/lib/auth.js';
import { jsonOk, jsonError, parseJsonBody, handleRouteError } from '../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;

    const rawDepartments = await db.all(
      `SELECT * FROM departments WHERE is_active = 1 ORDER BY code ASC`
    );
    const departments = rawDepartments.filter((d) => isDepartmentVisibleInActivePhase(d.code));
    return jsonOk({ departments });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const { code, name, leader_name, description = '' } = body;

    if (!code || !code.trim() || !name || !name.trim() || !leader_name || !leader_name.trim()) {
      return jsonError('Kode Divisi, Nama Departemen, dan Nama Division Leader wajib diisi.', 400);
    }

    const normCode = code.trim().toUpperCase();
    const dup = await db.get(`SELECT id FROM departments WHERE UPPER(code) = UPPER(?)`, normCode);
    if (dup) {
      return jsonError(`Kode departemen "${normCode}" sudah terdaftar.`, 409);
    }

    const deptId = `dept-${Date.now()}`;
    await db.run(
      `INSERT INTO departments (id, code, name, leader_name, description, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`,
      deptId,
      normCode,
      name.trim(),
      leader_name.trim(),
      description.trim()
    );

    const rawDepartments = await db.all(
      `SELECT * FROM departments WHERE is_active = 1 ORDER BY code ASC`
    );
    const departments = rawDepartments.filter((d) => isDepartmentVisibleInActivePhase(d.code));

    return jsonOk(
      {
        message: `Departemen "${normCode} — ${name.trim()}" berhasil ditambahkan.`,
        departments
      },
      201
    );
  } catch (err) {
    return handleRouteError(err);
  }
}

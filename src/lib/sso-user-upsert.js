import crypto from 'node:crypto';
import { db } from '../db.js';
import { mapCanonicalToRahmaRole, normalizeDivisionCode } from './canonical-rbac.js';

/**
 * Upsert or update a RAHMA user from verified STAFFORD SSO claims
 * (syncing name, nrp, avatar_url, canonical_role, division_code, and department_id).
 */
export async function upsertRahmaUserFromSsoClaims(claims) {
  const email = String(claims.email || '').trim().toLowerCase();
  if (!email) return null;

  const existing = await db.get(
    `SELECT id, department_id, name, email, nrp, avatar_url, role, title, password_hash, is_active, canonical_role, division_code
     FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    email
  );

  if (existing && existing.is_active === false) {
    return { inactive: true, user: null };
  }

  const tokenCanonical = claims.canonical_role || existing?.canonical_role || 'DIV_STAFF';
  const tokenDivision = normalizeDivisionCode(claims.division_code ?? existing?.division_code);
  const mapped = mapCanonicalToRahmaRole(tokenCanonical, tokenDivision);

  let nextDeptId = existing?.department_id ?? null;
  if (mapped.departmentCode) {
    const dept = await db.get(
      'SELECT id FROM departments WHERE UPPER(code) = UPPER(?) LIMIT 1',
      mapped.departmentCode
    );
    if (dept) nextDeptId = dept.id;
  }

  const nextName = String(claims.fullName || claims.full_name || existing?.name || email.split('@')[0]).trim();
  const nextNrp = claims.nrp !== undefined ? (claims.nrp || null) : (existing?.nrp ?? null);
  const nextAvatar = claims.avatarUrl !== undefined
    ? (claims.avatarUrl || null)
    : (claims.avatar_url !== undefined ? (claims.avatar_url || null) : (existing?.avatar_url ?? null));

  if (existing) {
    await db.run(
      `UPDATE users
       SET name = COALESCE(NULLIF(?, ''), name),
           nrp = COALESCE(?, nrp),
           avatar_url = COALESCE(?, avatar_url),
           role = ?,
           canonical_role = ?,
           division_code = ?,
           department_id = COALESCE(?, department_id)
       WHERE id = ?`,
      nextName,
      nextNrp,
      nextAvatar,
      mapped.role,
      tokenCanonical,
      tokenDivision,
      nextDeptId,
      existing.id
    );
    return {
      inactive: false,
      user: {
        ...existing,
        name: nextName,
        nrp: nextNrp,
        avatar_url: nextAvatar,
        role: mapped.role,
        canonical_role: tokenCanonical,
        division_code: tokenDivision,
        department_id: nextDeptId,
      },
    };
  }

  const id = crypto.randomUUID();
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(crypto.randomBytes(24).toString('hex'), salt, 64).toString('hex');
  const passwordHash = `scrypt:${salt}:${derived}`;
  await db.run(
    `INSERT INTO users (
       id, department_id, name, email, nrp, role, title, password_hash,
       canonical_role, division_code, avatar_url, is_active
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, true)`,
    id,
    nextDeptId,
    nextName,
    email,
    nextNrp,
    mapped.role,
    tokenCanonical,
    passwordHash,
    tokenCanonical,
    tokenDivision,
    nextAvatar
  );

  return {
    inactive: false,
    user: {
      id,
      department_id: nextDeptId,
      name: nextName,
      email,
      nrp: nextNrp,
      avatar_url: nextAvatar,
      role: mapped.role,
      title: tokenCanonical,
      password_hash: passwordHash,
      is_active: true,
      canonical_role: tokenCanonical,
      division_code: tokenDivision,
    },
  };
}

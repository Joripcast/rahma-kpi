/**
 * RAHMA Next.js Authentication, Session HMAC-SHA256, OTP & RBAC Helpers
 * Shared across all App Router Route Handlers via globalThis singleton state.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { db, initDatabase } from '../db.js';
import { mapRahmaRoleToCanonical, normalizeDivisionCode } from './canonical-rbac.js';

const SESSION_COOKIE = 'rahma_session';
const DATA_DIR = path.join(process.cwd(), 'data');

function loadOrCreateSessionSecret() {
  if (process.env.RAHMA_SESSION_SECRET && process.env.RAHMA_SESSION_SECRET.length >= 32) {
    return process.env.RAHMA_SESSION_SECRET;
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const secretFile = path.join(DATA_DIR, '.session_secret');
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf8').trim();
      if (existing.length >= 64) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

if (!globalThis.__rahmaSecurityState) {
  globalThis.__rahmaSecurityState = {
    sessionSecret: loadOrCreateSessionSecret(),
    otpStore: new Map(),
    revokedSessionJtis: new Map(),
    rateLimitStore: new Map()
  };
}

const secState = globalThis.__rahmaSecurityState;
const SESSION_SECRET = secState.sessionSecret;
const otpStore = secState.otpStore;
const revokedSessionJtis = secState.revokedSessionJtis;
const rateLimitStore = secState.rateLimitStore;

function getClientIp(req) {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
    };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function resetRateLimit(key) {
  rateLimitStore.delete(key);
}

function verifyOtpTimingSafe(inputOtp, expectedOtp) {
  const a = Buffer.from(String(inputOtp || ''));
  const b = Buffer.from(String(expectedOtp || ''));
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function computePasswordFingerprint(passwordHash) {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(String(passwordHash || ''))
    .digest('hex')
    .slice(0, 16);
}

function createSessionToken(user, passwordHash = '') {
  const payload = Buffer.from(
    JSON.stringify({
      jti: crypto.randomUUID(),
      id: user.id,
      role: user.role,
      department_id: user.department_id,
      iat: Date.now(),
      pwdSig: passwordHash ? computePasswordFingerprint(passwordHash) : undefined,
      exp: Date.now() + 8 * 60 * 60 * 1000
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function extractSessionToken(req) {
  const cookieVal = req.cookies?.get?.(SESSION_COOKIE)?.value;
  if (cookieVal) return cookieVal;

  const header = req.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      if (k === SESSION_COOKIE) {
        const v = part.slice(idx + 1).trim();
        try {
          return decodeURIComponent(v);
        } catch {
          return v;
        }
      }
    }
  }
  return null;
}

function revokeSessionTokenFromRequest(req) {
  const token = extractSessionToken(req);
  if (!token || !token.includes('.')) return;
  try {
    const [payloadB64] = token.split('.');
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (parsed && parsed.jti && parsed.exp) {
      revokedSessionJtis.set(parsed.jti, Number(parsed.exp));
    }
  } catch {
    // Ignore malformed token on logout
  }
}

async function getAuthenticatedUser(req) {
  await initDatabase();
  const token = extractSessionToken(req);
  if (!token || !token.includes('.')) return null;

  const [payloadB64, sig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  if (!sig || sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed.id || Date.now() > Number(parsed.exp)) return null;
    if (parsed.jti && revokedSessionJtis.has(parsed.jti)) return null;

    const dbUser = await db.get(
      `SELECT u.id, u.department_id, u.name, u.email, u.nrp, u.role, u.title, u.password_hash,
              u.canonical_role, u.division_code, u.avatar_url, u.is_active, u.pwd_sig, u.min_token_iat,
              d.code as department_code, d.name as department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = ?`,
      parsed.id
    );
    if (!dbUser || dbUser.is_active === false) return null;

    if (dbUser.min_token_iat && parsed.iat && Number(parsed.iat) < Number(dbUser.min_token_iat)) {
      return null;
    }

    if (parsed.pwdSig && dbUser.password_hash) {
      const currentPwdSig = dbUser.pwd_sig || computePasswordFingerprint(dbUser.password_hash);
      if (parsed.pwdSig !== currentPwdSig) return null;
    }

    const { password_hash: _omitted, ...safeUser } = dbUser;
    if (!safeUser.canonical_role) {
      safeUser.canonical_role = mapRahmaRoleToCanonical(safeUser.role, safeUser.department_code);
    }
    if (!safeUser.division_code && safeUser.department_code) {
      safeUser.division_code = normalizeDivisionCode(safeUser.department_code);
    }
    return safeUser;
  } catch {
    return null;
  }
}

function checkCsrfOrigin(req) {
  const method = req.method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return null;

  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return NextResponse.json(
          { error: 'Akses ditolak (CSRF Guard): Origin permintaan tidak cocok dengan host server.' },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: 'Akses ditolak: Header Origin tidak valid.' },
        { status: 403 }
      );
    }
  }
  return null;
}

function isHttpsRequest(req) {
  if (process.env.RAHMA_COOKIE_SECURE === 'true') return true;
  const proto = String(req?.headers?.get?.('x-forwarded-proto') || '').toLowerCase();
  if (proto === 'https') return true;
  return String(req?.url || '').startsWith('https://');
}

function buildSessionCookieHeader(token, maxAgeSec = 28800, isSecure = false) {
  const secureAttr = isSecure ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeSec}${secureAttr}`;
}

async function requireAuth(req, { cpmdOnly = false, forbidExecutive = false } = {}) {
  const csrfErr = checkCsrfOrigin(req);
  if (csrfErr) return { user: null, errorResponse: csrfErr };

  const user = await getAuthenticatedUser(req);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Akses ditolak: Anda harus login terlebih dahulu.' },
        { status: 401 }
      )
    };
  }

  if (cpmdOnly && user.role !== 'CPMD_ADMIN' && user.role !== 'SUPER_ADMIN') {
    return {
      user: null,
      errorResponse: NextResponse.json(
        {
          error: `Akses ditolak (RBAC 403): Role "${user.role}" tidak memiliki izin melakukan aksi administratif ini.`
        },
        { status: 403 }
      )
    };
  }

  if (
    forbidExecutive &&
    ['EXECUTIVE', 'INTERN_READONLY', 'DIV_STAFF', 'MENTOR'].includes(user.role)
  ) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Akses ditolak (RBAC 403): Role "${user.role}" hanya memiliki akses Read-Only.` },
        { status: 403 }
      )
    };
  }

  return { user, errorResponse: null };
}

const FLEET_TARGET_ENV_MAP = {
  PRESTON: 'PRESTON_BASE_URL',
  DERBY: 'DERBY_BASE_URL'
};

function getSsoSigningSecret() {
  return String(process.env.GSI_BRIDGE_SECRET || '').trim() || SESSION_SECRET;
}

function getFleetBaseUrl(targetApp) {
  const key = String(targetApp || '').trim().toUpperCase();
  const envName = FLEET_TARGET_ENV_MAP[key];
  if (!envName) return '';
  return String(process.env[envName] || '').trim().replace(/\/+$/, '');
}

function createSsoHandoffToken(user, targetApp, ttlMs = 60 * 1000) {
  const secret = getSsoSigningSecret();
  const now = Date.now();
  const jti = crypto.randomUUID();
  const canonicalRole =
    user?.canonical_role ||
    mapRahmaRoleToCanonical(user?.role, user?.department_code);
  const divisionCode =
    normalizeDivisionCode(user?.division_code || user?.department_code) || null;
  const payload = Buffer.from(
    JSON.stringify({
      jti,
      nonce: jti,
      email: String(user?.email || '').trim().toLowerCase(),
      name: String(user?.name || '').trim(),
      role: String(user?.role || '').trim(),
      canonical_role: canonicalRole,
      division_code: divisionCode,
      sourceApp: 'RAHMA',
      targetApp: String(targetApp || '').trim().toUpperCase(),
      iat: now,
      exp: now + ttlMs
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySsoHandoffToken(token, nowMs = Date.now()) {
  const raw = String(token || '').trim();
  if (!raw || !raw.includes('.')) {
    return { ok: false, error: 'Token SSO tidak valid.' };
  }
  const [payloadB64, sig] = raw.split('.');
  if (!payloadB64 || !sig) {
    return { ok: false, error: 'Format token SSO tidak valid.' };
  }
  const secret = getSsoSigningSecret();
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: 'Tanda tangan token SSO tidak valid.' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed || !parsed.email || !parsed.exp) {
      return { ok: false, error: 'Payload token SSO tidak lengkap.' };
    }
    if (nowMs > Number(parsed.exp)) {
      return { ok: false, error: 'Token SSO sudah kedaluwarsa (batas 60 detik).' };
    }
    return { ok: true, payload: parsed };
  } catch {
    return { ok: false, error: 'Token SSO rusak atau tidak dapat dibaca.' };
  }
}

export {
  SESSION_COOKIE,
  otpStore,
  getClientIp,
  checkRateLimit,
  resetRateLimit,
  verifyOtpTimingSafe,
  createSessionToken,
  computePasswordFingerprint,
  revokeSessionTokenFromRequest,
  getAuthenticatedUser,
  checkCsrfOrigin,
  isHttpsRequest,
  buildSessionCookieHeader,
  requireAuth,
  getFleetBaseUrl,
  createSsoHandoffToken,
  verifySsoHandoffToken
};

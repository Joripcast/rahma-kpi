/**
 * GSI Fleet Bridge Security & HMAC-SHA256 Verification Helpers
 * Validates X-GSI-Source, X-GSI-Timestamp (±5 min), X-GSI-Event-Id, and X-GSI-Signature.
 */

import crypto from 'node:crypto';

const ALLOWED_BRIDGE_SOURCES = new Set(['PRESTON', 'DERBY', 'STAFFORD']);
const MAX_BRIDGE_SKEW_MS = 5 * 60 * 1000;

function readHeader(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') {
    return String(headers.get(name) || '').trim();
  }
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (String(k).toLowerCase() === lower) {
      return String(v || '').trim();
    }
  }
  return '';
}

function getBridgeSecret() {
  return String(process.env.GSI_BRIDGE_SECRET || '').trim();
}

function parseBridgeTimestampMs(rawTimestamp) {
  const val = String(rawTimestamp || '').trim();
  if (!val) return NaN;
  if (/^\d+$/.test(val)) {
    const num = Number(val);
    // Support both Unix seconds (10 digits) and Unix milliseconds (13 digits)
    return val.length <= 10 ? num * 1000 : num;
  }
  const parsed = Date.parse(val);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function computeBridgeSignature({ timestamp, eventId, rawBody = '', secret = getBridgeSecret() }) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${eventId}.${rawBody}`)
    .digest('hex');
}

function verifyBridgeRequest({ headers, rawBody = '', maxSkewMs = MAX_BRIDGE_SKEW_MS, nowMs = Date.now() }) {
  const secret = getBridgeSecret();
  if (!secret) {
    return {
      ok: false,
      status: 500,
      error: 'Konfigurasi GSI_BRIDGE_SECRET belum diatur pada server.'
    };
  }

  const sourceRaw = readHeader(headers, 'X-GSI-Source').toUpperCase();
  const timestamp = readHeader(headers, 'X-GSI-Timestamp');
  const eventId = readHeader(headers, 'X-GSI-Event-Id');
  const signatureRaw = readHeader(headers, 'X-GSI-Signature');

  if (!sourceRaw || !timestamp || !eventId || !signatureRaw) {
    return {
      ok: false,
      status: 401,
      error: 'Header keamanan GSI Bridge tidak lengkap (X-GSI-Source, X-GSI-Timestamp, X-GSI-Event-Id, X-GSI-Signature wajib diisi).'
    };
  }

  if (!ALLOWED_BRIDGE_SOURCES.has(sourceRaw)) {
    return {
      ok: false,
      status: 401,
      error: `Sumber aplikasi bridge "${sourceRaw}" tidak diizinkan.`
    };
  }

  const tsMs = parseBridgeTimestampMs(timestamp);
  if (!Number.isFinite(tsMs) || Math.abs(nowMs - tsMs) > maxSkewMs) {
    return {
      ok: false,
      status: 401,
      error: 'Timestamp GSI Bridge kedaluwarsa atau selisih melebihi 5 menit.'
    };
  }

  const normalizedSig = signatureRaw.replace(/^sha256=/i, '').trim().toLowerCase();
  const expectedSig = computeBridgeSignature({ timestamp, eventId, rawBody, secret }).toLowerCase();

  const sigBuf = Buffer.from(normalizedSig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || sigBuf.length === 0 || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return {
      ok: false,
      status: 401,
      error: 'Tanda tangan HMAC-SHA256 GSI Bridge tidak valid.'
    };
  }

  return {
    ok: true,
    source: sourceRaw,
    timestamp,
    eventId
  };
}

async function sendBridgeEvent(targetBaseUrl, path, payloadObj, eventId = crypto.randomUUID()) {
  const baseUrl = String(targetBaseUrl || '').trim().replace(/\/+$/, '');
  const secret = getBridgeSecret();
  if (!baseUrl || !secret) return { ok: false, skipped: true };

  const rawBody = JSON.stringify(payloadObj);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = computeBridgeSignature({ timestamp, eventId, rawBody, secret });

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GSI-Source': 'RAHMA',
        'X-GSI-Timestamp': timestamp,
        'X-GSI-Event-Id': eventId,
        'X-GSI-Signature': signature
      },
      body: rawBody,
      signal: AbortSignal.timeout(4000)
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

async function dispatchIdentitySync(userPayload) {
  const targets = [process.env.PRESTON_BASE_URL, process.env.DERBY_BASE_URL].filter(Boolean);
  const eventId = crypto.randomUUID();
  const payload = { eventType: 'user.identity.synced', user: userPayload };
  return Promise.all(
    targets.map((url) => sendBridgeEvent(url, '/api/v1/bridge/identity-sync', payload, eventId))
  );
}

async function dispatchGlobalLogout(email) {
  const targets = [process.env.PRESTON_BASE_URL, process.env.DERBY_BASE_URL].filter(Boolean);
  const eventId = crypto.randomUUID();
  const payload = {
    eventType: 'user.session.revoked',
    user: { email: String(email || '').trim().toLowerCase(), revokedAt: Date.now() }
  };
  return Promise.all(
    targets.map((url) => sendBridgeEvent(url, '/api/v1/bridge/identity-sync', payload, eventId))
  );
}

export {
  ALLOWED_BRIDGE_SOURCES,
  MAX_BRIDGE_SKEW_MS,
  getBridgeSecret,
  parseBridgeTimestampMs,
  computeBridgeSignature,
  verifyBridgeRequest,
  sendBridgeEvent,
  dispatchIdentitySync,
  dispatchGlobalLogout
};

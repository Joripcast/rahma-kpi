/**
 * GSI Fleet Bridge Security & HMAC-SHA256 Request Verification
 * Validates X-GSI-Source, X-GSI-Timestamp (±5 min), X-GSI-Event-Id, and X-GSI-Signature.
 */

import crypto from 'node:crypto';

const MAX_TIMESTAMP_SKEW_MS = 5 * 60 * 1000;
const ALLOWED_BRIDGE_SOURCES = new Set(['PRESTON', 'DERBY']);

export function getBridgeSecret() {
  const secret = String(process.env.GSI_BRIDGE_SECRET || '').trim();
  return secret.length >= 16 ? secret : null;
}

export function parseBridgeTimestampMs(rawTimestamp) {
  const str = String(rawTimestamp ?? '').trim();
  if (!str) return NaN;
  if (/^\d+$/.test(str)) {
    const num = Number(str);
    // Support both Unix epoch seconds (10 digits) and milliseconds (13 digits)
    return str.length <= 10 ? num * 1000 : num;
  }
  const parsed = Date.parse(str);
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function computeBridgeSignature(secret, timestamp, eventId, rawBody) {
  const canonical = `${timestamp}.${eventId}.${rawBody}`;
  return crypto.createHmac('sha256', secret).update(canonical).digest('hex');
}

export function verifyBridgeSignatureTimingSafe(providedSig, expectedSig) {
  const cleanProvided = String(providedSig || '').trim().toLowerCase().replace(/^sha256=/, '');
  const cleanExpected = String(expectedSig || '').trim().toLowerCase();
  const a = Buffer.from(cleanProvided, 'utf8');
  const b = Buffer.from(cleanExpected, 'utf8');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyBridgeRequest(headers, rawBody) {
  const secret = getBridgeSecret();
  if (!secret) {
    return { ok: false, status: 500, error: 'GSI_BRIDGE_SECRET belum dikonfigurasi pada server.' };
  }

  const getHeader = (name) =>
    typeof headers?.get === 'function' ? headers.get(name) : headers?.[name.toLowerCase()] || headers?.[name];

  const source = String(getHeader('x-gsi-source') || '').trim().toUpperCase();
  const timestamp = String(getHeader('x-gsi-timestamp') || '').trim();
  const eventId = String(getHeader('x-gsi-event-id') || '').trim();
  const signature = String(getHeader('x-gsi-signature') || '').trim();

  if (!source || !ALLOWED_BRIDGE_SOURCES.has(source)) {
    return { ok: false, status: 401, error: 'Header X-GSI-Source tidak valid atau tidak dikenal.' };
  }
  if (!timestamp || !eventId || !signature) {
    return { ok: false, status: 401, error: 'Header autentikasi GSI Bridge tidak lengkap.' };
  }

  const tsMs = parseBridgeTimestampMs(timestamp);
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > MAX_TIMESTAMP_SKEW_MS) {
    return { ok: false, status: 401, error: 'X-GSI-Timestamp kedaluwarsa (melebihi batas 5 menit).' };
  }

  const expectedSig = computeBridgeSignature(secret, timestamp, eventId, rawBody);
  if (!verifyBridgeSignatureTimingSafe(signature, expectedSig)) {
    return { ok: false, status: 401, error: 'X-GSI-Signature tidak valid.' };
  }

  return { ok: true, source, timestamp, eventId };
}

/**
 * RAHMA Next.js Route Handler Response & Payload Utilities
 */

import { NextResponse } from 'next/server.js';

export const ALLOWED_POLARITIES = new Set(['MAXIMIZE', 'MINIMIZE']);
export const ALLOWED_YTD_METHODS = new Set(['SUM', 'AVG', 'LAST_VALUE']);
export const ALLOWED_ATTR_GROUPS = new Set(['PERSPECTIVE', 'CATEGORY', 'PRIORITY', 'MITIGATION_TAG']);
export const ALLOWED_ACTION_STATUSES = new Set(['OPEN', 'IN_PROGRESS', 'CLOSED']);

export function jsonOk(payload, status = 200, extraHeaders = {}) {
  return NextResponse.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

export function jsonError(error, status = 400, extra = {}, extraHeaders = {}) {
  return NextResponse.json(
    { error, ...extra },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...extraHeaders
      }
    }
  );
}

export async function parseJsonBody(req) {
  const contentType = String(req.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    const err = new Error('Content-Type wajib menggunakan application/json.');
    err.statusCode = 415;
    throw err;
  }
  const raw = await req.text();
  if (raw.length > 2 * 1024 * 1024) {
    const err = new Error('Ukuran payload melebihi batas maksimum (2 MB).');
    err.statusCode = 413;
    throw err;
  }
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Format payload JSON tidak valid.');
    err.statusCode = 400;
    throw err;
  }
}

export function handleRouteError(err) {
  if (err?.statusCode) {
    return jsonError(err.message, err.statusCode);
  }
  console.error('[RAHMA Next.js API Error]', err);
  return jsonError(
    'Terjadi kesalahan internal pada server. Silakan coba beberapa saat lagi.',
    500
  );
}

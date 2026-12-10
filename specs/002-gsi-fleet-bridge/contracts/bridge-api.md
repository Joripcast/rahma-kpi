# API Contracts: GSI Fleet Bridge

## 1. `POST /api/v1/bridge/kpi-sync`

**Auth Headers**:
- `X-GSI-Source`: `PRESTON` | `DERBY`
- `X-GSI-Timestamp`: Unix epoch (seconds or ms) or ISO-8601 string (max skew: `±300s`)
- `X-GSI-Event-Id`: Unique event ID string
- `X-GSI-Signature`: Hex `HMAC-SHA256` digest of `${X-GSI-Timestamp}.${X-GSI-Event-Id}.${rawBody}` using `GSI_BRIDGE_SECRET`

**Request Body (`application/json`)**:
```json
{
  "eventType": "preston.kpi.monthly_snapshot",
  "departmentCode": "HCGA",
  "kpiCode": "KPI-HCGA-01",
  "year": 2026,
  "month": 11,
  "actual": 78.5
}
```

**Responses**:
- `200 OK` (synced): `{ "ok": true, "duplicate": false, "eventId": "...", "kpiCode": "...", "achievementPct": 78.5, "statusColor": "RED", "mitigationRequired": true }`
- `200 OK` (idempotent duplicate): `{ "ok": true, "duplicate": true, "eventId": "..." }`
- `401 Unauthorized`: Invalid/missing signature or expired timestamp (`> 5 min`)
- `400 Bad Request` / `404 Not Found` / `423 Locked`: Invalid payload, unknown dept/KPI, or locked period (transaction rolled back)

---

## 2. `POST /api/auth/sso-handoff`

**Auth**: Authenticated `rahma_session` cookie (`requireAuth(req)`).  
**Request Body**: `{ "targetApp": "PRESTON" | "DERBY" }`  
**Responses**:
- `200 OK`: `{ "ok": true, "targetApp": "PRESTON", "token": "<signed-60s-token>", "redirectUrl": "<PRESTON_BASE_URL>/api/auth/sso-consume?token=...", "expiresInSec": 60 }`
- `400 Bad Request`: Unsupported `targetApp` or missing `PRESTON_BASE_URL` / `DERBY_BASE_URL`
- `401 Unauthorized`: Not logged in

---

## 3. `GET /api/auth/sso-consume?token=...`

**Query Params**: `token` (signed 60-second handoff token).  
**Responses**:
- `302 Found` (redirect to `/app`) with `Set-Cookie: rahma_session=<HMAC-SHA256 token with jti & pwdSig>; HttpOnly; Path=/; SameSite=Lax; Max-Age=28800`
- `401 Unauthorized`: Invalid signature, expired token (`> 60s`), or user email not found in `users`

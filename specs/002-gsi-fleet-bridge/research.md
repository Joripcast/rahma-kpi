# Technical Research: GSI Fleet Bridge Integration

**Feature**: `002-gsi-fleet-bridge`  
**Date**: 2026-12-10

## 1. Bridge HMAC-SHA256 Signature & Replay Protection

- **Decision**: Compute `HMAC-SHA256` over the canonical string `${timestamp}.${eventId}.${rawBody}` (or `${source}.${timestamp}.${eventId}.${rawBody}`) using `GSI_BRIDGE_SECRET`, and verify with `crypto.timingSafeEqual` on equal-length Buffers. Enforce `Math.abs(Date.now() - parsedTimestampMs) <= 5 * 60 * 1000` (accepting both Unix epoch seconds/ms and ISO-8601 timestamps).
- **Rationale**: Using Node.js built-in `node:crypto` avoids external dependencies, prevents timing side-channel leaks via `timingSafeEqual`, and bounds replay exposure to 5 minutes alongside `processed_bridge_events` idempotency.
- **Alternatives Considered**: Plain bearer token (rejected: no per-request integrity or replay protection); JWT with asymmetric keys (rejected: unnecessary key rotation overhead for internal Fleet apps sharing `GSI_BRIDGE_SECRET`).

## 2. Atomic KPI Sync & `< 85%` PICA Mitigation Surfacing

- **Decision**: Execute `POST /api/v1/bridge/kpi-sync` inside a dedicated `pg.Pool` client transaction (`const client = await db.pool.connect(); await client.query('BEGIN') ... COMMIT / ROLLBACK`) using parameterized queries (`$1`, `$2`, ...). Check `processed_bridge_events` first (or insert with `ON CONFLICT (event_id) DO NOTHING RETURNING event_id`). Look up `kpi_dictionary` joined with `departments` by `(kpi_code, dept_code)`. Recalculate `achievement_pct`, `weighted_score`, and `status_color` via `src/engine.js` (`calculateAchievementPct`, `calculateWeightedScore`, `classifyStatusColor`). When `status_color === 'RED'` (`< 85%`), ensure `action_status` is `'OPEN'` (unless already `'IN_PROGRESS'`/`'CLOSED'`) and `pica_code` is generated if empty so the department dashboard and PICA monitoring immediately surface the mitigation alert.
- **Rationale**: Matches RAHMA's existing `kpi_monthly_records` schema and `src/engine.js` logic without duplicating scoring rules. Atomic transactions guarantee that a failed lookup or locked period never marks `event_id` as processed.
- **Alternatives Considered**: Non-transactional `db.run` calls (rejected: partial writes could leave `processed_bridge_events` out of sync with `kpi_monthly_records`).

## 3. Cross-App SSO Handoff (`60s` Token + RAHMA Session Cookie)

- **Decision**: Reuse `GSI_BRIDGE_SECRET` (or `RAHMA_SESSION_SECRET` fallback only in dev if configured, preferring `GSI_BRIDGE_SECRET` for cross-app trust) to sign a compact `base64url` JSON payload `{ email, targetApp, sourceApp, iat, exp, nonce }` with `HMAC-SHA256` and `60 * 1000` ms TTL.
  - `POST /api/auth/sso-handoff`: Requires authenticated session via `requireAuth(req)`, issues `{ token, redirectUrl, expiresInSec: 60 }` targeting `PRESTON_BASE_URL` or `DERBY_BASE_URL` (`/api/auth/sso-consume?token=...`).
  - `GET /api/auth/sso-consume`: Verifies token signature (`crypto.timingSafeEqual`) and 60s expiry, queries `users` by `LOWER(email) = LOWER($1)`, calls `createSessionToken(dbUser, dbUser.password_hash)` (which embeds `jti`, `id`, `role`, `department_id`, `pwdSig`, `exp`), sets `rahma_session` via `buildSessionCookieHeader`, and redirects (`302`) to `/app`.
- **Rationale**: Reusing `createSessionToken` and `buildSessionCookieHeader` from `src/lib/auth.js` guarantees 100% compatibility with RAHMA's existing session revocation (`jti`) and password-change invalidation (`pwdSig`).
- **Alternatives Considered**: Separate SSO session cookie (rejected: fragments session revocation and RBAC checks).

## 4. GSI Fleet App Switcher UI (Topbar `/app`)

- **Decision**: Add a compact `.fleet-switcher` dropdown button in `.topbar-controls` (or `.topbar-left` beside the page heading) in `public/index.html`, styled in `public/styles.css` with RAHMA's frosted-glass tokens for both Light Mode and `html[data-theme="dark"]` Night-Comfort Dark Mode, and wired in `public/app.js` to call `POST /api/auth/sso-handoff` when switching to **PRESTON** (`#0A7B83`) or **DERBY** (`#D97706`), while marking **RAHMA** (`#0084D1`) as active.
- **Rationale**: Keeps the topbar uncluttered, matches existing `.select-compact` / `.btn-secondary` height and roundedness, and provides instant feedback if a partner app URL is not yet configured.
- **Alternatives Considered**: Sidebar footer links (rejected: user requested topbar placement).

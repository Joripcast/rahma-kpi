---

description: "Actionable, dependency-ordered tasks for GSI Fleet Bridge Integration"
---

# Tasks: GSI Fleet Bridge Integration

**Input**: Design documents from `/specs/002-gsi-fleet-bridge/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/bridge-api.md`, `quickstart.md`

**Tests**: Integration tests in `tests/engine.test.js` are explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Ensure environment variables and bridge configuration placeholders are ready for local and production runs.

- [ ] T001 Verify and document `GSI_BRIDGE_SECRET`, `PRESTON_BASE_URL`, and `DERBY_BASE_URL` environment configuration in `.env` and `.env.example` (if present) without committing live secrets

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core database migration and cryptographic helpers required before implementing any user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T002 Add `CREATE TABLE IF NOT EXISTS processed_bridge_events` migration in `src/db.js` (`initSchema`) defining `ProcessedBridgeEvent.event_id`, `ProcessedBridgeEvent.source_app`, `ProcessedBridgeEvent.event_type`, and `ProcessedBridgeEvent.processed_at` per `data-model.md`
- [ ] T003 [P] Create `HMAC-SHA256` bridge header validation and `crypto.timingSafeEqual` signature verification helper (`X-GSI-Source`, `X-GSI-Timestamp` within ±5 minutes, `X-GSI-Event-Id`, `X-GSI-Signature`) in `src/lib/bridge.js`
- [ ] T004 [P] Add 60-second signed SSO handoff token creation and verification helpers (`createSsoHandoffToken`, `verifySsoHandoffToken`, `resolveFleetAppUrl`) using `GSI_BRIDGE_SECRET` and `crypto.timingSafeEqual` in `src/lib/auth.js`

**Checkpoint**: Foundation ready — user story implementation can now begin in parallel.

---

## Phase 3: User Story 1 - Automatic Monthly KPI Snapshot Synchronization (Priority: P1) 🎯 MVP

**Goal**: Ingest signed monthly KPI snapshots from PRESTON and DERBY (`HCGA` / `ITDT`) inside an atomic PostgreSQL transaction with idempotency and automatic `< 85%` PICA mitigation alerting.

**Independent Test**: Send signed `POST /api/v1/bridge/kpi-sync` requests in `tests/engine.test.js`, verify atomic update & `src/engine.js` achievement recalculation, verify duplicate `event_id` idempotency, verify stale/invalid signature rejection (`401`), and verify `< 85%` triggers `OPEN` PICA mitigation.

### Implementation & Tests for User Story 1

- [ ] T005 [US1] Implement `POST /api/v1/bridge/kpi-sync` in `app/api/v1/bridge/kpi-sync/route.js` to verify headers via `src/lib/bridge.js`, accept `preston.kpi.monthly_snapshot` and `derby.kpi.monthly_snapshot` (`HCGA` / `ITDT`), enforce `processed_bridge_events` idempotency (`data-model.md`: `ProcessedBridgeEvent.event_id`, `ProcessedBridgeEvent.source_app`, `ProcessedBridgeEvent.event_type`), execute `kpi_monthly_records` upsert inside a `pg.Pool` `BEGIN` -> `COMMIT` -> `ROLLBACK` transaction using `$1`/`$2` parameterized queries, recalculate scores via `src/engine.js`, and set `action_status = 'OPEN'` when achievement `< 85%`
- [ ] T006 [US1] Add integration tests for `/api/v1/bridge/kpi-sync` (valid `HCGA`/`ITDT` sync, `< 85%` PICA alert trigger, duplicate `event_id` idempotency, and expired/invalid HMAC rejection) in `tests/engine.test.js`

**Checkpoint**: User Story 1 (MVP) is fully functional and independently testable.

---

## Phase 4: User Story 2 - Seamless Cross-Application SSO Handoff (Priority: P2)

**Goal**: Enable authenticated users to jump between RAHMA, PRESTON, and DERBY using a 60-second signed SSO handoff token that issues a standard RAHMA `HMAC-SHA256` `rahma_session` cookie with `jti` and `pwdSig`.

**Independent Test**: Call `POST /api/auth/sso-handoff` as an authenticated user and `GET /api/auth/sso-consume?token=...` in `tests/engine.test.js`, verifying `rahma_session` cookie issuance with `jti` and `pwdSig` for active `users.email` and rejection (`401`) for expired/unknown-user tokens.

### Implementation & Tests for User Story 2

- [ ] T007 [P] [US2] Implement `POST /api/auth/sso-handoff` in `app/api/auth/sso-handoff/route.js` using `requireAuth(req)` and `createSsoHandoffToken` to return `{ ok, targetApp, token, redirectUrl, expiresInSec: 60 }` for `PRESTON` or `DERBY`
- [ ] T008 [P] [US2] Implement `GET /api/auth/sso-consume` in `app/api/auth/sso-consume/route.js` to validate the 60-second token via `verifySsoHandoffToken`, look up the active user in `users` by email, issue `rahma_session` via `createSessionToken(dbUser, dbUser.password_hash)` (with `jti` and `pwdSig`) and `buildSessionCookieHeader`, and redirect (`302`) to `/app`
- [ ] T009 [US2] Add integration tests for `POST /api/auth/sso-handoff` and `GET /api/auth/sso-consume` (valid 60s handoff, `rahma_session` cookie claims, expired token rejection, and unknown email rejection) in `tests/engine.test.js`

**Checkpoint**: User Stories 1 and 2 both work and pass integration tests independently.

---

## Phase 5: User Story 3 - GSI Fleet App Switcher in Workspace Topbar (Priority: P3)

**Goal**: Provide a compact, accessible **GSI Fleet App Switcher** menu in the `/app` topbar supporting Light Mode and Night-Comfort Dark Mode with **RAHMA** (`#0084D1`, active), **PRESTON** (`#0A7B83`), and **DERBY** (`#D97706`).

**Independent Test**: Open `/app` in Light Mode and Night-Comfort Dark Mode, toggle the GSI Fleet App Switcher in the topbar, verify all three Fleet apps and brand colors render legibly, and verify clicking PRESTON/DERBY invokes `POST /api/auth/sso-handoff`.

### Implementation for User Story 3

- [ ] T010 [P] [US3] Add compact **GSI Fleet App Switcher** trigger button and dropdown menu markup (`RAHMA` `#0084D1` active, `PRESTON` `#0A7B83`, `DERBY` `#D97706`) to the `.topbar-controls` / `.topbar` area in `public/index.html`
- [ ] T011 [P] [US3] Style `.fleet-switcher` and its frosted-glass dropdown menu for both Light Mode and Night-Comfort Dark Mode (`html[data-theme="dark"]`) in `public/styles.css`
- [ ] T012 [US3] Wire switcher toggle, outside-click/Escape close, and `POST /api/auth/sso-handoff` navigation for `PRESTON` and `DERBY` in `public/app.js`

**Checkpoint**: All three user stories are complete and independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: End-to-end validation across tests, production build, and visual inspection.

- [ ] T013 Run full test suite (`npm test`) and production build (`npm run build`) to confirm 100% pass rate with zero regressions
- [ ] T014 Run `quickstart.md` visual verification of `/app` topbar **GSI Fleet App Switcher** in both Light Mode and Night-Comfort Dark Mode via Playwright

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — starts immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories (`T002`, `T003`, `T004`).
- **User Stories (Phases 3–5)**: All depend on Foundational completion and can then proceed in parallel or priority order (`P1` → `P2` → `P3`).
- **Polish (Phase 6)**: Depends on Phases 3–5 completion.

### Parallel Opportunities

- Within Phase 2: `T003` (`src/lib/bridge.js`) and `T004` (`src/lib/auth.js`) can run in parallel after/alongside `T002` (`src/db.js`).
- Within Phase 4: `T007` (`app/api/auth/sso-handoff/route.js`) and `T008` (`app/api/auth/sso-consume/route.js`) can run in parallel.
- Within Phase 5: `T010` (`public/index.html`) and `T011` (`public/styles.css`) can run in parallel before `T012` (`public/app.js`).

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 (`T001`) + Phase 2 (`T002`–`T004`).
2. Complete Phase 3 (`T005`–`T006`) for atomic KPI snapshot ingest and `< 85%` PICA mitigation trigger.
3. Run `npm test` to validate MVP independently.

### Incremental Delivery

1. Foundation (`T001`–`T004`) → Ready.
2. Add US1 (`T005`–`T006`) → Test `kpi-sync` & idempotency.
3. Add US2 (`T007`–`T009`) → Test 60s SSO handoff & session issuance.
4. Add US3 (`T010`–`T012`) → Test topbar App Switcher in Light & Dark Mode.
5. Polish (`T013`–`T014`) → Full `npm test`, `npm run build`, and Playwright check.

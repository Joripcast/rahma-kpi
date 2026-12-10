# Feature Specification: GSI Fleet Bridge Integration

**Feature Branch**: `002-gsi-fleet-bridge`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Tambahkan fitur integrasi GSI Fleet Bridge (`specs/002-gsi-fleet-bridge/spec.md`) pada repositori RAHMA: Keamanan Bridge & idempotensi event, Ingest Realisasi KPI Otomatis untuk PRESTON dan DERBY (HCGA/ITDT) dengan pemicu mitigasi < 85%, SSO Handoff lintas aplikasi (token 60 detik), dan GSI Fleet App Switcher pada topbar (RAHMA #0084D1, PRESTON #0A7B83, DERBY #D97706) mendukung Light Mode & Night-Comfort Dark Mode."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Automatic Monthly KPI Snapshot Synchronization (Priority: P1)

As a corporate performance administrator (CPMD Admin) or Division Leader (`HCGA` / `ITDT`), I want monthly actual KPI values from connected GSI Fleet applications (PRESTON and DERBY) to flow automatically into RAHMA without manual re-entry, so that department dashboards stay accurate and any indicator dropping below the 85% threshold immediately triggers a mandatory PICA mitigation alert.

**Why this priority**: Eliminating manual data re-entry between PRESTON, DERBY, and RAHMA removes reporting delays and transcription errors while ensuring underperforming KPIs (`< 85%`) are flagged for corrective action immediately.

**Independent Test**: Can be tested independently by sending a signed monthly snapshot event for an `HCGA` or `ITDT` indicator, verifying that the target period's actual value and recalculated achievement appear on the department dashboard, confirming that duplicate deliveries of the same event do not alter metrics, and verifying that a synced value below 85% raises the PICA mitigation alert.

**Acceptance Scenarios**:

1. **Given** a valid, signed monthly snapshot from PRESTON or DERBY targeting an existing `HCGA` or `ITDT` KPI indicator for a specific year and month, **When** RAHMA receives the snapshot within the allowed 5-minute freshness window, **Then** the indicator's actual value is recorded atomically, its achievement score is recalculated, and the delivery is recorded so it cannot be applied twice.
2. **Given** an event identifier that has already been processed by RAHMA, **When** the exact same snapshot event is delivered again, **Then** RAHMA recognizes it as a duplicate and ignores the update without altering existing KPI values or creating duplicate records.
3. **Given** a synchronized actual value that causes the indicator's achievement to fall below 85%, **When** the department dashboard or input view is opened for that period, **Then** the mandatory PICA mitigation warning is automatically active for that indicator.
4. **Given** an incoming snapshot with an invalid signature, missing origin metadata, or a timestamp older than 5 minutes, **When** RAHMA validates the request, **Then** RAHMA rejects the delivery and leaves all KPI records unchanged.

---

### User Story 2 - Seamless Cross-Application SSO Handoff (Priority: P2)

As an authenticated RAHMA, PRESTON, or DERBY user, I want to jump directly between applications without typing my email and password again, so that moving between operational tools and KPI governance feels like one unified workspace.

**Why this priority**: Re-authenticating across internal tools slows down daily workflows for division leaders and executives; a short-lived, signed handoff keeps access frictionless while preserving strict user identity verification.

**Independent Test**: Can be tested independently by requesting a handoff token while logged in to RAHMA, and by consuming a valid incoming 60-second handoff token for an active RAHMA user email to confirm a valid session is established and redirects to the workspace.

**Acceptance Scenarios**:

1. **Given** an active authenticated user in RAHMA, **When** the user initiates a switch to PRESTON or DERBY, **Then** RAHMA issues a single-use, short-lived (60-second) signed handoff token bound to the user's identity.
2. **Given** a valid incoming handoff token whose age is within 60 seconds and whose email matches an active account in RAHMA, **When** the user arrives at RAHMA's handoff consumer, **Then** RAHMA establishes an authenticated session for that user (bound to their current session and credential state) and opens the workspace without a login prompt.
3. **Given** an expired handoff token (older than 60 seconds), a tampered token, or an email belonging to an inactive or unknown account, **When** the user attempts to consume the token, **Then** RAHMA denies entry and does not create an authenticated session.

---

### User Story 3 - GSI Fleet App Switcher in Workspace Topbar (Priority: P3)

As a RAHMA workspace user, I want a compact application switcher in the topbar showing RAHMA (active), PRESTON, and DERBY in both Light Mode and Night-Comfort Dark Mode, so that I always know which Fleet application I am in and can jump to partner apps in one click.

**Why this priority**: A visible, accessible switcher completes the cross-app experience by giving users an intuitive entry point to launch the SSO handoff flow without cluttering the existing KPI workspace.

**Independent Test**: Can be tested independently by opening `/app` in both Light Mode and Night-Comfort Dark Mode, opening the GSI Fleet App Switcher in the topbar, and verifying that RAHMA (`#0084D1`, active), PRESTON (`#0A7B83`), and DERBY (`#D97706`) are clearly displayed, legible, and trigger the handoff navigation when selected.

**Acceptance Scenarios**:

1. **Given** a user viewing the RAHMA workspace topbar in either Light Mode or Night-Comfort Dark Mode, **When** the user opens the GSI Fleet App Switcher menu, **Then** the switcher displays **RAHMA** (`#0084D1`, marked active), **PRESTON** (`#0A7B83`), and **DERBY** (`#D97706`) with crisp contrast matching the RAHMA design system.
2. **Given** the switcher menu is open, **When** the user selects PRESTON or DERBY, **Then** RAHMA initiates the authenticated handoff flow and navigates the user to the selected target application.

---

### Edge Cases

- What happens when a snapshot arrives with a timestamp more than 5 minutes in the past or future? It is rejected as stale/invalid to prevent replay attacks.
- What happens when a snapshot targets an unknown department or unknown KPI indicator code? The entire update is rolled back atomically without recording the event as processed.
- What happens when a snapshot targets a locked reporting period or when an update fails mid-way? All changes within that sync are rolled back atomically so partial data is never persisted.
- What happens when the shared bridge secret or target application base URLs are not configured? Bridge verification and cross-app navigation fail safely with clear diagnostic status rather than accepting unverified requests or navigating to broken URLs.
- What happens if a user clicks an already-active application (`RAHMA`) in the App Switcher? The menu closes cleanly without unnecessary page reloads or handoff requests.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST authenticate all incoming bridge snapshot requests using a shared secret signature (`X-GSI-Signature`) verified with constant-time comparison against the source (`X-GSI-Source`), timestamp (`X-GSI-Timestamp`), and unique event identifier (`X-GSI-Event-Id`).
- **FR-002**: System MUST reject any incoming bridge request whose timestamp differs from current server time by more than 5 minutes (300 seconds).
- **FR-003**: System MUST maintain a persistent log of processed bridge events (`event_id`, `source_app`, `event_type`, `processed_at`) and enforce idempotency so duplicate `event_id` deliveries are never applied more than once.
- **FR-004**: System MUST accept monthly KPI snapshot payloads (`preston.kpi.monthly_snapshot` and `derby.kpi.monthly_snapshot`) containing indicator code, department code (`HCGA` or `ITDT`), year, month, and actual value.
- **FR-005**: System MUST process each KPI snapshot inside an atomic transaction (all-or-nothing) and recalculate the indicator's achievement using RAHMA's existing scoring engine.
- **FR-006**: System MUST automatically activate the mandatory PICA mitigation alert on the affected department's dashboard whenever a synchronized KPI's recalculated achievement is below 85%.
- **FR-007**: System MUST allow an authenticated user to request a short-lived (60-second) signed SSO handoff token bound to their identity for switching to PRESTON or DERBY.
- **FR-008**: System MUST validate incoming SSO handoff tokens (signature and 60-second expiry), match the token's email against an active user account, and issue a full authenticated RAHMA session bound to the user's current session identifier and credential state.
- **FR-009**: System MUST display a compact **GSI Fleet App Switcher** menu in the workspace topbar that supports both Light Mode and Night-Comfort Dark Mode and lists **RAHMA** (`#0084D1`, active), **PRESTON** (`#0A7B83`), and **DERBY** (`#D97706`).
- **FR-010**: System MUST verify bridge KPI synchronization, event idempotency, and SSO handoff flows through automated integration tests without regressing any existing test cases.

### Key Entities

- **Processed Bridge Event**: Represents a unique cross-application synchronization delivery (`event_id` primary key, `source_app`, `event_type`, `processed_at`) used to guarantee exactly-once processing.
- **Monthly KPI Snapshot**: Inbound metric update from PRESTON or DERBY containing target department (`HCGA` or `ITDT`), indicator code, reporting year and month, and actual numeric value.
- **SSO Handoff Token**: Short-lived (60-second) signed identity assertion enabling seamless, passwordless navigation between RAHMA, PRESTON, and DERBY for active users.
- **Fleet Application Entry**: Navigation metadata for each application in the GSI Fleet App Switcher (name, brand accent color, configured base URL, and active indicator).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of valid monthly KPI snapshots from PRESTON and DERBY update the corresponding `HCGA` or `ITDT` indicator and recalculate achievement in a single atomic operation, with any value below 85% immediately triggering the PICA mitigation alert.
- **SC-002**: 100% of duplicate event deliveries (matching `event_id`) and invalid/expired (`> 5 minutes`) bridge requests are rejected or ignored without modifying KPI records.
- **SC-003**: Authenticated users can transition between RAHMA, PRESTON, and DERBY via SSO handoff within the 60-second token window without re-entering credentials, while 100% of expired or unknown-user tokens are denied.
- **SC-004**: The GSI Fleet App Switcher renders cleanly in the topbar across both Light Mode and Night-Comfort Dark Mode with all three fleet apps (`RAHMA #0084D1`, `PRESTON #0A7B83`, `DERBY #D97706`) clearly distinguishable and accessible.
- **SC-005**: 100% of existing and newly added integration tests pass after implementation with zero regressions.

## Assumptions

- `GSI_BRIDGE_SECRET`, `PRESTON_BASE_URL`, and `DERBY_BASE_URL` are provided via environment configuration in each deployment environment.
- Active users switching into RAHMA via SSO already have a matching active account (by email) in RAHMA's user directory.
- Target KPI indicators for `HCGA` and `ITDT` synced from PRESTON and DERBY already exist in RAHMA's KPI dictionary under matching indicator and department codes.

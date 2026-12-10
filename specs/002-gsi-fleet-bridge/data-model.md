# Data Model: GSI Fleet Bridge Integration

**Feature**: `002-gsi-fleet-bridge`  
**Date**: 2026-12-10

## New Table: `processed_bridge_events`

Added to `initSchema()` in `src/db.js`:

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `event_id` | `TEXT` | `PRIMARY KEY` | Unique `X-GSI-Event-Id` from source app |
| `source_app` | `TEXT` | `NOT NULL` | Originating app (`PRESTON` or `DERBY`) |
| `event_type` | `TEXT` | `NOT NULL` | Event name (`preston.kpi.monthly_snapshot` / `derby.kpi.monthly_snapshot`) |
| `processed_at` | `TEXT` | `DEFAULT CURRENT_TIMESTAMP::TEXT` | UTC timestamp when event was committed |

## Existing Tables Interacted With

- **`departments`**: Matched by `UPPER(code) = UPPER($1)` (`HCGA`, `ITDT`).
- **`kpi_dictionary`**: Matched by `UPPER(code) = UPPER($1)` and `department_id = $2`. Provides `polarity`, `weight`, `cap_score`, `baseline_target`, `target_locked`.
- **`kpi_monthly_records`**: Upserted (`ON CONFLICT (kpi_id, period_year, period_month) DO UPDATE`) inside the transaction with recalculated `actual_value`, `achievement_pct`, `weighted_score`, `status_color`, and `action_status` (`'OPEN'` when `achievement_pct < 85` and not already `'IN_PROGRESS'`/`'CLOSED'`).
- **`users`**: Queried by `LOWER(email) = LOWER($1)` during `GET /api/auth/sso-consume` to verify active user identity before issuing `rahma_session`.

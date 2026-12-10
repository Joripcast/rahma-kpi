# Implementation Plan: GSI Fleet Bridge Integration

**Branch**: `002-gsi-fleet-bridge` | **Date**: 2026-12-10 | **Spec**: [spec.md](file:///e:/Kodingan/rahma-kpi/specs/002-gsi-fleet-bridge/spec.md)  
**Input**: Feature specification from `/specs/002-gsi-fleet-bridge/spec.md`

## Summary

Implement the **GSI Fleet Bridge** integration for RAHMA to enable:
1. Authenticated, idempotent machine-to-machine KPI synchronization from **PRESTON** and **DERBY** (`POST /api/v1/bridge/kpi-sync`) using `HMAC-SHA256` verification (`crypto.timingSafeEqual`), a 5-minute timestamp window, and atomic `pg.Pool` transactions backed by `processed_bridge_events`.
2. Seamless 60-second **SSO Handoff** across RAHMA, PRESTON, and DERBY (`POST /api/auth/sso-handoff` and `GET /api/auth/sso-consume`) issuing standard RAHMA `HMAC-SHA256` `rahma_session` cookies with `jti` and `pwdSig` claims.
3. A compact **GSI Fleet App Switcher** in the `/app` topbar (`public/index.html`, `public/app.js`, `public/styles.css`) supporting Light Mode and Night-Comfort Dark Mode (**RAHMA** `#0084D1`, **PRESTON** `#0A7B83`, **DERBY** `#D97706`), plus integration tests in `tests/engine.test.js`.

## Technical Context

**Language/Version**: Node.js 22+ (ESM App Router + CommonJS `src/db.js` & `src/engine.js`)  
**Primary Dependencies**: Next.js 16 (`App Router`), `pg` (`pg.Pool` PostgreSQL 18, no Prisma), Node.js built-in `node:crypto`  
**Storage**: PostgreSQL 18 (`rahma_kpi`) with auto-migration in `src/db.js` (`initSchema`)  
**Testing**: `node tests/engine.test.js` (`npm test`) + `npm run build` + Playwright visual check  
**Target Platform**: Linux / Windows Server (On-Premise Node.js + PostgreSQL 18)  
**Project Type**: Full-stack Next.js 16 web application (`app/api/*` + `public/*`)  
**Performance Goals**: Atomic KPI sync & achievement recalculation `< 50ms` per snapshot; zero regression on 10,000 YTD aggregation stress test  
**Constraints**: Parameterized SQL (`$1`, `$2`), `crypto.timingSafeEqual` for all signature checks, max 5-minute bridge timestamp skew, 60-second SSO handoff TTL, Light & Dark Mode parity  
**Scale/Scope**: 3 Fleet apps (RAHMA, PRESTON, DERBY), `HCGA` and `ITDT` synced departments, 3 new API routes, 1 new library module (`src/lib/bridge.js`), 1 new DB table (`processed_bridge_events`)

## Constitution Check

*No custom project constitution rules conflict with this design (`.specify/memory/constitution.md` is template default).* Standard RAHMA engineering gates apply:
- Parameterized `pg.Pool` queries only (`$1`, `$2`).
- `crypto.timingSafeEqual` for HMAC verification.
- `npm test` (including new integration tests) and `npm run build` must pass 100%.

## Project Structure

### Documentation (this feature)

```text
specs/002-gsi-fleet-bridge/
├── plan.md              # This file
├── research.md          # Phase 0 technical decisions
├── data-model.md        # Phase 1 schema & entity definitions
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── bridge-api.md    # REST & SSO endpoint contracts
└── checklists/
    └── requirements.md  # Spec quality checklist
```

### Source Code (repository root)

```text
src/
├── db.js                                    # Add processed_bridge_events table in initSchema()
├── engine.js                                # Reused for achievement/score/status calculation
└── lib/
    ├── auth.js                              # Add 60s SSO handoff token create/verify helpers
    └── bridge.js                            # NEW: HMAC-SHA256 bridge header & signature verification

app/api/
├── v1/
│   └── bridge/
│       └── kpi-sync/
│           └── route.js                     # NEW: POST atomic KPI ingest + idempotency
└── auth/
    ├── sso-handoff/
    │   └── route.js                         # NEW: POST issue 60s handoff token + target URL
    └── sso-consume/
        └── route.js                         # NEW: GET validate 60s token & set rahma_session

public/
├── index.html                               # Topbar GSI Fleet App Switcher markup
├── styles.css                               # Switcher Light & Dark Mode frosted-glass styles
└── app.js                                   # Switcher toggle & SSO handoff navigation

tests/
└── engine.test.js                           # Integration tests for kpi-sync, idempotency & SSO
```

# Quickstart Validation: GSI Fleet Bridge

## Prerequisites

Configure environment variables in `.env`:
- `GSI_BRIDGE_SECRET` (shared HMAC-SHA256 secret, minimum 32 characters)
- `PRESTON_BASE_URL` (e.g., `http://localhost:3460`)
- `DERBY_BASE_URL` (e.g., `http://localhost:3470`)

## Automated Verification

1. Run the test suite (includes bridge HMAC, idempotency, `< 85%` PICA trigger, and SSO handoff tests):
   ```powershell
   npm test
   ```
2. Verify production build compiles cleanly:
   ```powershell
   npm run build
   ```
3. Visually inspect `/app` in Light Mode and Night-Comfort Dark Mode to confirm the **GSI Fleet App Switcher** topbar menu displays **RAHMA** (`#0084D1` active), **PRESTON** (`#0A7B83`), and **DERBY** (`#D97706`).

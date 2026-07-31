# Runbook - Ops Brief

## What this is

Fixed-scope internal operations tracker for a professional-services team. Demo fiction: Northbridge Advisory. Tracks open actions, exports CSV, sends a Monday morning email brief.

## Who runs it

Whoever holds the host credentials and the `.env` file. No multi-user accounts - a one-click demo gate sets a session cookie before the board is writable (light friction for a public URL, not real auth).

## Environment variables

Copy `.env.example` to `.env`.

| Variable | Purpose |
|----------|---------|
| `PORT` | HTTP port (default 3050) |
| `TZ` | Set to `Europe/London` so Monday cron and overdue dates align |
| `SESSION_SECRET` | Cookie signing secret (long random string in production) |
| `ALLOW_INSECURE_DEMO` | Set to `1` only for local demos with a placeholder secret |
| `DATABASE_PATH` | SQLite file path (default `./data/ops-brief.sqlite`) |
| `RESEND_API_KEY` | Resend API key (optional locally) |
| `BRIEF_TO_EMAIL` | Monday brief recipient |
| `BRIEF_FROM_EMAIL` | Verified Resend from address |

If `SESSION_SECRET` is missing or still a placeholder, the process exits unless `ALLOW_INSECURE_DEMO=1`.

If Resend vars are missing, "Send brief now" shows an on-page email preview and logs the same to the console - no error flash. Monday cron also skips send quietly.

## Start / stop

```powershell
cd business/ops-brief
npm install
npm start
```

Stop with Ctrl+C. Process must stay running for the Monday cron to fire.

## Database

SQLite file at `DATABASE_PATH` via Node built-in `node:sqlite` (requires Node **22.13+**). Created and seeded automatically on first start if empty (10 Northbridge actions). Delete the file and restart to re-seed.

Backup: copy the `.sqlite` file while the app is stopped (or accept WAL companions `*-wal` / `*-shm` if present).

## Monday email brief

- Schedule: `0 9 * * 1` with timezone `Europe/London`
- Content: counts of open/blocked plus line items (skips completed)
- Manual: signed-in user clicks **Send brief now** (`POST /brief/send`)

Host free tiers that sleep the process will miss cron. Prefer an always-on single instance (no replicas) if email reliability matters; document the limit for free demos. Multiple instances would fire the cron more than once.

## Known limits

- One-click session gate, not per-user auth
- Single firm / single database (not multi-tenant)
- No Slack, mobile, or AI features
- Cron only runs while Node is up
- Deploy as one always-on process — do not scale to multiple replicas

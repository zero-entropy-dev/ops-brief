# Ops Brief - agent instructions

Portfolio #3 under `business/`. MVP live: https://ops-brief-production.up.railway.app/

## Role

Build a boring, handable consultancy operations tracker. Prefer simplicity. Do not invent product features outside the locked MVP.

## Source of truth

| Domain | File |
|--------|------|
| Direction / non-goals | `BRAINSTORM.md` |
| Client-facing story | `README.md` |
| Seed fiction | `seed/NOTES.md` + `seed/data.js` |
| This runtime brief | `AGENTS.md` |

On contradiction, trust `BRAINSTORM.md` for scope; fix the duplicate.

## MVP (locked)

One-click splash -> view open actions (with triage counts) -> create / edit / complete (completed -> Archived tab) -> filter owner / status -> CSV export -> Monday morning email (Resend + node-cron) + manual Send brief now.

## Stack (locked)

Express, SQLite (`node:sqlite`, Node 22.13+), cookie-session (one-click demo gate), server-rendered HTML in `views/` + `public/app.css`, node-cron, Resend, dotenv.

No frontend framework. No AI. No multi-tenancy. No architecture theatre. No shared-password login theatre.

Production requires a real `SESSION_SECRET`. Local placeholder secrets need `ALLOW_INSECURE_DEMO=1`.

## Conventions

- ASCII punctuation in `.md` files (hyphens, straight quotes) per `business/README.md`
- Dual-write: when behavior changes, update README / BRAINSTORM / handover in the same pass if the client story or runbook would otherwise lie
- Seed data must stay Northbridge-realistic - no lorem ipsum
- Product surface explains itself in plain English (splash + board blurb)

## Out of scope

See non-goals in `BRAINSTORM.md`. Do not add Clerk, React, dashboards, Slack bots, or "while we are here" CRM fields.

## Current state

MVP live on Railway: SQLite seed, one-click session gate, CRUD + filters, triage counts, CSV export, Monday cron (Europe/London), Resend with skip-if-unconfigured, ops-desk UI.

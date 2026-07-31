# Ops Brief - brainstorm (locked)

ASCII punctuation only. Decisions, not a menu.

## Why this exists

Portfolio gap is **buyer alignment**, not implementation quality.

Existing builds (Spotify Analytics, Venue Portrait, Taste Profiler) prove end-to-end delivery and data-processing skill, but they orbit the same **editorial insight** niche. They showcase enjoyable work, not the fixed-scope internal tools Track 1 sells.

Ops Brief closes that gap. It is **not** another product or mini-SaaS. It is a believable internal business application a small consultancy or agency could realistically commission.

**Success:** a prospective client thinks "I need something very similar to this."

## Design principles

- Deliberately boring as a product (fixed scope, not mini-SaaS) - UI should still look handable
- Small enough to build in a few days
- Entire workflow understandable in under a minute
- Explains itself in plain English on the product surface
- Looks like something that would actually be handed over to a client
- Simplicity over architecture theatre

## Buyer

Ops lead or managing partner at a small consultancy / agency (5-20 people), drowning in Slack + spreadsheets.

**Job to be done:** one place for open follow-ups, plus an automatic weekly summary in the inbox that matters.

## MVP (narrow)

```text
One-click splash (what this is)
  -> View open actions (open / blocked / overdue)
  -> Create / edit / complete actions (completed -> Archived)
  -> Open / Archived tabs; filter by owner / status
  -> Export CSV
  -> Automatic Monday morning email summary
```

Everything else stays out of scope.

## Non-goals

- Frontend frameworks (React, Vue, etc.)
- AI features / agent demos
- Multi-tenancy / SaaS billing
- Elaborate dashboards and charts
- Clerk, accounts, or shared-password login theatre (one-click demo gate only)
- Mobile apps
- Slack bot v1
- Full CRM
- Custom roles / permissions matrices
- Unnecessary abstractions

## Fiction: Northbridge Advisory

Realistic clients, owners, and tasks - see [`seed/NOTES.md`](seed/NOTES.md). No lorem ipsum.

## Stack (locked)

Express, SQLite (`node:sqlite`), session cookie, node-cron, Resend, server-rendered HTML + static CSS.

## Handover as deliverable

Runbook, smoke checklist, and env template are part of the portfolio value. They mirror how a real fixed-scope client project is handed over.

## Risks

- Host free-tier cold start vs reliable Monday cron - document in runbook; prefer a host that keeps the process up if demo email matters
- One-click gate is light friction only - not real auth; document for any public deploy
- Do not expand scope to "feel more impressive" - boring wins

## Pitch tie-in

Aligns with Track 1: fixed-scope internal tools and automations for professional-services / SME teams, days to a few weeks, working software + clear handover - not an agent platform.

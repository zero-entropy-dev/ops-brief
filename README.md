# Ops Brief

> Ops board for a small consultancy — open actions, filters, CSV export, Monday morning email brief. Working software with runbook and smoke checklist. Demo seeded as Northbridge Advisory.

**Status:** MVP live. **[Live demo](https://ops-brief-production.up.railway.app/)** · [Source on GitHub](https://github.com/zero-entropy-dev/ops-brief)

![Board](assets/hero.png)

---

## Who it is for

A small consultancy or agency (roughly 5-20 people) that tracks follow-ups across Slack, inboxes, and spreadsheets. Ops Brief is the kind of fixed-scope internal tool a firm would commission for a few days of build and a clean handover - not a multi-tenant SaaS product.

Fictional demo firm: **Northbridge Advisory** (boutique management consultancy). Seed data uses named owners, clients, and aging tasks so the screen feels familiar on first click.

## What you get

1. One-click entry splash (plain-English what-this-is)
2. View open actions with open / blocked / overdue counts
3. Create / edit / complete actions (completed items move to Archived)
4. Open and Archived tabs; filter by owner / status on Open
5. Export CSV
6. Automatic Monday 09:00 Europe/London email summary (Resend), plus "Send brief now"

Handover pack: [`.env.example`](.env.example), [`handover/RUNBOOK.md`](handover/RUNBOOK.md), [`handover/SMOKE.md`](handover/SMOKE.md).

Direction: [`BRAINSTORM.md`](BRAINSTORM.md). Seed fiction: [`seed/NOTES.md`](seed/NOTES.md).

---

## Example board

### Splash

![Splash](assets/splash.png)

### Monday brief preview

![Brief](assets/brief.png)

### Walkthrough

![Demo](assets/demo.gif)

---

## Run locally

Requires **Node.js 22.13+** (stable `node:sqlite`).

```powershell
cd business/ops-brief
copy .env.example .env
npm install
npm start
```

Open **http://localhost:3050** - read the splash, click **Open the board**.

`.env.example` sets `ALLOW_INSECURE_DEMO=1` so a placeholder `SESSION_SECRET` works locally. Production must set a real `SESSION_SECRET` and omit that flag.

Workflow under a minute: enter -> skim open / blocked / overdue -> filter or complete one item -> optional CSV / Send brief now.

## Data shape (actions)

| Field | Notes |
|-------|-------|
| title | Short action text |
| client | Northbridge client name |
| owner | Team member |
| status | open / blocked / completed |
| due | Date |
| notes | Optional |

## Tech stack

- Node.js 22.13+ + Express
- SQLite via built-in `node:sqlite` (no native addon build)
- Session cookie (one-click demo gate)
- Server-rendered HTML + `public/app.css` (no frontend framework)
- node-cron + Resend for Monday brief

## Architecture

```text
Browser (HTML forms)
      |
      v
   Express + session
      |
      +---> SQLite
      |
      +---> Monday 09:00 Europe/London (or Send brief now) -> Resend -> ops inbox
```

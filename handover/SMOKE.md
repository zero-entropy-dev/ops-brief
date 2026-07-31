# Smoke checklist - Ops Brief

## Local

- [ ] `copy .env.example .env` then `npm install` and `npm start`
- [ ] `GET /health` returns `ok`
- [ ] Unauthenticated `/` redirects to `/login`
- [ ] Splash explains what Ops Brief is in plain English
- [ ] **Open the board** enters the demo (no password)
- [ ] Board shows a short what-this-is blurb plus open / blocked / overdue counts
- [ ] Open and Archived tabs; Open shows active work only
- [ ] Seeded Northbridge rows visible (owners Helen / James / Priya / Tom); overdue items sort first
- [ ] Filter by owner and by status on Open
- [ ] Create a new action (collapsed New action panel)
- [ ] Edit an action
- [ ] Complete an action - it leaves Open and appears under Archived
- [ ] Export CSV downloads and opens in a spreadsheet
- [ ] Leave demo returns to splash

## Email brief

- [ ] Without Resend env: **Send brief now** shows a calm success message plus email preview (no error / no .env lecture)
- [ ] With `RESEND_API_KEY`, `BRIEF_TO_EMAIL`, `BRIEF_FROM_EMAIL`: brief arrives in inbox; UI still confirms smoothly
- [ ] Monday 09:00 Europe/London cron documented; process left running if testing live

## Deploy (later)

- [ ] Env set on host
- [ ] Cold start / cron note in runbook acknowledged
- [ ] Live URL added to README

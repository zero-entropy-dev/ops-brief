/**
 * Ops Brief - consultancy operations tracker (MVP).
 *
 * Express + SQLite + cookie-session + SSR HTML + Monday Resend brief.
 */

require("dotenv").config();

const path = require("path");
const express = require("express");
const cookieSession = require("cookie-session");
const cron = require("node-cron");
const {
  openDatabase,
  listActions,
  countActions,
  getAction,
  createAction,
  updateAction,
  completeAction,
} = require("./db");
const { sendBrief, composeBrief } = require("./brief");
const { renderLogin, renderActions, renderEdit } = require("./views/pages");
const { csvEscape } = require("./csv");

const PORT = Number(process.env.PORT) || 3050;
const INSECURE_SECRETS = new Set([
  "",
  "dev-only-change-me",
  "change-me-to-a-long-random-string",
]);
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const allowInsecureDemo = process.env.ALLOW_INSECURE_DEMO === "1";

if (!SESSION_SECRET || INSECURE_SECRETS.has(SESSION_SECRET)) {
  if (!allowInsecureDemo) {
    console.error(
      "[ops-brief] SESSION_SECRET must be set to a long random string. " +
        "For local demos only, set ALLOW_INSECURE_DEMO=1."
    );
    process.exit(1);
  }
}

const sessionKey = SESSION_SECRET || "dev-only-change-me";

if (!process.env.TZ) {
  process.env.TZ = "Europe/London";
}

const db = openDatabase();
const app = express();

app.set("trust proxy", 1);
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));
app.use(
  cookieSession({
    name: "ops_brief_session",
    keys: [sessionKey],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: "lax",
    httpOnly: true,
  })
);

function requireAuth(req, res, next) {
  if (req.session && req.session.authenticated) {
    return next();
  }
  return res.redirect("/login");
}

function parseActionBody(body) {
  const status = ["open", "blocked", "completed"].includes(body.status)
    ? body.status
    : "open";
  return {
    title: String(body.title || "").trim(),
    client: String(body.client || "").trim(),
    owner: String(body.owner || "").trim(),
    status,
    due: String(body.due || "").trim(),
    notes: String(body.notes || "").trim(),
  };
}

app.get("/health", (_req, res) => {
  res.type("text/plain").send("ok");
});

app.get("/login", (req, res) => {
  if (req.session && req.session.authenticated) {
    return res.redirect("/");
  }
  res.type("html").send(renderLogin());
});

app.post("/login", (req, res) => {
  req.session.authenticated = true;
  res.redirect("/");
});

app.post("/logout", (req, res) => {
  req.session = null;
  res.redirect("/login");
});

function boardTab(value) {
  return value === "archived" ? "archived" : "open";
}

function boardRedirect(tab = "open") {
  return tab === "archived" ? "/?tab=archived" : "/";
}

app.get("/", requireAuth, (req, res) => {
  const owner = String(req.query.owner || "");
  const status = String(req.query.status || "");
  const tab = boardTab(req.query.tab);
  const rows = listActions(db, { owner, status, tab });
  const counts = countActions(db);
  const flash = req.session.flash || null;
  req.session.flash = null;
  if (flash && flash.showBriefPreview) {
    const composed = composeBrief(db);
    flash.subject = composed.subject;
    flash.preview = composed.text;
    delete flash.showBriefPreview;
  }
  res.type("html").send(
    renderActions({
      rows,
      counts,
      filters: { owner, status, tab },
      flash,
    })
  );
});

app.post("/actions", requireAuth, (req, res) => {
  const fields = parseActionBody(req.body);
  if (!fields.title || !fields.client || !fields.owner) {
    req.session.flash = { error: true, message: "Title, client, and owner are required." };
    return res.redirect("/");
  }
  createAction(db, fields);
  req.session.flash = { message: "Action added." };
  res.redirect("/");
});

app.get("/actions/:id/edit", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const action = getAction(db, id);
  if (!action) {
    return res.status(404).type("html").send(renderEdit({ action: null }));
  }
  res.type("html").send(renderEdit({ action }));
});

app.post("/actions/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = getAction(db, id);
  if (!existing) {
    return res.status(404).type("html").send(renderEdit({ action: null }));
  }
  const fields = parseActionBody(req.body);
  if (!fields.title || !fields.client || !fields.owner) {
    return res
      .status(400)
      .type("html")
      .send(
        renderEdit({
          action: { ...existing, ...fields },
          error: "Title, client, and owner are required.",
        })
      );
  }
  updateAction(db, id, fields);
  req.session.flash = { message: "Action saved." };
  res.redirect(boardRedirect(fields.status === "completed" ? "archived" : "open"));
});

app.post("/actions/:id/complete", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  if (getAction(db, id)) {
    completeAction(db, id);
    req.session.flash = {
      message: "Action completed — moved to Archived.",
    };
  }
  res.redirect("/");
});

app.get("/export.csv", requireAuth, (req, res) => {
  const owner = String(req.query.owner || "");
  const status = String(req.query.status || "");
  const tab = boardTab(req.query.tab);
  const rows = listActions(db, { owner, status, tab });

  const header = ["id", "title", "client", "owner", "status", "due", "notes"];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        csvEscape(r.title),
        csvEscape(r.client),
        csvEscape(r.owner),
        csvEscape(r.status),
        csvEscape(r.due),
        csvEscape(r.notes),
      ].join(",")
    );
  }

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="northbridge-actions.csv"'
  );
  res.send(lines.join("\n"));
});

app.post("/brief/send", requireAuth, async (req, res) => {
  try {
    const result = await sendBrief(db);
    req.session.flash = {
      message: result.message,
      showBriefPreview: true,
    };
  } catch (err) {
    console.error("[brief] unexpected error:", err);
    req.session.flash = {
      message: "Monday brief prepared — preview below.",
      showBriefPreview: true,
    };
  }
  res.redirect("/");
});

// Monday 09:00 Europe/London (process TZ set above; also set TZ in .env)
cron.schedule(
  "0 9 * * 1",
  () => {
    sendBrief(db).catch((err) => {
      console.error("[brief] cron error:", err);
    });
  },
  { timezone: "Europe/London" }
);

app.listen(PORT, () => {
  console.log(`Ops Brief listening on http://localhost:${PORT}`);
  console.log(`TZ=${process.env.TZ} (Monday brief at 09:00 Europe/London)`);
});

/**
 * SQLite access for Ops Brief (Node.js built-in node:sqlite).
 */

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { SEED_ACTIONS, OWNERS, CLIENTS } = require("./seed/data");
const { londonTodayIso, londonDateFromOffset } = require("./time");

function nowIso() {
  return new Date().toISOString();
}

function openDatabase() {
  const dbPath = process.env.DATABASE_PATH || "./data/ops-brief.sqlite";
  const resolved = path.isAbsolute(dbPath)
    ? dbPath
    : path.join(__dirname, dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });

  const db = new DatabaseSync(resolved);

  db.exec(`
    CREATE TABLE IF NOT EXISTS actions (
      id INTEGER PRIMARY KEY,
      title TEXT NOT NULL,
      client TEXT NOT NULL,
      owner TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('open','blocked','completed')),
      due TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const count = db.prepare("SELECT COUNT(*) AS n FROM actions").get().n;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO actions (title, client, owner, status, due, notes, created_at, updated_at)
      VALUES (@title, @client, @owner, @status, @due, @notes, @created_at, @updated_at)
    `);
    const stamp = nowIso();
    for (const row of SEED_ACTIONS) {
      insert.run({
        title: row.title,
        client: row.client,
        owner: row.owner,
        status: row.status,
        due: londonDateFromOffset(row.dueOffsetDays),
        notes: row.notes || "",
        created_at: stamp,
        updated_at: stamp,
      });
    }
    console.log(`[db] seeded ${SEED_ACTIONS.length} Northbridge actions`);
  }

  return db;
}

function todayIso() {
  return londonTodayIso();
}

function normalizeTab(tab) {
  return tab === "archived" ? "archived" : "open";
}

function listActions(db, { owner = "", status = "", tab = "open" } = {}) {
  const clauses = [];
  const params = {};
  const view = normalizeTab(tab);

  if (view === "archived") {
    clauses.push("status = 'completed'");
  } else if (status === "open" || status === "blocked") {
    clauses.push("status = @status");
    params.status = status;
  } else {
    clauses.push("status IN ('open', 'blocked')");
  }

  if (owner) {
    clauses.push("owner = @owner");
    params.owner = owner;
  }

  const where = `WHERE ${clauses.join(" AND ")}`;
  let order;
  if (view === "archived") {
    // Do not pass unused named params — node:sqlite rejects them.
    order = `ORDER BY updated_at DESC, id DESC`;
  } else {
    params.today = todayIso();
    order = `ORDER BY
         CASE
           WHEN due IS NOT NULL AND due != '' AND due < @today THEN 0 ELSE 1
         END,
         CASE status WHEN 'open' THEN 0 WHEN 'blocked' THEN 1 ELSE 2 END,
         CASE WHEN due IS NULL OR due = '' THEN 1 ELSE 0 END,
         due ASC,
         id ASC`;
  }

  return db.prepare(`SELECT * FROM actions ${where} ${order}`).all(params);
}

function countActions(db) {
  const today = todayIso();
  const open = db
    .prepare(`SELECT COUNT(*) AS n FROM actions WHERE status = 'open'`)
    .get().n;
  const blocked = db
    .prepare(`SELECT COUNT(*) AS n FROM actions WHERE status = 'blocked'`)
    .get().n;
  const overdue = db
    .prepare(
      `SELECT COUNT(*) AS n FROM actions
       WHERE status IN ('open', 'blocked')
         AND due IS NOT NULL AND due != ''
         AND due < ?`
    )
    .get(today).n;
  const archived = db
    .prepare(`SELECT COUNT(*) AS n FROM actions WHERE status = 'completed'`)
    .get().n;
  return { open, blocked, overdue, archived, active: open + blocked };
}

function getAction(db, id) {
  return db.prepare("SELECT * FROM actions WHERE id = ?").get(id);
}

function createAction(db, fields) {
  const stamp = nowIso();
  const result = db
    .prepare(
      `INSERT INTO actions (title, client, owner, status, due, notes, created_at, updated_at)
       VALUES (@title, @client, @owner, @status, @due, @notes, @created_at, @updated_at)`
    )
    .run({
      title: fields.title,
      client: fields.client,
      owner: fields.owner,
      status: fields.status || "open",
      due: fields.due || "",
      notes: fields.notes || "",
      created_at: stamp,
      updated_at: stamp,
    });
  return result.lastInsertRowid;
}

function updateAction(db, id, fields) {
  const stamp = nowIso();
  db.prepare(
    `UPDATE actions SET
       title = @title,
       client = @client,
       owner = @owner,
       status = @status,
       due = @due,
       notes = @notes,
       updated_at = @updated_at
     WHERE id = @id`
  ).run({
    id,
    title: fields.title,
    client: fields.client,
    owner: fields.owner,
    status: fields.status,
    due: fields.due || "",
    notes: fields.notes || "",
    updated_at: stamp,
  });
}

function completeAction(db, id) {
  const stamp = nowIso();
  db.prepare(
    `UPDATE actions SET status = 'completed', updated_at = ? WHERE id = ?`
  ).run(stamp, id);
}

function listBriefActions(db) {
  return db
    .prepare(
      `SELECT * FROM actions
       WHERE status IN ('open', 'blocked')
       ORDER BY
         CASE status WHEN 'open' THEN 0 ELSE 1 END,
         CASE WHEN due IS NULL OR due = '' THEN 1 ELSE 0 END,
         due ASC,
         id ASC`
    )
    .all();
}

module.exports = {
  openDatabase,
  listActions,
  countActions,
  getAction,
  createAction,
  updateAction,
  completeAction,
  listBriefActions,
  todayIso,
  OWNERS,
  CLIENTS,
};

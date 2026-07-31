/**
 * Server-rendered HTML for Ops Brief (no template engine, no frontend framework).
 */

const { OWNERS, CLIENTS } = require("../db");
const { londonTodayIso } = require("../time");

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(title, body, { bodyClass = "" } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} - Ops Brief</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/app.css" />
</head>
<body${bodyClass ? ` class="${escapeHtml(bodyClass)}"` : ""}>
${body}
</body>
</html>`;
}

function flashHtml(flash) {
  if (!flash || !flash.message) return "";
  const cls = flash.error ? "flash flash-error" : "flash";
  let html = `<p class="${cls}" role="status">${escapeHtml(flash.message)}</p>`;
  if (flash.preview) {
    const subject = flash.subject
      ? `<p class="brief-preview-subject">${escapeHtml(flash.subject)}</p>`
      : "";
    html += `<div class="brief-preview" role="region" aria-label="Monday brief preview">
      <p class="brief-preview-label">Email preview</p>
      ${subject}
      <pre class="brief-preview-body">${escapeHtml(flash.preview)}</pre>
    </div>`;
  }
  return html;
}

function renderLogin() {
  return layout(
    "Welcome",
    `
  <main class="splash-card">
    <h1 class="splash-brand">Ops Brief</h1>
    <p class="splash-firm">Northbridge Advisory</p>
    <p class="splash-copy">
      Ops Brief keeps a small firm's open follow-ups in one place — who owns what,
      what is blocked or overdue — and emails a Monday morning summary so nobody
      has to chase Slack.
    </p>
    <p class="splash-copy">
      Built for ops leads at consultancies and agencies. This demo uses seeded work
      for Northbridge Advisory, a fictional boutique firm.
    </p>
    <form method="post" action="/login" class="splash-actions">
      <button type="submit" class="primary">Open the board</button>
    </form>
    <p class="splash-note">Open the board to triage actions, export CSV, or send the Monday brief now.</p>
  </main>
`,
    { bodyClass: "splash" }
  );
}

function ownerOptions(selected) {
  return OWNERS.map(
    (o) =>
      `<option value="${escapeHtml(o)}"${o === selected ? " selected" : ""}>${escapeHtml(o)}</option>`
  ).join("");
}

function clientOptions(selected) {
  const all = CLIENTS.includes(selected) || !selected ? CLIENTS : [selected, ...CLIENTS];
  return all.map(
    (c) =>
      `<option value="${escapeHtml(c)}"${c === selected ? " selected" : ""}>${escapeHtml(c)}</option>`
  ).join("");
}

function statusOptions(selected, { includeBlank, statuses } = {}) {
  const list = statuses || ["open", "blocked", "completed"];
  let html = includeBlank
    ? `<option value=""${selected === "" ? " selected" : ""}>All active</option>`
    : "";
  for (const s of list) {
    html += `<option value="${s}"${s === selected ? " selected" : ""}>${s}</option>`;
  }
  return html;
}

function tabHref(tab, filters) {
  const params = new URLSearchParams();
  if (tab === "archived") params.set("tab", "archived");
  if (filters.owner) params.set("owner", filters.owner);
  if (tab !== "archived" && filters.status) params.set("status", filters.status);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

function exportHref(filters) {
  const params = new URLSearchParams();
  if (filters.tab === "archived") params.set("tab", "archived");
  if (filters.owner) params.set("owner", filters.owner);
  if (filters.tab !== "archived" && filters.status) params.set("status", filters.status);
  const qs = params.toString();
  return qs ? `/export.csv?${qs}` : "/export.csv";
}

function isOverdue(row) {
  if (!row.due || row.status === "completed") return false;
  return row.due < londonTodayIso();
}

function statusChip(status) {
  return `<span class="chip chip-${escapeHtml(status)}">${escapeHtml(status)}</span>`;
}

function renderActions({ rows, counts, filters, flash }) {
  const ownerFilter = filters.owner || "";
  const statusFilter = filters.status || "";
  const tab = filters.tab === "archived" ? "archived" : "open";
  const isArchived = tab === "archived";
  const open = counts?.open ?? 0;
  const blocked = counts?.blocked ?? 0;
  const overdue = counts?.overdue ?? 0;
  const archived = counts?.archived ?? 0;
  const active = counts?.active ?? open + blocked;

  const filterOwnerOpts =
    `<option value=""${ownerFilter === "" ? " selected" : ""}>All owners</option>` +
    OWNERS.map(
      (o) =>
        `<option value="${escapeHtml(o)}"${o === ownerFilter ? " selected" : ""}>${escapeHtml(o)}</option>`
    ).join("");

  const emptyMessage = isArchived
    ? "No archived actions yet. Completed work will show up here."
    : "No open actions match these filters.";

  const rowsHtml = rows.length
    ? rows
        .map((r) => {
          const overdueRow = isOverdue(r);
          const rowClass = [
            r.status === "completed" ? "is-completed" : "",
            overdueRow ? "is-overdue" : "",
          ]
            .filter(Boolean)
            .join(" ");
          const completeBtn =
            r.status === "completed"
              ? ""
              : `<form class="inline" method="post" action="/actions/${r.id}/complete"><button type="submit" class="primary">Complete</button></form>`;
          return `<tr class="${rowClass}">
        <td data-label="Action">
          <div class="title">${escapeHtml(r.title)}</div>
          ${r.notes ? `<div class="notes">${escapeHtml(r.notes)}</div>` : ""}
        </td>
        <td data-label="Client">${escapeHtml(r.client)}</td>
        <td data-label="Owner">${escapeHtml(r.owner)}</td>
        <td data-label="Status">${statusChip(r.status)}</td>
        <td data-label="Due" class="due${overdueRow ? " is-overdue" : ""}">${escapeHtml(r.due || "—")}</td>
        <td data-label="Actions">
          <div class="row-actions">
            <a href="/actions/${r.id}/edit">Edit</a>
            ${completeBtn}
          </div>
        </td>
      </tr>`;
        })
        .join("")
    : `<tr><td colspan="6" class="empty">${emptyMessage}</td></tr>`;

  const statusFilterField = isArchived
    ? ""
    : `<div class="field">
          <label for="status">Status</label>
          <select id="status" name="status">${statusOptions(statusFilter, {
            includeBlank: true,
            statuses: ["open", "blocked"],
          })}</select>
        </div>`;

  const newActionPanel = isArchived
    ? ""
    : `
    <details class="panel">
      <summary>New action</summary>
      <div class="panel-body">
        <form method="post" action="/actions" class="stack">
          <label for="title">Title</label>
          <input id="title" name="title" required maxlength="200" />
          <label for="client">Client</label>
          <select id="client" name="client" required>${clientOptions(CLIENTS[0])}</select>
          <label for="new_owner">Owner</label>
          <select id="new_owner" name="owner" required>${ownerOptions(OWNERS[0])}</select>
          <label for="new_status">Status</label>
          <select id="new_status" name="status">${statusOptions("open", {
            statuses: ["open", "blocked"],
          })}</select>
          <label for="due">Due</label>
          <input id="due" name="due" type="date" />
          <label for="notes">Notes</label>
          <textarea id="notes" name="notes" maxlength="1000"></textarea>
          <div class="actions-row">
            <button type="submit" class="primary">Add action</button>
          </div>
        </form>
      </div>
    </details>`;

  const briefToolbar = isArchived
    ? `<div class="toolbar-actions">
        <a class="btn" href="${escapeHtml(exportHref(filters))}">Export CSV</a>
      </div>
      <p class="brief-hint">Archived actions are completed work kept for reference.</p>`
    : `<div class="toolbar-actions">
        <a class="btn" href="${escapeHtml(exportHref(filters))}">Export CSV</a>
        <form class="inline" method="post" action="/brief/send">
          <button type="submit" class="primary">Send brief now</button>
        </form>
      </div>
      <p class="brief-hint">Monday 09:00 Europe/London — weekly email of open and blocked items.</p>`;

  return layout(
    isArchived ? "Archived" : "Open actions",
    `
  <div class="app-shell">
    <header class="app-header">
      <h1>Ops Brief</h1>
      <p class="app-firm">Northbridge Advisory</p>
      <p class="explainer">
        Open follow-ups for a small consultancy in one place — owners, blockers, and overdue items —
        with a Monday morning email so the team does not chase Slack. Completed work moves to Archived.
        Demo data for Northbridge Advisory.
      </p>
      ${flashHtml(flash)}
    </header>

    <div class="triage" aria-label="Action summary">
      <div class="triage-item is-open">
        <span class="label">Open</span>
        <span class="value">${open}</span>
      </div>
      <div class="triage-item is-blocked">
        <span class="label">Blocked</span>
        <span class="value">${blocked}</span>
      </div>
      <div class="triage-item is-overdue">
        <span class="label">Overdue</span>
        <span class="value">${overdue}</span>
      </div>
    </div>

    <nav class="tabs" aria-label="Board views">
      <a class="tab${tab === "open" ? " is-active" : ""}" href="${escapeHtml(tabHref("open", filters))}">
        Open <span class="tab-count">${active}</span>
      </a>
      <a class="tab${tab === "archived" ? " is-active" : ""}" href="${escapeHtml(tabHref("archived", filters))}">
        Archived <span class="tab-count">${archived}</span>
      </a>
    </nav>

    <div class="toolbar">
      <form method="get" action="/" class="toolbar-filters">
        ${isArchived ? `<input type="hidden" name="tab" value="archived" />` : ""}
        <div class="field">
          <label for="owner">Owner</label>
          <select id="owner" name="owner">${filterOwnerOpts}</select>
        </div>
        ${statusFilterField}
        <button type="submit">Filter</button>
      </form>
      ${briefToolbar}
    </div>

    <div class="list-panel">
      <table class="actions-table">
        <thead>
          <tr>
            <th>Action</th>
            <th>Client</th>
            <th>Owner</th>
            <th>Status</th>
            <th>Due</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    </div>

    ${newActionPanel}

    <footer class="app-footer">
      <form method="post" action="/logout">
        <button type="submit" class="ghost">Leave demo</button>
      </form>
    </footer>
  </div>
`
  );
}

function renderEdit({ action, flash, error }) {
  if (!action) {
    return layout(
      "Not found",
      `<div class="app-shell edit-page">
        <p>Action not found.</p>
        <p><a href="/">Back to board</a></p>
      </div>`
    );
  }
  const cancelHref =
    action.status === "completed" ? "/?tab=archived" : "/";

  return layout(
    "Edit action",
    `
  <div class="app-shell edit-page">
    <header class="app-header">
      <h1>Edit action</h1>
      <p class="app-firm">Northbridge Advisory</p>
      ${flashHtml(flash)}
      ${error ? `<p class="flash flash-error">${escapeHtml(error)}</p>` : ""}
    </header>
    <div class="panel">
      <div class="panel-title">Details</div>
      <div class="panel-body">
        <form method="post" action="/actions/${action.id}" class="stack">
          <label for="title">Title</label>
          <input id="title" name="title" required maxlength="200" value="${escapeHtml(action.title)}" />
          <label for="client">Client</label>
          <select id="client" name="client" required>${clientOptions(action.client)}</select>
          <label for="owner">Owner</label>
          <select id="owner" name="owner" required>${ownerOptions(action.owner)}</select>
          <label for="status">Status</label>
          <select id="status" name="status">${statusOptions(action.status)}</select>
          <label for="due">Due</label>
          <input id="due" name="due" type="date" value="${escapeHtml(action.due || "")}" />
          <label for="notes">Notes</label>
          <textarea id="notes" name="notes" maxlength="1000">${escapeHtml(action.notes || "")}</textarea>
          <div class="actions-row">
            <button type="submit" class="primary">Save</button>
            <a href="${cancelHref}">Cancel</a>
          </div>
        </form>
      </div>
    </div>
  </div>
`
  );
}

module.exports = { renderLogin, renderActions, renderEdit, escapeHtml };

/**
 * Lightweight local smoke checks (no HTTP server required for helpers).
 * Run: npm run smoke
 */

const assert = require("assert");
const { londonTodayIso } = require("../time");
const { csvEscape } = require("../csv");
const { escapeHtml } = require("../views/pages");

const today = londonTodayIso();
assert.match(today, /^\d{4}-\d{2}-\d{2}$/, "londonTodayIso format");

assert.strictEqual(csvEscape("plain"), "plain");
assert.strictEqual(csvEscape("=1+1"), "'=1+1");
assert.strictEqual(csvEscape("+cmd"), "'+cmd");
assert.strictEqual(csvEscape("hello,world"), '"hello,world"');

assert.strictEqual(escapeHtml("<script>"), "&lt;script&gt;");
assert.strictEqual(escapeHtml('"x"'), "&quot;x&quot;");

console.log("smoke ok", { today });

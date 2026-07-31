/**
 * Calendar dates in Europe/London (business timezone for Ops Brief).
 */

function londonTodayIso(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function londonDateFromOffset(offsetDays, base = new Date()) {
  if (offsetDays === null || offsetDays === undefined) return "";
  // Anchor at noon UTC so day-shift math is stable, then format in London.
  const d = new Date(base.getTime());
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return londonTodayIso(d);
}

module.exports = {
  londonTodayIso,
  londonDateFromOffset,
};

/**
 * Northbridge Advisory seed rows (8-12). No lorem ipsum.
 * dueOffsetDays: relative to today when seeding (negative = overdue).
 */

const OWNERS = [
  "Helen Park",
  "James Okonkwo",
  "Priya Shah",
  "Tom Ellis",
];

const CLIENTS = [
  "Meridian Foods Ltd",
  "Ashcombe Dental Group",
  "Calder Logistics",
  "Whitford Estates",
  "Oak & Rivet CIC",
];

/** @type {Array<{ title: string, client: string, owner: string, status: string, dueOffsetDays: number | null, notes: string }>} */
const SEED_ACTIONS = [
  {
    title: "Chase revised org chart before Friday workshop",
    client: "Meridian Foods Ltd",
    owner: "James Okonkwo",
    status: "open",
    dueOffsetDays: 2,
    notes: "Needed for integration workshop with PE ops.",
  },
  {
    title: "Send draft roster model v2",
    client: "Ashcombe Dental Group",
    owner: "Priya Shah",
    status: "open",
    dueOffsetDays: 4,
    notes: "Incorporate multi-site coverage gaps from last call.",
  },
  {
    title: "Book site visit - depot 3 only",
    client: "Calder Logistics",
    owner: "Tom Ellis",
    status: "open",
    dueOffsetDays: -3,
    notes: "Margin leakage deep-dive; avoid depots 1-2 this trip.",
  },
  {
    title: "File board pack PDF to shared drive",
    client: "Whitford Estates",
    owner: "Helen Park",
    status: "open",
    dueOffsetDays: 1,
    notes: "Family board pack - final numbers from finance.",
  },
  {
    title: "Confirm grant evidence list with finance",
    client: "Oak & Rivet CIC",
    owner: "Priya Shah",
    status: "blocked",
    dueOffsetDays: 5,
    notes: "Waiting on client finance lead for bank statements.",
  },
  {
    title: "Circulate kickoff deck to Meridian stakeholders",
    client: "Meridian Foods Ltd",
    owner: "James Okonkwo",
    status: "completed",
    dueOffsetDays: -7,
    notes: "Done - deck sent after Monday kickoff.",
  },
  {
    title: "Draft pricing options memo (three scenarios)",
    client: "Ashcombe Dental Group",
    owner: "Helen Park",
    status: "open",
    dueOffsetDays: 7,
    notes: "Partner review before client workshop.",
  },
  {
    title: "Pull last 12 months contract margin extracts",
    client: "Calder Logistics",
    owner: "Tom Ellis",
    status: "open",
    dueOffsetDays: 3,
    notes: "From their finance export; flag outliers over 8%.",
  },
  {
    title: "Schedule quarterly board pack dry-run",
    client: "Whitford Estates",
    owner: "James Okonkwo",
    status: "blocked",
    dueOffsetDays: 10,
    notes: "Waiting on family office calendar confirmation.",
  },
  {
    title: "Map grant reporting calendar to internal milestones",
    client: "Oak & Rivet CIC",
    owner: "Priya Shah",
    status: "open",
    dueOffsetDays: 6,
    notes: "Align with CIC board dates.",
  },
];

module.exports = { OWNERS, CLIENTS, SEED_ACTIONS };

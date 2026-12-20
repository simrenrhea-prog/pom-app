import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { FACET_KINDS, type Facet } from "./facets";
import { pairKey, proposeTables, type Profile } from "./matching";

type Global = typeof globalThis & { __pomDb?: DatabaseSync };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  neighborhood TEXT NOT NULL,
  about TEXT NOT NULL DEFAULT '',
  is_host INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS member_facets (
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (member_id, kind, value)
);
CREATE TABLE IF NOT EXISTS member_evenings (
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  PRIMARY KEY (member_id, day)
);
CREATE TABLE IF NOT EXISTS dinners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT '',
  venue TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  capacity INTEGER NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  host_id INTEGER REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS bookings (
  dinner_id INTEGER NOT NULL REFERENCES dinners(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  table_no INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (dinner_id, member_id)
);
CREATE TABLE IF NOT EXISTS see_again (
  dinner_id INTEGER NOT NULL REFERENCES dinners(id) ON DELETE CASCADE,
  from_member INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  to_member INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  PRIMARY KEY (dinner_id, from_member, to_member)
);
CREATE TABLE IF NOT EXISTS login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  payload TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE TABLE IF NOT EXISTS see_again_done (
  dinner_id INTEGER NOT NULL,
  member_id INTEGER NOT NULL,
  PRIMARY KEY (dinner_id, member_id)
);
`;

export function db(): DatabaseSync {
  const g = globalThis as Global;
  if (!g.__pomDb) {
    // Loaded at runtime so the bundler never tries to resolve node:sqlite.
    const { DatabaseSync } = process.getBuiltinModule("node:sqlite");
    // POM_DATA_DIR points at the host's persistent disk. Without it the file sits beside the app.
    const dir = process.env.POM_DATA_DIR || path.join(process.cwd(), "data");
    fs.mkdirSync(dir, { recursive: true });
    const conn = new DatabaseSync(path.join(dir, "pom.db"));
    conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    conn.exec(SCHEMA);
    // Columns added after the first release.
    const cols = new Set((conn.prepare("PRAGMA table_info(dinners)").all() as { name: string }[]).map((c) => c.name));
    if (!cols.has("details")) conn.exec("ALTER TABLE dinners ADD COLUMN details TEXT NOT NULL DEFAULT ''");
    if (!cols.has("venue_url")) conn.exec("ALTER TABLE dinners ADD COLUMN venue_url TEXT NOT NULL DEFAULT ''");
    g.__pomDb = conn;
    seedIfEmpty();
    addFirstDinner();
    renameFirstDinner();
  }
  return g.__pomDb;
}

export function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}
export function one<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}
export function run(sql: string, ...params: SQLInputValue[]) {
  return db().prepare(sql).run(...params);
}
export function transaction<T>(fn: () => T): T {
  db().exec("BEGIN");
  try {
    const result = fn();
    db().exec("COMMIT");
    return result;
  } catch (err) {
    db().exec("ROLLBACK");
    throw err;
  }
}

// ---------- shared queries ----------

export type Member = { id: number; name: string; email: string; neighborhood: string; about: string; is_host: number };
export type Dinner = {
  id: number; title: string; theme: string; venue: string; neighborhood: string;
  starts_at: string; details: string; venue_url: string; capacity: number; price_cents: number; status: "open" | "completed"; host_id: number | null;
};

export function facetsOf(memberId: number): Facet[] {
  // Answers saved under an earlier set of questions stay in the table but are no longer shown.
  const kinds = new Set<string>(FACET_KINDS);
  return all<Facet>("SELECT kind, value FROM member_facets WHERE member_id = ? ORDER BY kind, value", memberId).filter((f) => kinds.has(f.kind));
}

export function profilesOf(memberIds: number[]): Profile[] {
  return memberIds.map((id) => ({ id, facets: facetsOf(id) }));
}

export function setFacets(memberId: number, facets: Facet[], evenings: string[]) {
  run("DELETE FROM member_facets WHERE member_id = ?", memberId);
  run("DELETE FROM member_evenings WHERE member_id = ?", memberId);
  for (const f of facets) run("INSERT OR IGNORE INTO member_facets (member_id, kind, value) VALUES (?, ?, ?)", memberId, f.kind, f.value);
  for (const d of evenings) run("INSERT OR IGNORE INTO member_evenings (member_id, day) VALUES (?, ?)", memberId, d);
}

export function guestsOf(dinnerId: number) {
  return all<Member & { table_no: number | null }>(
    `SELECT m.id, m.name, m.email, m.neighborhood, m.about, m.is_host, b.table_no
     FROM bookings b JOIN members m ON m.id = b.member_id
     WHERE b.dinner_id = ? ORDER BY b.table_no, m.name`,
    dinnerId,
  );
}

/** Pairs of members who have already shared a table at a completed dinner. */
export function alreadyMet(): Set<string> {
  const rows = all<{ a: number; b: number }>(
    `SELECT x.member_id AS a, y.member_id AS b
     FROM bookings x JOIN bookings y ON x.dinner_id = y.dinner_id AND x.member_id < y.member_id
       AND (x.table_no IS y.table_no)
     JOIN dinners d ON d.id = x.dinner_id WHERE d.status = 'completed'`,
  );
  return new Set(rows.map((r) => pairKey(r.a, r.b)));
}

export function seatDinner(dinnerId: number, tableSize = 8) {
  const ids = all<{ member_id: number }>("SELECT member_id FROM bookings WHERE dinner_id = ?", dinnerId).map((r) => r.member_id);
  const tables = proposeTables(profilesOf(ids), alreadyMet(), tableSize);
  transaction(() => {
    tables.forEach((table, i) => {
      for (const id of table) run("UPDATE bookings SET table_no = ? WHERE dinner_id = ? AND member_id = ?", i + 1, dinnerId, id);
    });
  });
}

/** Members this person has a mutual "see again" with. */
export function circleOf(memberId: number) {
  return all<Member>(
    `SELECT DISTINCT m.id, m.name, m.email, m.neighborhood, m.about, m.is_host
     FROM see_again mine JOIN see_again theirs
       ON theirs.from_member = mine.to_member AND theirs.to_member = mine.from_member
     JOIN members m ON m.id = mine.to_member
     WHERE mine.from_member = ? ORDER BY m.name`,
    memberId,
  );
}

/** Adds the January 2027 dinner once. A settings row records that it ran, so editing or removing the dinner sticks. */
function addFirstDinner() {
  if (process.env.NODE_ENV !== "production" || one("SELECT 1 FROM settings WHERE key = 'dinner_2027_01'")) return;
  run("INSERT INTO settings (key, value) VALUES ('dinner_2027_01', 'added')");
  run(
    "INSERT INTO dinners (title, venue, venue_url, details, neighborhood, starts_at, capacity, price_cents) VALUES (?, ?, ?, ?, ?, ?, 64, 0)",
    "The January Salon",
    "Cathédrale",
    "https://moxyeastvillage.com/cathedrale/",
    "Order what you like, or come for the drinks and conversation.",
    "East Village",
    new Date(2027, 0, 13, 19, 0).toISOString(),
  );
}

/** Renames the January 2027 event once, and only if a host hasn't already given it another title. */
function renameFirstDinner() {
  if (one("SELECT 1 FROM settings WHERE key = 'dinner_2027_01_title'")) return;
  run("INSERT INTO settings (key, value) VALUES ('dinner_2027_01_title', 'renamed')");
  run("UPDATE dinners SET title = 'The January Salon' WHERE title = 'Our monthly Probability of Magic salon dinner series'");
}

// ---------- demo data ----------

/** Demo members and dinners: on by default in development, and in production only with POM_SEED_DEMO=1. */
function seedIfEmpty() {
  const wanted = process.env.POM_SEED_DEMO ? process.env.POM_SEED_DEMO === "1" : process.env.NODE_ENV !== "production";
  if (!wanted) return;
  const count = one<{ n: number }>("SELECT COUNT(*) AS n FROM members");
  if (count && count.n > 0) return;

  const people: [string, string, string, string[]][] = [
    // name, neighborhood, about, curious about
    ["Hannah Host", "West Village", "I host the dinners.", ["Synchronicity", "Meditation", "Consciousness"]],
    ["Maya R.", "West Village", "Designer who keeps a list of coincidences.", ["Synchronicity", "Coincidence", "Intuition"]],
    ["Jonas K.", "Williamsburg", "Engineer, sceptical and curious in equal parts.", ["The science of it all", "Consciousness", "Meditation"]],
    ["Priya S.", "West Village", "Doctor interested in what the mind does to the body.", ["The subconscious mind", "Mindfulness", "Meditation"]],
    ["Elena V.", "Midtown", "Stylist. Trusts her gut more every year.", ["Intuition", "Manifestation", "Dreams"]],
    ["Tomas G.", "Upper West Side", "Founder who wants to know if manifestation is just focus.", ["Manifestation", "The science of it all", "The subconscious mind"]],
    ["Aiko N.", "Williamsburg", "Architect with a dream journal.", ["Dreams", "Consciousness", "The nature of reality"]],
    ["Daniel O.", "Midtown", "Works in finance, thinks a lot about probability.", ["Coincidence", "The science of it all", "The unexplained"]],
    ["Leila H.", "West Village", "Gallery director. Collects strange stories.", ["The unexplained", "Synchronicity", "Intuition"]],
    ["Sam W.", "Astoria", "Teacher with a daily sitting practice.", ["Mindfulness", "Meditation", "Consciousness"]],
    ["Ines C.", "Upper West Side", "Lawyer who reads philosophy of mind.", ["Consciousness", "The nature of reality", "The science of it all"]],
    ["Noah B.", "Williamsburg", "New to the city and to all of this.", ["Manifestation", "Mindfulness", "Intuition"]],
    ["Zara M.", "Midtown", "Buyer. Too many coincidences to ignore.", ["Coincidence", "Synchronicity", "Manifestation"]],
    ["Owen T.", "Astoria", "Chef who wonders where hunches come from.", ["Intuition", "The subconscious mind", "Dreams"]],
  ];

  const ids = people.map(([name, neighborhood, about, curious], i) => {
    const email = `${name.split(" ")[0].toLowerCase()}@example.com`;
    const id = Number(
      run("INSERT INTO members (name, email, neighborhood, about, is_host) VALUES (?, ?, ?, ?, ?)", name, email, neighborhood, about, i === 0 ? 1 : 0)
        .lastInsertRowid,
    );
    setFacets(id, curious.map((value) => ({ kind: "curious" as const, value })), []);
    return id;
  });
  const [host, maya, jonas, priya, elena, tomas, aiko, daniel, leila, sam, ines, noah, zara] = ids;

  const at = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(19, 0, 0, 0);
    return d.toISOString();
  };
  const dinner = (title: string, theme: string, venue: string, hood: string, days: number, status: string) =>
    Number(
      run(
        "INSERT INTO dinners (title, theme, venue, neighborhood, starts_at, capacity, price_cents, status, host_id) VALUES (?, ?, ?, ?, ?, 16, 4500, ?, ?)",
        title, theme, venue, hood, at(days), status, host,
      ).lastInsertRowid,
    );
  const book = (dinnerId: number, members: number[]) =>
    members.forEach((m) => run("INSERT INTO bookings (dinner_id, member_id) VALUES (?, ?)", dinnerId, m));

  // One past dinner, so the "see again" loop has something in it.
  const past = dinner("The first dinner", "Is a coincidence ever just a coincidence?", "Luca's Kitchen", "West Village", -3, "completed");
  book(past, [maya, aiko, leila, elena, noah, priya, jonas, zara]);
  seatDinner(past);
  for (const from of [aiko, leila, noah]) run("INSERT INTO see_again (dinner_id, from_member, to_member) VALUES (?, ?, ?)", past, from, maya);
  run("INSERT INTO see_again (dinner_id, from_member, to_member) VALUES (?, ?, ?)", past, aiko, leila);
  run("INSERT INTO see_again (dinner_id, from_member, to_member) VALUES (?, ?, ?)", past, leila, aiko);

  const next = dinner("The science of manifestation", "What the subconscious mind does with an intention", "The Garden Room", "West Village", 5, "open");
  book(next, [jonas, priya, tomas, daniel, sam, ines, aiko, leila, zara, elena]);
  dinner("Synchronicity", "The improbable things that happen to us", "Atelier Nine", "Midtown", 12, "open");
}

import { createHash, randomBytes } from "node:crypto";
import { one, run } from "./db";
import type { Facet } from "./facets";

/** A join that is waiting for its email to be confirmed. The member row is created only then. */
export type PendingJoin = { name: string; neighborhood: string; about: string; facets: Facet[]; evenings: string[] };
export type LoginToken = { email: string; payload: string | null };

const MINUTE = 60_000;
const TTL = 20 * MINUTE;
const PER_EMAIL = 3; // links per address per 15 minutes
const PER_HOUR = 300; // links in total per hour, so the form can't be used to send bulk mail

// Only the hash is stored, so a copy of the database can't be used to sign in.
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a single-use sign-in token, or returns undefined when the limits are reached. */
export function issueToken(email: string, pending?: PendingJoin): string | undefined {
  const now = Date.now();
  run("DELETE FROM login_tokens WHERE expires_at < ?", now - 60 * MINUTE);
  const forEmail = one<{ n: number }>("SELECT COUNT(*) AS n FROM login_tokens WHERE email = ? AND created_at > ?", email, now - 15 * MINUTE);
  const overall = one<{ n: number }>("SELECT COUNT(*) AS n FROM login_tokens WHERE created_at > ?", now - 60 * MINUTE);
  if ((forEmail?.n ?? 0) >= PER_EMAIL || (overall?.n ?? 0) >= PER_HOUR) return undefined;
  const token = randomBytes(32).toString("base64url");
  run(
    "INSERT INTO login_tokens (token_hash, email, payload, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
    hash(token), email, pending ? JSON.stringify(pending) : null, now, now + TTL,
  );
  return token;
}

/** Looks at a token without using it up. */
export function peekToken(token: string): LoginToken | undefined {
  return one<LoginToken>(
    "SELECT email, payload FROM login_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
    hash(token), Date.now(),
  );
}

/** Uses a token up. Returns it only the first time, and only before it expires. */
export function consumeToken(token: string): LoginToken | undefined {
  const now = Date.now();
  const used = run("UPDATE login_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?", now, hash(token), now);
  if (Number(used.changes) !== 1) return undefined;
  return one<LoginToken>("SELECT email, payload FROM login_tokens WHERE token_hash = ?", hash(token));
}

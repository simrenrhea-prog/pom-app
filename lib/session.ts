import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one, run, type Member } from "./db";

const COOKIE = "pom_member";

function secret(): string {
  if (process.env.POM_SESSION_SECRET) return process.env.POM_SESSION_SECRET;
  const row = one<{ value: string }>("SELECT value FROM settings WHERE key = 'session_secret'");
  if (row) return row.value;
  const value = randomBytes(32).toString("hex");
  run("INSERT INTO settings (key, value) VALUES ('session_secret', ?)", value);
  return value;
}

const sign = (id: string) => createHmac("sha256", secret()).update(id).digest("hex");

export async function startSession(memberId: number) {
  const id = String(memberId);
  (await cookies()).set(COOKIE, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL ? process.env.APP_URL.startsWith("https://") : process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentMember(): Promise<Member | undefined> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return undefined;
  const [id, mac] = raw.split(".");
  if (!id || !mac) return undefined;
  const expected = Buffer.from(sign(id));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return undefined;
  const member = one<Member>("SELECT id, name, email, neighborhood, about, is_host FROM members WHERE id = ?", Number(id));
  if (member && hostEmails().has(member.email)) member.is_host = 1;
  return member;
}

/** POM_HOST_EMAILS: a comma-separated list of addresses that get the host pages. */
function hostEmails(): Set<string> {
  return new Set((process.env.POM_HOST_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean));
}

export async function requireMember(): Promise<Member> {
  const member = await currentMember();
  if (!member) redirect("/signin");
  return member;
}

export async function requireHost(): Promise<Member> {
  const member = await requireMember();
  if (!member.is_host) redirect("/home");
  return member;
}

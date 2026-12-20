"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { all, facetsOf, one, run, seatDinner, setFacets, transaction, type Dinner } from "@/lib/db";
import { FACETS, FACET_KINDS, NEIGHBORHOODS, type Facet } from "@/lib/facets";
import { consumeToken, issueToken, type PendingJoin } from "@/lib/auth";
import { baseUrl, mailMode, sendSignInLink } from "@/lib/mail";
import { endSession, requireHost, requireMember, startSession } from "@/lib/session";

const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);

/** `kept` holds choices a member already has, so ones no longer offered to new members survive an edit. */
function readFacets(form: FormData, kept: Facet[] = []): { facets: Facet[]; evenings: string[] } {
  const facets: Facet[] = [];
  for (const kind of FACET_KINDS) {
    const allowed = new Set<string>([...FACETS[kind].options, ...kept.filter((f) => f.kind === kind).map((f) => f.value)]);
    for (const value of form.getAll(kind)) if (allowed.has(String(value))) facets.push({ kind, value: String(value) });
  }
  return { facets, evenings: [] };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validNeighborhood = (value: string) => NEIGHBORHOODS.includes(value);

/** Emails a single-use link. Says nothing about whether the address already has a profile. */
async function sendLink(email: string, pending?: PendingJoin): Promise<boolean> {
  const base = await baseUrl();
  if (!base || mailMode() === "off") {
    console.error("[auth] Sign-in links are off: set APP_URL, RESEND_API_KEY and MAIL_FROM.");
    return false;
  }
  const token = issueToken(email, pending);
  if (!token) return true; // over the limit: stay quiet, the earlier links still work
  return sendSignInLink(email, `${base}/auth/verify?token=${token}`, Boolean(pending));
}

export async function join(form: FormData) {
  const name = text(form, "name", 80);
  const email = text(form, "email", 200).toLowerCase();
  const neighborhood = text(form, "neighborhood", 60);
  const about = text(form, "about", 400);
  const { facets, evenings } = readFacets(form);

  if (!name || !EMAIL.test(email) || !validNeighborhood(neighborhood)) redirect("/join?error=details");
  if (facets.length === 0) redirect("/join?error=curious");

  // The profile is created when the link is confirmed. An address that already has one gets a sign-in link.
  const exists = one("SELECT 1 FROM members WHERE email = ?", email);
  const sent = await sendLink(email, exists ? undefined : { name, neighborhood, about, facets, evenings });
  redirect(sent ? "/check-email" : "/join?error=mail");
}

export async function signIn(form: FormData) {
  const email = text(form, "email", 200).toLowerCase();
  if (!EMAIL.test(email)) redirect("/signin?error=email");
  if (mailMode() === "off" || !(await baseUrl())) redirect("/signin?error=mail");
  // Same answer whether or not the address is known.
  if (one("SELECT 1 FROM members WHERE email = ?", email) && !(await sendLink(email))) redirect("/signin?error=mail");
  redirect("/check-email");
}

export async function completeSignIn(form: FormData) {
  const found = consumeToken(String(form.get("token") ?? ""));
  if (!found) redirect("/signin?error=expired");
  let id = one<{ id: number }>("SELECT id FROM members WHERE email = ?", found.email)?.id;
  if (!id && found.payload) {
    const pending = JSON.parse(found.payload) as PendingJoin;
    id = transaction(() => {
      const memberId = Number(
        run("INSERT INTO members (name, email, neighborhood, about) VALUES (?, ?, ?, ?)", pending.name, found.email, pending.neighborhood, pending.about)
          .lastInsertRowid,
      );
      setFacets(memberId, pending.facets, pending.evenings);
      return memberId;
    });
  }
  if (!id) redirect("/signin?error=expired");
  await startSession(id);
  redirect("/home");
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function updateProfile(form: FormData) {
  const member = await requireMember();
  const neighborhood = text(form, "neighborhood", 60);
  const about = text(form, "about", 400);
  const { facets, evenings } = readFacets(form, facetsOf(member.id));
  if (!validNeighborhood(neighborhood) || facets.length === 0) redirect("/profile?error=1");
  transaction(() => {
    run("UPDATE members SET neighborhood = ?, about = ? WHERE id = ?", neighborhood, about, member.id);
    setFacets(member.id, facets, evenings);
  });
  redirect("/profile?saved=1");
}

function openDinner(form: FormData): Dinner {
  const dinner = one<Dinner>("SELECT * FROM dinners WHERE id = ?", Number(form.get("dinner")));
  if (!dinner) redirect("/home");
  return dinner;
}

export async function book(form: FormData) {
  const member = await requireMember();
  const dinner = openDinner(form);
  const taken = one<{ n: number }>("SELECT COUNT(*) AS n FROM bookings WHERE dinner_id = ?", dinner.id)?.n ?? 0;
  if (dinner.status === "open" && taken < dinner.capacity) {
    run("INSERT OR IGNORE INTO bookings (dinner_id, member_id) VALUES (?, ?)", dinner.id, member.id);
  }
  revalidatePath("/", "layout");
  redirect(`/dinners/${dinner.id}`);
}

export async function cancelBooking(form: FormData) {
  const member = await requireMember();
  const dinner = openDinner(form);
  if (dinner.status === "open") run("DELETE FROM bookings WHERE dinner_id = ? AND member_id = ?", dinner.id, member.id);
  revalidatePath("/", "layout");
  redirect(`/dinners/${dinner.id}`);
}

/** The people a member shared a table with at a dinner (the whole dinner if it was never seated). */
function tablemateIds(dinnerId: number, memberId: number): number[] {
  return all<{ member_id: number }>(
    `SELECT other.member_id FROM bookings me JOIN bookings other
       ON other.dinner_id = me.dinner_id AND other.member_id != me.member_id AND other.table_no IS me.table_no
     WHERE me.dinner_id = ? AND me.member_id = ?`,
    dinnerId, memberId,
  ).map((r) => r.member_id);
}

export async function saveSeeAgain(form: FormData) {
  const member = await requireMember();
  const dinner = openDinner(form);
  if (dinner.status !== "completed") redirect(`/dinners/${dinner.id}`);
  const allowed = new Set(tablemateIds(dinner.id, member.id));
  const picks = form.getAll("pick").map(Number).filter((id) => allowed.has(id));
  transaction(() => {
    run("DELETE FROM see_again WHERE dinner_id = ? AND from_member = ?", dinner.id, member.id);
    for (const to of picks) run("INSERT INTO see_again (dinner_id, from_member, to_member) VALUES (?, ?, ?)", dinner.id, member.id, to);
    run("INSERT OR IGNORE INTO see_again_done (dinner_id, member_id) VALUES (?, ?)", dinner.id, member.id);
  });
  revalidatePath("/", "layout");
  redirect(`/dinners/${dinner.id}?saved=1`);
}

// ---------- host ----------

function readDinner(form: FormData) {
  const title = text(form, "title", 80);
  const theme = text(form, "theme", 120);
  const venue = text(form, "venue", 80);
  const link = text(form, "venue_url", 300);
  const venueUrl = /^https?:\/\/\S+$/.test(link) ? link : "";
  const details = text(form, "details", 400);
  const neighborhood = text(form, "neighborhood", 60);
  const startsAt = new Date(text(form, "starts_at", 40));
  const capacity = Math.min(Math.max(Number(form.get("capacity")) || 24, 4), 64);
  const price = Math.min(Math.max(Math.round(Number(form.get("price")) * 100) || 0, 0), 100000);
  const valid = Boolean(title && venue && validNeighborhood(neighborhood) && !Number.isNaN(startsAt.getTime()));
  return { valid, title, theme, venue, venueUrl, details, neighborhood, startsAt, capacity, price };
}

export async function createDinner(form: FormData) {
  const host = await requireHost();
  const d = readDinner(form);
  if (!d.valid) redirect("/host?error=1");
  const id = run(
    "INSERT INTO dinners (title, theme, venue, venue_url, details, neighborhood, starts_at, capacity, price_cents, host_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    d.title, d.theme, d.venue, d.venueUrl, d.details, d.neighborhood, d.startsAt.toISOString(), d.capacity, d.price, host.id,
  ).lastInsertRowid;
  revalidatePath("/", "layout");
  redirect(`/host/dinners/${id}`);
}

export async function updateDinner(form: FormData) {
  await requireHost();
  const dinner = openDinner(form);
  const d = readDinner(form);
  if (!d.valid) redirect(`/host/dinners/${dinner.id}?error=1`);
  run(
    "UPDATE dinners SET title = ?, venue = ?, venue_url = ?, details = ?, neighborhood = ?, starts_at = ?, capacity = ? WHERE id = ?",
    d.title, d.venue, d.venueUrl, d.details, d.neighborhood, d.startsAt.toISOString(), d.capacity, dinner.id,
  );
  revalidatePath("/", "layout");
  redirect(`/host/dinners/${dinner.id}?saved=1`);
}

export async function proposeSeating(form: FormData) {
  await requireHost();
  const dinner = openDinner(form);
  if (dinner.status === "open") seatDinner(dinner.id);
  revalidatePath("/", "layout");
  redirect(`/host/dinners/${dinner.id}`);
}

export async function completeDinner(form: FormData) {
  await requireHost();
  const dinner = openDinner(form);
  if (dinner.status === "open") {
    if (one("SELECT 1 FROM bookings WHERE dinner_id = ? AND table_no IS NULL", dinner.id)) seatDinner(dinner.id);
    run("UPDATE dinners SET status = 'completed' WHERE id = ?", dinner.id);
  }
  revalidatePath("/", "layout");
  redirect(`/host/dinners/${dinner.id}`);
}

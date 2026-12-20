import Link from "next/link";
import { notFound } from "next/navigation";
import { completeDinner, proposeSeating, updateDinner } from "../../../actions";
import { DinnerFields } from "@/components/DinnerFields";
import { FacetTags } from "@/components/FacetFields";
import { all, facetsOf, guestsOf, one, type Dinner } from "@/lib/db";
import type { Facet } from "@/lib/facets";
import { formatWhen } from "@/lib/format";
import { requireHost } from "@/lib/session";

/** Facets held by at least two guests at a table: what the table has in common. */
function tableThemes(facetLists: Facet[][]): Facet[] {
  const counts = new Map<string, { facet: Facet; n: number }>();
  for (const list of facetLists) for (const facet of list) {
    const key = `${facet.kind}:${facet.value}`;
    counts.set(key, { facet, n: (counts.get(key)?.n ?? 0) + 1 });
  }
  return [...counts.values()].filter((c) => c.n >= 2).sort((a, b) => b.n - a.n).map((c) => c.facet);
}

export default async function HostDinner({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireHost();
  const { id } = await params;
  const { saved, error } = await searchParams;
  const dinner = one<Dinner>("SELECT * FROM dinners WHERE id = ?", Number(id));
  if (!dinner) notFound();

  const guests = guestsOf(dinner.id).map((g) => ({ ...g, facets: facetsOf(g.id) }));
  const seated = guests.length > 0 && guests.every((g) => g.table_no !== null);
  const tableNos = [...new Set(guests.map((g) => g.table_no))];
  const mutuals = all<{ n: number }>(
    `SELECT COUNT(*) AS n FROM see_again a JOIN see_again b
       ON a.dinner_id = b.dinner_id AND a.from_member = b.to_member AND a.to_member = b.from_member AND a.from_member < a.to_member
     WHERE a.dinner_id = ?`,
    dinner.id,
  )[0].n;
  const answered = all<{ n: number }>("SELECT COUNT(*) AS n FROM see_again_done WHERE dinner_id = ?", dinner.id)[0].n;

  return (
    <>
      <p className="eyebrow"><Link href="/host">Host</Link> · {formatWhen(dinner.starts_at)}</p>
      <h1>{dinner.title}</h1>
      <p className="meta">{dinner.venue}, {dinner.neighborhood} · {guests.length} of {dinner.capacity} booked · {dinner.status === "open" ? "Open" : "Completed"}</p>

      {saved ? <p className="notice" role="status">Saved.</p> : null}
      {dinner.status === "open" ? (
        <div className="actions">
          <form action={proposeSeating}><input type="hidden" name="dinner" value={dinner.id} /><button className="button" disabled={guests.length === 0}>{seated ? "Re-seat by shared curiosity" : "Seat by shared curiosity"}</button></form>
          <form action={completeDinner}><input type="hidden" name="dinner" value={dinner.id} /><button className="button ghost" disabled={guests.length === 0}>Mark as completed</button></form>
        </div>
      ) : (
        <p className="notice">{answered} of {guests.length} guests have answered “see again”. {mutuals} mutual {mutuals === 1 ? "match" : "matches"} so far.</p>
      )}

      {guests.length === 0 ? <p className="empty">No one has booked yet.</p> : null}

      <div className="tables">
        {tableNos.map((no) => {
          const table = guests.filter((g) => g.table_no === no);
          const themes = tableThemes(table.map((g) => g.facets));
          return (
            <section key={no ?? "unseated"} className="card">
              <h2>{no === null ? "Not yet seated" : `Table ${no}`}</h2>
              {no !== null && themes.length > 0 ? <p className="meta">In common: {themes.slice(0, 4).map((f) => f.value).join(", ")}</p> : null}
              <ul className="people">
                {table.map((g) => (
                  <li key={g.id}><strong>{g.name}</strong><span className="meta"> · {g.neighborhood}</span><FacetTags facets={g.facets} highlight={no !== null ? themes : []} /></li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {dinner.status === "open" ? (
        <section className="narrow">
          <h2>Edit this dinner</h2>
          {error ? <p className="notice error" role="alert">Add a title, venue, neighborhood and date.</p> : null}
          <form action={updateDinner} className="form">
            <input type="hidden" name="dinner" value={dinner.id} />
            <DinnerFields dinner={dinner} />
            <button className="button">Save changes</button>
          </form>
        </section>
      ) : null}
    </>
  );
}

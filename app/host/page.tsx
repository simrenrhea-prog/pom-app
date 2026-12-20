import Link from "next/link";
import { createDinner } from "../actions";
import { all, type Dinner } from "@/lib/db";
import { NEIGHBORHOOD_GROUPS } from "@/lib/facets";
import { formatWhen } from "@/lib/format";
import { requireHost } from "@/lib/session";

export default async function Host({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireHost();
  const { error } = await searchParams;
  const dinners = all<Dinner & { taken: number }>(
    "SELECT d.*, (SELECT COUNT(*) FROM bookings b WHERE b.dinner_id = d.id) AS taken FROM dinners d ORDER BY d.starts_at DESC",
  );
  const members = all<{ n: number }>("SELECT COUNT(*) AS n FROM members")[0].n;
  return (
    <>
      <p className="eyebrow">Host</p>
      <h1>Dinners</h1>
      <p className="meta">{members} members</p>
      <table className="list">
        <thead><tr><th>Dinner</th><th>When</th><th>Booked</th><th>Status</th></tr></thead>
        <tbody>
          {dinners.map((d) => (
            <tr key={d.id}>
              <td><Link href={`/host/dinners/${d.id}`}>{d.title}</Link></td>
              <td>{formatWhen(d.starts_at)}</td>
              <td>{d.taken} of {d.capacity}</td>
              <td>{d.status === "open" ? "Open" : "Completed"}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="narrow">
        <h2>Add a dinner</h2>
        {error ? <p className="notice error" role="alert">Add a title, venue, neighborhood and date.</p> : null}
        <form action={createDinner} className="form">
          <label className="field"><span>Title</span><input name="title" required maxLength={80} /></label>
          <label className="field"><span>Topic</span><input name="theme" maxLength={120} placeholder="The question this dinner explores" /></label>
          <label className="field"><span>Venue</span><input name="venue" required maxLength={80} /></label>
          <label className="field"><span>Neighborhood</span>
            <select name="neighborhood" required defaultValue=""><option value="" disabled>Choose one</option>{NEIGHBORHOOD_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.options.map((n) => <option key={n}>{n}</option>)}</optgroup>)}</select>
          </label>
          <label className="field"><span>Date and time</span><input name="starts_at" type="datetime-local" required /></label>
          <div className="pair">
            <label className="field"><span>Seats</span><input name="capacity" type="number" min={4} max={64} defaultValue={16} /></label>
            <label className="field"><span>Price ($)</span><input name="price" type="number" min={0} step="1" defaultValue={45} /></label>
          </div>
          <button className="button">Add dinner</button>
        </form>
      </section>
    </>
  );
}

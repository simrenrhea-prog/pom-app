import Link from "next/link";
import { createDinner } from "../actions";
import { DinnerFields } from "@/components/DinnerFields";
import { all, type Dinner } from "@/lib/db";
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
          <DinnerFields />
          <button className="button">Add dinner</button>
        </form>
      </section>
    </>
  );
}

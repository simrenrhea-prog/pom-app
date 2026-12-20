import Link from "next/link";
import { all, type Dinner } from "@/lib/db";
import { dateParts, firstName, formatPrice } from "@/lib/format";
import { requireMember } from "@/lib/session";

type Row = Dinner & { taken: number; booked: number; answered: number };

function DinnerRow({ d, flag }: { d: Row; flag: string }) {
  const when = dateParts(d.starts_at);
  return (
    <li>
      <Link href={`/dinners/${d.id}`} className="row">
        <span className="date"><b>{when.day}</b><i>{when.month}</i></span>
        <span>
          <span className="kicker">{when.weekday} · {when.time} · {d.neighborhood}</span>
          <h3>{d.title}</h3>
          {d.theme ? <em>{d.theme}</em> : null}
        </span>
        <span className="row-side"><span className="flag">{flag}</span>{formatPrice(d.price_cents)}</span>
        <span className="arrow" aria-hidden="true">→</span>
      </Link>
    </li>
  );
}

export default async function Home() {
  const member = await requireMember();
  const dinners = all<Row>(
    `SELECT d.*,
       (SELECT COUNT(*) FROM bookings b WHERE b.dinner_id = d.id) AS taken,
       EXISTS (SELECT 1 FROM bookings b WHERE b.dinner_id = d.id AND b.member_id = ?) AS booked,
       EXISTS (SELECT 1 FROM see_again_done s WHERE s.dinner_id = d.id AND s.member_id = ?) AS answered
     FROM dinners d ORDER BY d.starts_at`,
    member.id, member.id,
  );
  const mine = dinners.filter((d) => d.status === "open" && d.booked);
  const open = dinners.filter((d) => d.status === "open" && !d.booked);
  const toAnswer = dinners.filter((d) => d.status === "completed" && d.booked && !d.answered);

  return (
    <>
      <p className="eyebrow">The dinners</p>
      <h1>Welcome back, <em>{firstName(member.name)}</em></h1>

      {toAnswer.length > 0 ? (
        <section>
          <h2>Who would you see again?</h2>
          <ul className="rows">{toAnswer.map((d) => <DinnerRow key={d.id} d={d} flag="Awaiting your answer" />)}</ul>
        </section>
      ) : null}

      {mine.length > 0 ? (
        <section>
          <h2>Your dinners</h2>
          <ul className="rows">{mine.map((d) => <DinnerRow key={d.id} d={d} flag="You’re booked" />)}</ul>
        </section>
      ) : null}

      <section>
        <h2>Coming up</h2>
        {open.length > 0
          ? <ul className="rows">{open.map((d) => <DinnerRow key={d.id} d={d} flag={d.taken >= d.capacity ? "Full" : `${d.capacity - d.taken} seats left`} />)}</ul>
          : <p className="empty">The next dinner hasn’t been announced yet. We hold one a month.</p>}
      </section>
    </>
  );
}

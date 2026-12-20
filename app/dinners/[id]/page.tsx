import Link from "next/link";
import { notFound } from "next/navigation";
import { book, cancelBooking, saveSeeAgain } from "../../actions";
import { FacetTags } from "@/components/FacetFields";
import { all, facetsOf, guestsOf, one, profilesOf, type Dinner } from "@/lib/db";
import { firstName, formatPrice, formatWhen } from "@/lib/format";
import { commonGround, sharedFacets } from "@/lib/matching";
import { requireMember } from "@/lib/session";

export default async function DinnerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const member = await requireMember();
  const { id } = await params;
  const { saved } = await searchParams;
  const dinner = one<Dinner>("SELECT * FROM dinners WHERE id = ?", Number(id));
  if (!dinner) notFound();

  const guests = guestsOf(dinner.id);
  const me = guests.find((g) => g.id === member.id);
  const seatsLeft = dinner.capacity - guests.length;
  // Once seated, "the table" is your table; before that it's everyone who has booked.
  const table = me ? guests.filter((g) => g.id !== member.id && g.table_no === me.table_no) : [];
  const myProfile = { id: member.id, facets: facetsOf(member.id) };
  const ground = me ? commonGround(myProfile, profilesOf(table.map((g) => g.id))) : [];
  const picks = new Set(
    all<{ to_member: number }>("SELECT to_member FROM see_again WHERE dinner_id = ? AND from_member = ?", dinner.id, member.id).map((r) => r.to_member),
  );
  const mutual = new Set(
    all<{ from_member: number }>("SELECT from_member FROM see_again WHERE dinner_id = ? AND to_member = ?", dinner.id, member.id)
      .map((r) => r.from_member)
      .filter((other) => picks.has(other)),
  );

  return (
    <div className="article">
      <p className="eyebrow">{formatWhen(dinner.starts_at)}</p>
      <h1>{dinner.title}</h1>
      {dinner.theme ? <p className="lede">{dinner.theme}</p> : null}
      <figure className="plate">
        <picture>
          <source media="(max-width: 640px)" srcSet="/images/salon-narrow.jpg" width={960} height={719} />
          <img src="/images/salon-wide.jpg" width={1640} height={702} alt="A dimly lit room at night: small tables, empty chairs and slim lamps glowing in the dark." />
        </picture>
        <figcaption><span>In the spirit of the evening.</span><span>Photograph: Ivan Benets / Unsplash</span></figcaption>
      </figure>
      <dl className="specs">
        <div><dt>Where</dt><dd>{dinner.venue_url ? <a href={dinner.venue_url} target="_blank" rel="noopener noreferrer">{dinner.venue}</a> : dinner.venue}, {dinner.neighborhood}</dd></div>
        <div><dt>When</dt><dd>{formatWhen(dinner.starts_at)}</dd></div>
        {dinner.price_cents > 0 ? <div><dt>Price</dt><dd>{formatPrice(dinner.price_cents)}</dd></div> : null}
      </dl>
      {dinner.details ? <p className="details">{dinner.details}</p> : null}

      {dinner.status === "open" ? (
        <section>
          {me ? (
            <>
              <p className="notice" role="status">You’re booked{me.table_no ? `, at table ${me.table_no}` : ""}. {dinner.price_cents === 0 ? "There’s no charge to attend." : "Payment isn’t connected yet, so nothing has been charged."}</p>
              <h2>Your common ground</h2>
              {ground.length > 0 ? (
                <ul className="ground">
                  {ground.map(({ facet, count }) => (
                    <li key={`${facet.kind}:${facet.value}`}><strong>{facet.value}</strong><span>shared with {count} {count === 1 ? "guest" : "guests"}</span></li>
                  ))}
                </ul>
              ) : <p className="empty">We’ll show what you share with the table as more guests book.</p>}
              <form action={cancelBooking}><input type="hidden" name="dinner" value={dinner.id} /><button className="button ghost">Cancel my seat</button></form>
            </>
          ) : seatsLeft > 0 ? (
            <form action={book}><input type="hidden" name="dinner" value={dinner.id} /><button className="button">{dinner.price_cents === 0 ? "Save me a seat" : "Book a seat"}</button></form>
          ) : <p className="notice">This salon is full.</p>}
        </section>
      ) : me ? (
        <section>
          <h2>Who would you see again?</h2>
          <p className="hint">This is private. Someone only finds out if they choose you too.</p>
          {saved ? <p className="notice" role="status">Saved. {mutual.size > 0 ? `You have ${mutual.size} mutual ${mutual.size === 1 ? "match" : "matches"}.` : "We’ll let you know when a choice is mutual."}</p> : null}
          <form action={saveSeeAgain} className="form">
            <input type="hidden" name="dinner" value={dinner.id} />
            <ul className="people">
              {table.map((g) => {
                const theirs = facetsOf(g.id);
                return (
                  <li key={g.id}>
                    <label className="person">
                      <input type="checkbox" name="pick" value={g.id} defaultChecked={picks.has(g.id)} />
                      <span>
                        <strong>{firstName(g.name)}</strong>
                        {mutual.has(g.id) ? <em className="mutual">Mutual</em> : null}
                        <FacetTags facets={theirs} highlight={sharedFacets({ id: g.id, facets: theirs }, myProfile)} />
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <button className="button">Save my choices</button>
          </form>
          {mutual.size > 0 ? <p><Link href="/connections">See your circle</Link></p> : null}
        </section>
      ) : <p className="notice">This salon has already happened.</p>}
    </div>
  );
}

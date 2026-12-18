import Link from "next/link";
import { FacetTags } from "@/components/FacetFields";
import { circleOf, facetsOf } from "@/lib/db";
import { firstName } from "@/lib/format";
import { sharedFacets } from "@/lib/matching";
import { requireMember } from "@/lib/session";

export default async function Connections() {
  const member = await requireMember();
  const circle = circleOf(member.id);
  const mine = { id: member.id, facets: facetsOf(member.id) };
  return (
    <>
      <p className="eyebrow">Your circle</p>
      <h1>People who’d see you again, too</h1>
      {circle.length === 0 ? (
        <p className="empty">No mutual matches yet. After each dinner, tell us who you’d see again. <Link href="/home">Back to dinners</Link></p>
      ) : (
        <ul className="cards">
          {circle.map((person) => {
            const theirs = facetsOf(person.id);
            return (
              <li key={person.id} className="card">
                <h3>{firstName(person.name)}</h3>
                <p>{person.about}</p>
                <p className="meta">{person.neighborhood} · <a href={`mailto:${person.email}`}>{person.email}</a></p>
                <FacetTags facets={theirs} highlight={sharedFacets({ id: person.id, facets: theirs }, mine)} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

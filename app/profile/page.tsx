import { updateProfile } from "../actions";
import { FacetFields } from "@/components/FacetFields";
import { all, facetsOf } from "@/lib/db";
import { requireMember } from "@/lib/session";

export default async function Profile({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const member = await requireMember();
  const { saved, error } = await searchParams;
  const evenings = all<{ day: string }>("SELECT day FROM member_evenings WHERE member_id = ?", member.id).map((r) => r.day);
  return (
    <div className="narrow">
      <p className="eyebrow">Profile</p>
      <h1>{member.name}</h1>
      <p className="lede">{member.email}</p>
      {saved ? <p className="notice" role="status">Saved.</p> : null}
      {error ? <p className="notice error" role="alert">Choose a neighborhood and at least one practice.</p> : null}
      <form action={updateProfile} className="form">
        <FacetFields facets={facetsOf(member.id)} evenings={evenings} neighborhood={member.neighborhood} about={member.about} />
        <button className="button">Save changes</button>
      </form>
    </div>
  );
}

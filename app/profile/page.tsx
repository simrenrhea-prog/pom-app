import { updateProfile } from "../actions";
import { FacetFields } from "@/components/FacetFields";
import { facetsOf } from "@/lib/db";
import { requireMember } from "@/lib/session";

export default async function Profile({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const member = await requireMember();
  const { saved, error } = await searchParams;
  return (
    <div className="narrow">
      <p className="eyebrow">Profile</p>
      <h1>{member.name}</h1>
      <p className="lede">{member.email}</p>
      {saved ? <p className="notice" role="status">Saved.</p> : null}
      {error ? <p className="notice error" role="alert">Choose a neighborhood and at least one thing you’re curious about.</p> : null}
      <form action={updateProfile} className="form">
        <FacetFields facets={facetsOf(member.id)} neighborhood={member.neighborhood} about={member.about} />
        <button className="button">Save changes</button>
      </form>
    </div>
  );
}

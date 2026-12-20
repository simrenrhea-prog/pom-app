import { redirect } from "next/navigation";
import { join } from "../actions";
import { FacetFields } from "@/components/FacetFields";
import { currentMember } from "@/lib/session";

const ERRORS: Record<string, string> = {
  details: "Please add your name, a valid email and your neighborhood.",
  curious: "Choose at least one thing you’re curious about, so we can seat you well.",
  mail: "We couldn’t send the confirmation email just now. Please try again in a few minutes.",
};

export default async function Join({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentMember()) redirect("/home");
  const { error } = await searchParams;
  return (
    <div className="narrow">
      <p className="eyebrow">Join</p>
      <h1>Come <em>curious</em></h1>
      <p className="lede">Tell us what you’re curious about and we’ll seat you with people who wonder about the same things. Guests at your table see your first name and what you chose. Your email is shared only with mutual matches.</p>
      {error && ERRORS[error] ? <p className="notice error" role="alert">{ERRORS[error]}</p> : null}
      <form action={join} className="form">
        <label className="field"><span>Name</span><input name="name" required maxLength={80} autoComplete="name" /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
        <FacetFields />
        <button className="button">Continue</button>
        <p className="hint">We’ll email you a link to confirm your address.</p>
      </form>
    </div>
  );
}

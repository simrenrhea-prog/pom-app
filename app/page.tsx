import Link from "next/link";
import { redirect } from "next/navigation";
import { currentMember } from "@/lib/session";

export default async function Landing() {
  if (await currentMember()) redirect("/home");
  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">Dinners for the multifaceted</p>
          <h1>You can’t plan <em>magic.</em></h1>
          <p className="lede">
            You can raise the odds. Small tables for people with an inner life and an outer career, seated by what they
            have in common.
          </p>
          <div className="actions">
            <Link href="/join" className="button">Request a seat</Link>
            <Link href="/signin" className="button ghost">Sign in</Link>
          </div>
        </div>
        <svg viewBox="0 0 420 340" aria-hidden="true">
          <path d="M210 43.5 A140 140 0 0 1 210 296.5 A140 140 0 0 1 210 43.5 Z" fill="#111" fillOpacity="0.07" />
          <circle cx="150" cy="170" r="140" fill="none" stroke="#111" strokeWidth="1" />
          <circle cx="270" cy="170" r="140" fill="none" stroke="#111" strokeWidth="1" />
        </svg>
      </div>
      <ol className="steps">
        <li><h3>Your facets</h3><p>Your practice, your world and what you love. Two minutes, once.</p></li>
        <li><h3>Your table</h3><p>Six to eight people nearby who share your particular combination.</p></li>
        <li><h3>Your circle</h3><p>Say privately who you’d see again. Only mutual choices connect.</p></li>
      </ol>
    </>
  );
}

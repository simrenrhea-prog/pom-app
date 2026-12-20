import Link from "next/link";
import { redirect } from "next/navigation";
import { one, type Dinner } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { currentMember } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Landing() {
  if (await currentMember()) redirect("/home");
  const next = one<Dinner>("SELECT * FROM dinners WHERE status = 'open' AND starts_at > ? ORDER BY starts_at LIMIT 1", new Date().toISOString());
  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">A monthly dinner series · New York</p>
          <h1>The probability of <em>magic.</em></h1>
          <p className="lede">Curious minds. Unexpected conversations.</p>
          <div className="actions">
            <Link href="/join" className="button">Request a seat</Link>
            <Link href="/about" className="button ghost">About us</Link>
          </div>
        </div>
        <svg viewBox="0 0 420 340" aria-hidden="true">
          <path d="M210 43.5 A140 140 0 0 1 210 296.5 A140 140 0 0 1 210 43.5 Z" fill="#111" fillOpacity="0.07" />
          <circle cx="150" cy="170" r="140" fill="none" stroke="#111" strokeWidth="1" />
          <circle cx="270" cy="170" r="140" fill="none" stroke="#111" strokeWidth="1" />
        </svg>
      </div>

      {next ? (
        <Link href="/join" className="next">
          <span className="kicker">The next dinner · {formatWhen(next.starts_at)} · {next.neighborhood}</span>
          <h2>{next.title}</h2>
          {next.theme ? <em>{next.theme}</em> : null}
        </Link>
      ) : null}
    </>
  );
}

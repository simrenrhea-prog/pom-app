import Link from "next/link";
import { redirect } from "next/navigation";
import { one, type Dinner } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { currentMember } from "@/lib/session";

export const dynamic = "force-dynamic";

const TOPICS = ["Manifestation", "Synchronicity", "Intuition", "Consciousness", "The subconscious mind", "The nature of reality", "The unexplained"];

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
            <Link href="/signin" className="button ghost">Sign in</Link>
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

      <section className="story">
        <p className="lede">
          Ever find yourself wondering if there’s more to life than meets the eye? Have you experienced a coincidence that
          felt almost impossible, questioned how manifestation works, or found yourself fascinated by consciousness,
          intuition and the unexplained?
        </p>
        <p className="lede"><em>We have, too.</em></p>
        <div className="prose">
          <p>
            Probability of Magic is a monthly dinner for like-minded, curious people, and a place to explore some of life’s
            more interesting questions.
          </p>
          <p>
            Each dinner focuses on a different topic, creating space for thought-provoking conversations, shared
            experiences, new perspectives and a little healthy debate.
          </p>
          <p>
            One evening might explore the science of manifestation and the power of the subconscious mind. Another might
            tackle synchronicity, intuition, consciousness, the nature of reality or the seemingly improbable things that
            happen to us.
          </p>
          <p>
            We’ll also occasionally bring in guest speakers, try guided meditations and explore experiences that invite us
            to look at the world a little differently.
          </p>
        </div>
        <ul className="topics">{TOPICS.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <ol className="steps">
        <li><h3>No beliefs required</h3><p>No particular beliefs, spiritual background or experience needed. You don’t have to have all the answers. In fact, questions are encouraged.</p></li>
        <li><h3>The space between</h3><p>We’re interested in the space between what we know, what we believe and what we haven’t quite figured out yet.</p></li>
        <li><h3>The improbable</h3><p>Because sometimes the most interesting part of life is discovering just how improbable the improbable can be.</p></li>
      </ol>

      <div className="closing">
        <h2>Come curious. <em>Leave with something to think about.</em></h2>
        <Link href="/join" className="button">Request a seat</Link>
      </div>
    </>
  );
}

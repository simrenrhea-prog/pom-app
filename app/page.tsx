import Link from "next/link";
import { redirect } from "next/navigation";
import { one, type Dinner } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { currentMember } from "@/lib/session";

export const dynamic = "force-dynamic";

const SUBJECTS = [
  "Synchronicity and coincidence",
  "Consciousness and the subconscious mind",
  "Psychology and human behavior",
  "Intuition and perception",
  "Manifestation, and the science behind it",
  "The nature of reality",
  "Philosophy, science and the unexplained",
  "Extraordinary human experiences",
];

const QUESTIONS: [string, string][] = [
  ["How do I get a seat?", "Request one. Tell us what you’re curious about, confirm your email, and save your place at the next salon. Seats are limited by the size of the room."],
  ["What does it cost?", "There is no ticket. You order what you like from the menu, or come for a drink and the conversation."],
  ["Do I need to believe in anything?", "No. Skeptics and believers sit at the same table. The only thing we ask you to leave at the door is certainty."],
  ["Can I come on my own?", "Yes. You are seated with people who share your curiosities, so the conversation has somewhere to start."],
];

export default async function Landing() {
  if (await currentMember()) redirect("/home");
  const next = one<Dinner>("SELECT * FROM dinners WHERE status = 'open' AND starts_at > ? ORDER BY starts_at LIMIT 1", new Date().toISOString());
  return (
    <>
      <div className="hero">
        <div>
          <p className="eyebrow">A society for the endlessly curious</p>
          <h1>The probability of <em>magic.</em></h1>
          <p className="lede">Curious minds. Unexpected conversations.</p>
          <p className="where">Monthly salons in New York.</p>
          <div className="actions">
            <Link href="/join" className="button">Request a seat</Link>
            <a href="#evening" className="text-link">How the evening works</a>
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
          <span className="kicker">The next salon · {formatWhen(next.starts_at)} · {next.venue}, {next.neighborhood}</span>
          <h2>{next.title}</h2>
          <span className="text-link">Request a seat</span>
        </Link>
      ) : null}

      <section className="split">
        <p className="eyebrow">The premise</p>
        <div>
          <h2 className="statement">Some questions are too interesting for small talk.</h2>
          <p className="lede">
            Why does a coincidence feel like it means something? Where does a hunch come from? How much of what we call
            reality is perception?
          </p>
          <p className="body">
            Each month we hold a salon: a dinner in New York for people who would rather spend an evening on questions
            like these than on what everyone does for a living. We don’t promise answers. We promise a good table and
            the right kind of disagreement.
          </p>
        </div>
      </section>

      <section className="split" id="evening">
        <p className="eyebrow">The evening</p>
        <ol className="steps">
          <li><h3>One question</h3><p>Each salon takes a single subject and stays with it. Now and then a guest speaker or a guided experience opens the evening.</p></li>
          <li><h3>One table</h3><p>Six to eight people, seated by what they are curious about. Conversation, not networking. Nobody asks for your card.</p></li>
          <li><h3>No conclusions</h3><p>Ideas are exchanged and challenged, and nothing has to be settled by dessert.</p></li>
        </ol>
      </section>

      <section className="split">
        <p className="eyebrow">On the table</p>
        <ol className="index">{SUBJECTS.map((s) => <li key={s}>{s}</li>)}</ol>
      </section>

      <section className="split">
        <div className="label">
          <p className="eyebrow">The people</p>
          <svg className="venn-small" viewBox="0 0 420 340" aria-hidden="true">
            <path d="M210 43.5 A140 140 0 0 1 210 296.5 A140 140 0 0 1 210 43.5 Z" fill="#111" fillOpacity="0.07" />
            <circle cx="150" cy="170" r="140" fill="none" stroke="#111" strokeWidth="2" />
            <circle cx="270" cy="170" r="140" fill="none" stroke="#111" strokeWidth="2" />
          </svg>
        </div>
        <div>
          <h2 className="statement">The people make the magic.</h2>
          <p className="body">
            A question is only as interesting as the people around it. Each salon brings together different disciplines,
            backgrounds and ways of seeing the world. Scientists alongside artists. Entrepreneurs alongside philosophers.
            Skeptics alongside the simply curious.
          </p>
          <p className="body">The unexpected connections are where the magic happens.</p>
          <p className="lede">For the curious, not the convinced.</p>
        </div>
      </section>

      <section className="split">
        <p className="eyebrow">Questions</p>
        <div className="faq">
          {QUESTIONS.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <div className="closing">
        <h2>Come curious. <em>Leave with something to think about.</em></h2>
        <Link href="/join" className="button">Request a seat</Link>
      </div>
    </>
  );
}

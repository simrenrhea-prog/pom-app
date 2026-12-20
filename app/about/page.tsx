import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About · Probability of Magic" };

export default function About() {
  return (
    <>
      <p className="eyebrow">About</p>
      <div className="story">
        <h1 className="statement">There is a kind of conversation most of us rarely get to have.</h1>
        <p className="lede">
          The one about the coincidence you still can’t explain. About where intuition comes from, what the mind does
          without telling us, and whether the improbable is as improbable as it looks.
        </p>
        <p className="lede"><em>We wanted a table for it.</em></p>
        <div className="prose">
          <p>
            Probability of Magic is a society for the endlessly curious, which meets once a month over dinner in New
            York. Each salon takes one subject, from
            synchronicity and consciousness to psychology, perception and the nature of reality, and gives it the time
            a good question deserves.
          </p>
          <p>
            It is not a retreat, a class or a networking event. Nobody is selling a method. We are interested in the
            space between what we know, what we believe and what we haven’t quite figured out yet, and we are
            comfortable staying there for the length of a dinner.
          </p>
          <p>
            Guests are seated by what they are curious about, so the person next to you has probably been wondering
            about the same thing. Occasionally a guest speaker or a guided experience opens the evening. The rest is
            conversation, new perspectives and a little healthy debate.
          </p>
          <p>
            No particular beliefs, background or experience required. You don’t have to have all the answers. In fact,
            questions are encouraged.
          </p>
        </div>
      </div>

      <section className="split">
        <div className="label">
          <p className="eyebrow">Why the name</p>
          <figure className="plate aside">
            <img src="/images/about-name.jpg" width={800} height={1200} loading="lazy" alt="A ribbed wine glass on a pale surface in low sun, casting two oval pools of light beside it." />
            <figcaption><span>Photograph: Mélyna Côté / Unsplash</span></figcaption>
          </figure>
        </div>
        <div>
          <h2 className="statement">You can’t plan magic. <em>You can raise the odds.</em></h2>
          <p className="body">
            Put the right people at one table with one good question, and the improbable conversation becomes a little
            more likely. That is the whole idea. The salons are where it starts.
          </p>
        </div>
      </section>

      <div className="closing">
        <h2>Come curious. <em>Leave with something to think about.</em></h2>
        <Link href="/join" className="button">Request a seat</Link>
      </div>
    </>
  );
}

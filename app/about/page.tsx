import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About us · Probability of Magic" };

const TOPICS = ["Manifestation", "Synchronicity", "Intuition", "Consciousness", "The subconscious mind", "The nature of reality", "The unexplained"];

export default function About() {
  return (
    <>
      <p className="eyebrow">About us</p>
      <div className="story">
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
      </div>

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

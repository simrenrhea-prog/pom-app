import Link from "next/link";

export default function CheckEmail() {
  return (
    <div className="narrow">
      <p className="eyebrow">One more step</p>
      <h1>Check your email</h1>
      <p className="lede">If that address can be used here, a link is on its way. It works once and expires in 20 minutes.</p>
      <p className="hint">Nothing after a few minutes? Check your spam folder, or <Link href="/signin">ask for another link</Link>. New here? <Link href="/join">Request a seat first</Link>.</p>
    </div>
  );
}

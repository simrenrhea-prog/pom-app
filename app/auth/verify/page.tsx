import type { Metadata } from "next";
import Link from "next/link";
import { completeSignIn } from "../../actions";
import { peekToken } from "@/lib/auth";

export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

// The link only opens this page. Signing in takes the button press, so mail scanners
// that open links ahead of the reader don't use the link up.
export default async function Verify({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const found = token ? peekToken(token) : undefined;
  if (!found) {
    return (
      <div className="narrow">
        <p className="eyebrow">Sign in</p>
        <h1>This link has expired</h1>
        <p className="lede">Links work once and last 20 minutes. <Link href="/signin">Ask for a new one.</Link></p>
      </div>
    );
  }
  return (
    <div className="narrow">
      <p className="eyebrow">{found.payload ? "Welcome" : "Welcome back"}</p>
      <h1>{found.payload ? "Confirm your email" : "Sign in"}</h1>
      <p className="lede">{found.email}</p>
      <form action={completeSignIn} className="form">
        <input type="hidden" name="token" value={token} />
        <button className="button">{found.payload ? "Create my profile" : "Continue"}</button>
      </form>
    </div>
  );
}

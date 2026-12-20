import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "../actions";
import { mailMode } from "@/lib/mail";
import { currentMember } from "@/lib/session";

const ERRORS: Record<string, string> = {
  email: "Please enter a valid email address.",
  expired: "That link has expired or was already used. Ask for a new one below.",
  mail: "We couldn’t send the email just now. Please try again in a few minutes.",
};

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentMember()) redirect("/home");
  const { error } = await searchParams;
  return (
    <div className="narrow">
      <p className="eyebrow">Welcome back</p>
      <h1>Sign in</h1>
      <p className="lede">Enter your email and we’ll send you a link. There is no password.</p>
      {error && ERRORS[error] ? <p className="notice error" role="alert">{ERRORS[error]}</p> : null}
      <form action={signIn} className="form">
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
        <button className="button">Email me a link</button>
      </form>
      <p className="hint">New here? <Link href="/join">Request a seat instead.</Link></p>
      {mailMode() === "console" ? (
        <p className="hint">Development mode: no email is sent. The link is printed in the terminal running the app.</p>
      ) : null}
    </div>
  );
}

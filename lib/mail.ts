import { headers } from "next/headers";

/**
 * How sign-in links are delivered.
 * - "resend": sent by email through Resend (RESEND_API_KEY and MAIL_FROM are set).
 * - "console": printed to the server log. The default in development; in production only with POM_MAIL_TRANSPORT=console.
 * - "off": production with no mail settings. Sign-in is refused rather than left open.
 */
export function mailMode(): "resend" | "console" | "off" {
  if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) return "resend";
  if (process.env.NODE_ENV !== "production" || process.env.POM_MAIL_TRANSPORT === "console") return "console";
  return "off";
}

/**
 * The public address that emailed links point to. In production it must come from settings,
 * never from the request, or a forged Host header could aim a member's link at another site.
 */
export async function baseUrl(): Promise<string | undefined> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  if (process.env.RAILWAY_PUBLIC_DOMAIN) return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  if (process.env.NODE_ENV === "production") return undefined;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;
}

export async function sendSignInLink(email: string, link: string, isNew: boolean): Promise<boolean> {
  const subject = isNew ? "Confirm your email for Probability of Magic" : "Your sign-in link for Probability of Magic";
  const lead = isNew ? "Confirm your email to create your profile:" : "Use this link to sign in:";
  const tail = "The link works once and expires in 20 minutes. If you didn't ask for it, you can ignore this email.";

  if (mailMode() === "console") {
    console.log(`\n[mail] To: ${email}\n[mail] ${subject}\n[mail] ${link}\n`);
    return true;
  }
  if (mailMode() === "off") return false;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM,
        to: [email],
        subject,
        text: `${lead}\n\n${link}\n\n${tail}`,
        html: `<p>${lead}</p><p><a href="${link}">${isNew ? "Confirm my email" : "Sign in"}</a></p><p>${tail}</p>`,
      }),
    });
    if (!res.ok) console.error(`[mail] Resend refused the message: ${res.status} ${await res.text()}`);
    return res.ok;
  } catch (err) {
    console.error("[mail] Could not reach Resend:", err);
    return false;
  }
}

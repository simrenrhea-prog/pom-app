import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "./actions";
import { currentMember } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Probability of Magic",
  description: "A monthly dinner series in New York for curious minds. Each dinner explores a different question: manifestation, synchronicity, intuition, consciousness and the unexplained.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const member = await currentMember();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600&family=Jost:wght@400;500&display=swap" />
      </head>
      <body>
        <header className="nav">
          <Link href={member ? "/home" : "/"} className="brand">Probability <em>of</em> Magic</Link>
          <nav>
            {member ? (
              <>
                <Link href="/home">Dinners</Link>
                <Link href="/about">About</Link>
                <Link href="/connections">Your circle</Link>
                <Link href="/profile">Profile</Link>
                {member.is_host ? <Link href="/host">Host</Link> : null}
                <form action={signOut}><button className="link">Sign out</button></form>
              </>
            ) : (
              <>
                <Link href="/about">About</Link>
                <Link href="/signin">Sign in</Link>
                <Link href="/join" className="button small">Join</Link>
              </>
            )}
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

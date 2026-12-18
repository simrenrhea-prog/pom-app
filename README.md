# Probability of Magic

A first working version of the PoM web app: member profiles built from facets, dinners with booking,
overlap-based seating for hosts, and the private "see again" loop that forms each member's circle.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Requires Node 24 or newer.

In development the database is a local SQLite file at `data/pom.db`, created with fictional members and
dinners on first run. Delete the `data` folder to reset it.

Sign-in is by emailed link. In development no email is sent: the link is printed in the terminal running
the app. Demo accounts: `maya@example.com` (member with a past dinner to answer), `hannah@example.com` (host).

## Deploy it

The app keeps its data in one SQLite file, so it needs a host with a persistent disk: Railway, Render or
Fly.io. The included `Dockerfile` works on all three. Hosts with no disk (Vercel, Netlify) would lose the data.

1. Push this repository to GitHub and create a service from it on the host.
2. Add a persistent disk (Railway calls it a volume) mounted at `/data`.
3. Enter the settings listed in `.env.example` in the host's dashboard:
   - `APP_URL`: the public address, for example `https://app.yourdomain.com`.
   - `POM_SESSION_SECRET`: a long random string (`openssl rand -hex 32`).
   - `RESEND_API_KEY` and `MAIL_FROM`: from a [Resend](https://resend.com) account, after verifying your
     domain there. Without these, sign-in is refused in production.
   - `POM_HOST_EMAILS`: your own address, so you get the host pages after you join.
4. Deploy, then open `/healthz` on the host's address. It should say `ok`.
5. Add your domain in the host's custom-domain setting and create the DNS records it shows you.

A production database starts empty: no demo members or dinners. Join with your host address, then create
the first dinner from the Host page.

Before opening to members, replace the placeholder neighborhoods in `lib/facets.ts` with your city's.

## Where things are

- `lib/matching.ts`: overlap scoring and the table-seating algorithm.
- `lib/db.ts`: schema, queries and demo data.
- `lib/auth.ts`, `lib/mail.ts`, `lib/session.ts`: sign-in links, email delivery and the session cookie.
- `lib/facets.ts`: the facet lists, evenings and neighborhoods. Edit these to fit your city.
- `app/actions.ts`: everything that changes data (join, book, see again, host actions).
- `app/`: the pages.

## Not built yet

- Payments. Booking reserves a seat and charges nothing.
- Backups of the database file. Set these up on the host's disk.
- Email or text notifications beyond the sign-in link, and matched meetups beyond dinners.

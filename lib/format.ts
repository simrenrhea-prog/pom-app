export const firstName = (name: string) => name.split(" ")[0];

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function formatPrice(cents: number) {
  return cents === 0 ? "No charge to attend" : `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/** Date pieces for the editorial dinner rows. */
export function dateParts(iso: string) {
  const d = new Date(iso);
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", options).format(d);
  return { day: part({ day: "numeric" }), month: part({ month: "short" }), weekday: part({ weekday: "long" }), time: part({ hour: "numeric", minute: "2-digit" }) };
}

/** An ISO time as the value of a datetime-local input, in the server's time zone (the one the form is read in). */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

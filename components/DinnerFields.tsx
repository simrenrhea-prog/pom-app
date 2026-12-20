import type { Dinner } from "@/lib/db";
import { NEIGHBORHOOD_GROUPS } from "@/lib/facets";
import { toLocalInput } from "@/lib/format";

/** The dinner fields shared by "Add a dinner" and "Edit this dinner". */
export function DinnerFields({ dinner }: { dinner?: Dinner }) {
  return (
    <>
      <label className="field"><span>Title</span><input name="title" required maxLength={80} defaultValue={dinner?.title} /></label>
      <label className="field"><span>Venue</span><input name="venue" required maxLength={80} defaultValue={dinner?.venue} /></label>
      <label className="field"><span>Venue link</span><input name="venue_url" type="url" maxLength={300} defaultValue={dinner?.venue_url} placeholder="https://" /></label>
      <label className="field"><span>Neighborhood</span>
        <select name="neighborhood" required defaultValue={dinner?.neighborhood ?? ""}><option value="" disabled>Choose one</option>{NEIGHBORHOOD_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.options.map((n) => <option key={n}>{n}</option>)}</optgroup>)}</select>
      </label>
      <label className="field"><span>Date and time</span><input name="starts_at" type="datetime-local" required defaultValue={dinner ? toLocalInput(dinner.starts_at) : undefined} /></label>
      <label className="field"><span>Good to know</span><textarea name="details" rows={3} maxLength={400} defaultValue={dinner?.details} placeholder="For example: order what you like, or come for the drinks and conversation." /></label>
      <label className="field"><span>Guest limit</span><input name="capacity" type="number" min={4} max={64} defaultValue={dinner?.capacity ?? 24} /></label>
      <p className="hint">Only you see this number. When it’s reached, the dinner shows as full.</p>
    </>
  );
}

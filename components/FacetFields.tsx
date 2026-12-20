import { FACETS, FACET_KINDS, NEIGHBORHOOD_GROUPS, type Facet } from "@/lib/facets";

type Props = { facets?: Facet[]; neighborhood?: string; about?: string };

/** The shared profile fields used by both the join form and the profile editor. */
export function FacetFields({ facets = [], neighborhood = "", about = "" }: Props) {
  const has = (kind: string, value: string) => facets.some((f) => f.kind === kind && f.value === value);
  return (
    <>
      {FACET_KINDS.map((kind) => (
        <fieldset key={kind}>
          <legend>{FACETS[kind].label}</legend>
          <p className="hint">{FACETS[kind].hint}</p>
          <div className="chips">
            {[...FACETS[kind].options, ...facets.filter((f) => f.kind === kind && !(FACETS[kind].options as readonly string[]).includes(f.value)).map((f) => f.value)].map((value) => (
              <label key={value} className="chip">
                <input type="checkbox" name={kind} value={value} defaultChecked={has(kind, value)} />
                <span>{value}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="field">
        <span>Neighborhood</span>
        <select name="neighborhood" defaultValue={neighborhood} required>
          <option value="" disabled>Choose one</option>
          {NEIGHBORHOOD_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.options.map((n) => <option key={n}>{n}</option>)}</optgroup>)}
        </select>
      </label>
      <label className="field">
        <span>In your own words</span>
        <textarea name="about" rows={3} maxLength={400} defaultValue={about} placeholder="A question you keep coming back to, or a coincidence you can’t explain." />
      </label>
    </>
  );
}

export function FacetTags({ facets, highlight }: { facets: Facet[]; highlight?: Facet[] }) {
  const lit = new Set((highlight ?? []).map((f) => `${f.kind}:${f.value}`));
  return (
    <ul className="tags">
      {facets.map((f) => (
        <li key={`${f.kind}:${f.value}`} className={lit.has(`${f.kind}:${f.value}`) ? "tag tag-shared" : "tag"}>{f.value}</li>
      ))}
    </ul>
  );
}

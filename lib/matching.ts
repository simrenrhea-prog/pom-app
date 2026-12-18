import type { Facet, FacetKind } from "./facets";

export type Profile = { id: number; facets: Facet[] };

// A shared practice or interest counts for more than a shared profession:
// the idea is people from different worlds who share an inner life.
const WEIGHT: Record<FacetKind, number> = { practice: 2, interest: 2, world: 1 };
const ALREADY_MET_PENALTY = 4;

export function sharedFacets(a: Profile, b: Profile): Facet[] {
  const theirs = new Set(b.facets.map((f) => `${f.kind}:${f.value}`));
  return a.facets.filter((f) => theirs.has(`${f.kind}:${f.value}`));
}

export function overlapScore(a: Profile, b: Profile): number {
  return sharedFacets(a, b).reduce((sum, f) => sum + WEIGHT[f.kind], 0);
}

export const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/**
 * Split guests into balanced tables so that people who overlap sit together.
 * Greedy: seed each table, then keep placing whichever guest fits a table best.
 * `met` holds pairKey()s of guests who have already shared a table.
 */
export function proposeTables(guests: Profile[], met: Set<string>, tableSize = 8): number[][] {
  const n = guests.length;
  if (n === 0) return [];
  const tableCount = Math.ceil(n / tableSize);
  const capacity = Array.from({ length: tableCount }, (_, i) => Math.floor(n / tableCount) + (i < n % tableCount ? 1 : 0));

  const score = (i: number, j: number) =>
    overlapScore(guests[i], guests[j]) - (met.has(pairKey(guests[i].id, guests[j].id)) ? ALREADY_MET_PENALTY : 0);

  const unseated = new Set(guests.map((_, i) => i));
  const tables: number[][] = [];

  // Seeds: the best-connected guest first, then whoever fits least with the seeds so far.
  for (let t = 0; t < tableCount; t++) {
    let pick = -1;
    let best = -Infinity;
    for (const i of unseated) {
      const value =
        t === 0
          ? [...unseated].reduce((s, j) => (j === i ? s : s + score(i, j)), 0)
          : -tables.reduce((s, table) => s + score(i, table[0]), 0);
      if (value > best) [best, pick] = [value, i];
    }
    tables.push([pick]);
    unseated.delete(pick);
  }

  while (unseated.size > 0) {
    let bestGuest = -1;
    let bestTable = -1;
    let best = -Infinity;
    for (const i of unseated) {
      tables.forEach((table, t) => {
        if (table.length >= capacity[t]) return;
        const fit = table.reduce((s, j) => s + score(i, j), 0) / table.length;
        if (fit > best) [best, bestGuest, bestTable] = [fit, i, t];
      });
    }
    tables[bestTable].push(bestGuest);
    unseated.delete(bestGuest);
  }

  return tables.map((table) => table.map((i) => guests[i].id));
}

/** Facets one guest shares with the rest of a group, with how many others share each. */
export function commonGround(me: Profile, others: Profile[]): { facet: Facet; count: number }[] {
  return me.facets
    .map((facet) => ({
      facet,
      count: others.filter((o) => o.facets.some((f) => f.kind === facet.kind && f.value === facet.value)).length,
    }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
}

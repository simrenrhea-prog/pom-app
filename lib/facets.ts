// What a member says they're curious about. Tables are seated by what guests have in common here.
export const FACETS = {
  curious: {
    label: "What are you curious about?",
    hint: "Choose as many as you like. No beliefs or experience required.",
    options: [
      "Synchronicity", "Coincidence", "Consciousness", "The subconscious mind", "Psychology", "Human behavior",
      "Intuition", "Perception", "Manifestation", "The nature of reality", "Philosophy", "Science",
      "The unexplained", "Dreams", "Meditation",
    ],
  },
} as const;

export type FacetKind = keyof typeof FACETS;
export const FACET_KINDS = Object.keys(FACETS) as FacetKind[];
export const EVENINGS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

// New York, grouped by borough. Members pick the area they live in; dinners are listed by the same areas.
export const NEIGHBORHOOD_GROUPS = [
  {
    label: "Manhattan",
    options: [
      "Financial District", "Tribeca", "SoHo / Nolita", "Lower East Side", "East Village", "West Village", "Chelsea",
      "Flatiron / Gramercy", "Midtown", "Hell's Kitchen", "Upper West Side", "Upper East Side", "Harlem", "Washington Heights / Inwood",
    ],
  },
  {
    label: "Brooklyn",
    options: [
      "Williamsburg", "Greenpoint", "Bushwick", "Bed-Stuy", "Fort Greene / Clinton Hill", "Brooklyn Heights / DUMBO",
      "Cobble Hill / Carroll Gardens", "Park Slope", "Prospect Heights / Crown Heights", "Elsewhere in Brooklyn",
    ],
  },
  { label: "Queens", options: ["Astoria", "Long Island City", "Sunnyside / Woodside", "Jackson Heights", "Ridgewood", "Elsewhere in Queens"] },
  { label: "More of the city", options: ["The Bronx", "Staten Island", "Jersey City / Hoboken"] },
] as const;
export const NEIGHBORHOODS: readonly string[] = NEIGHBORHOOD_GROUPS.flatMap((g) => [...g.options]);

export type Facet = { kind: FacetKind; value: string };

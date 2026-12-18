// The three kinds of facet a member describes themselves with.
export const FACETS = {
  practice: {
    label: "Your practice",
    hint: "The constant facet: what your inner life looks like.",
    options: ["Meditation", "Yoga", "Breathwork", "Prayer", "Journaling", "Astrology", "Sound healing", "Time in nature"],
  },
  world: {
    label: "Your world",
    hint: "Where you spend your working life.",
    options: ["Design", "Fashion", "Technology", "Finance", "Medicine", "Law", "Education", "Arts", "Hospitality", "Founder"],
  },
  interest: {
    label: "Your interests",
    hint: "What you'd happily talk about for an evening.",
    options: ["Interior design", "Style", "Cooking", "Hiking", "Music", "Reading", "Art", "Travel", "Running", "Gardening", "Film", "Photography"],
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

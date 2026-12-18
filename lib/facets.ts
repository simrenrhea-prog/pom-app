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
export const NEIGHBORHOODS = ["Northside", "Old Town", "Riverside", "Midtown", "Eastgate"] as const;

export type Facet = { kind: FacetKind; value: string };

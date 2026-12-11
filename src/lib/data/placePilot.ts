/**
 * Place pages running the "trust" rules: sourced fees/campgrounds/in-park lodging on the place page, one stay length,
 * a cost box built only from stored facts, no unsourced scores or daily budget, membership wording for Harvest Hosts.
 * Extend the list to roll the rules out; every pilot behaviour reads this one gate.
 */
export const PLACE_TRUST_PILOT: readonly string[] = ["yellowstone"];
export const isTrustPilot = (slug: string): boolean => PLACE_TRUST_PILOT.includes(slug);

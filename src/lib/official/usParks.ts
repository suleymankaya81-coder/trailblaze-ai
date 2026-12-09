/**
 * The 61 US national-park slugs with a reviewed NPS mapping (official_place_map, source_id='nps',
 * reviewed=true), as seeded by drizzle/migrations/0035_official_data_tables.sql. This is the
 * "US park pages" scope for official-ui-1: the Official information section, the alerts block and
 * the snapshot/FAQ-audit tooling all use this same list, so they can never drift from each other.
 *
 * This list is a point-in-time copy of that migration's seed data, not a live read of
 * official_place_map (this task's sandbox cannot reach the database -- see
 * scripts/audits/official-ui-1/payload-shapes.md). If official_place_map gains or loses reviewed
 * US rows later, this file needs updating by hand; nothing here re-derives it automatically.
 *
 * smokies-merge-1: the reviewed NPS mapping for Great Smoky Mountains (external_id "grsm") now names
 * the canonical slug "great-smoky-mountains", not the retired duplicate
 * "great-smoky-mountains-national-park" -- this file is updated ahead of the actual
 * `UPDATE official_place_map SET place_slug = 'great-smoky-mountains' WHERE source_id = 'nps' AND
 * external_id = 'grsm'` (see scripts/audits/smokies-merge-1/report.md), which still needs to run
 * against the live database before this matches reality.
 */
export const US_PARK_SLUGS = [
  "acadia", "arches-national-park", "badlands-national-park", "big-bend-national-park",
  "biscayne-national-park", "black-canyon-of-the-gunnison", "bryce-canyon", "canyonlands-national-park",
  "capitol-reef-national-park", "carlsbad-caverns-national-park", "channel-islands-national-park",
  "congaree-national-park", "crater-lake-national-park", "cuyahoga-valley-national-park",
  "death-valley-national-park", "denali-national-park", "dry-tortugas-national-park",
  "everglades-national-park", "gates-of-the-arctic-national-park", "gateway-arch-national-park",
  "glacier", "glacier-bay-national-park", "grand-canyon", "grand-teton", "great-basin-national-park",
  "great-sand-dunes-national-park", "great-smoky-mountains", "guadalupe-mountains-national-park",
  "haleakala-national-park", "hawaii-volcanoes-national-park", "hot-springs-national-park",
  "indiana-dunes-national-park", "isle-royale-national-park", "joshua-tree", "katmai-national-park",
  "kenai-fjords-national-park", "kings-canyon-national-park", "lake-clark-national-park",
  "lassen-volcanic-national-park", "mammoth-cave-national-park", "mesa-verde-national-park",
  "mount-rainier", "new-river-gorge-national-park", "north-cascades-national-park", "olympic",
  "padre-island-national-seashore", "petrified-forest-national-park", "pinnacles-national-park",
  "redwood-national-and-state-parks", "rocky-mountain", "saguaro-national-park", "sequoia-national-park",
  "shenandoah", "theodore-roosevelt-national-park", "voyageurs-national-park", "white-sands-national-park",
  "wind-cave-national-park", "wrangell-st-elias-national-park", "yellowstone", "yosemite", "zion",
] as const;

export type UsParkSlug = (typeof US_PARK_SLUGS)[number];
export const isUsParkSlug = (slug: string): slug is UsParkSlug => (US_PARK_SLUGS as readonly string[]).includes(slug);

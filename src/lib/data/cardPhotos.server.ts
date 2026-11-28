// Server-only: place-specific card photos (rollout waves + Canada overrides). Pages receive only their own entry.
import wavePhotos from "@/data/destinationCardPhotos.wave.json";
import canadaPhotos from "@/data/canada-photo-overrides.json";
import type { Photo, PlacePhotos } from "./destinationCardPhotos";

const WAVE = wavePhotos as Record<string, { activity: Photo[]; toolkit?: Photo[] }>;
const CANADA = canadaPhotos as Record<string, Photo[]>;

export function placeCardPhotos(slug: string): PlacePhotos | null {
  const w = WAVE[slug], c = CANADA[slug];
  if (!w && !c) return null;
  // Canada overrides replace the activity photos (place-specific, never substituted from elsewhere).
  return { activity: c ?? w?.activity ?? [], toolkit: w?.toolkit ?? [] };
}

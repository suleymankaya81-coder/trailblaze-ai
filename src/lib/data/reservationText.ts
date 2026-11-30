// Reservation callouts per family (traveler-1 D3): the full stored note lives on the no-reservation guide; other
// pages show one line with a link, and a "Campground reservations" section appears only for campground facts.

const CAMP = /\b(campgrounds?|campsites?|camp sites?|camping|rv sites?|backcountry (camping|permits?))\b/i;
const BOOK = /\b(reserv\w*|book\w*|first[- ]come|recreation\.gov|walk-?up|sites? (fill|sell))/i;
const ROAD = /\b(vehicle|summit|road|drive|driving|timed[- ]entry|entrance pass)\b/i;
/** Sentences of the stored note that are about booking campsites — not a vehicle/summit-road reservation. */
export function campgroundSentences(text: string | null | undefined): string {
  if (!text) return "";
  return text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => CAMP.test(s) && BOOK.test(s) && !ROAD.test(s)).join(" ");
}
/** The stored text holds a campground booking fact. */
export const isCampgroundNote = (text: string | null | undefined): boolean => campgroundSentences(text).length > 0;

/** First sentence of the stored headline/note, at most 140 characters (cut at a word, never mid-word). */
export function oneLine(headline: string | null | undefined, note: string | null | undefined): string | null {
  const src = (headline?.trim() || note?.trim() || "").replace(/\s+/g, " ");
  if (!src) return null;
  const first = src.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? src;
  return first.length <= 140 ? first : `${first.slice(0, 137).replace(/\s\S*$/, "")}…`;
}

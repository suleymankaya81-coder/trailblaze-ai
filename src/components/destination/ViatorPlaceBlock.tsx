import { T } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { validViatorHeight } from "@/lib/affiliates/viatorDisplay";
import { Button } from "@/components/ui/button";
import { ListingSkeleton } from "./ListingSkeleton";
import type { TourTopic } from "@/lib/affiliates/viatorTopics";

/** Reserved first-paint height of the three-listing frame: the live frame measured 1,754–1,798 px on phones (one
 *  column) and 600–607 px from sm up (report B5). */
export const TOUR_LIST_RESERVED = "h-[1780px] sm:h-[605px]";
/** Topic carousels are one row of cards on every screen size. */
export const TOUR_CAROUSEL_RESERVED = "h-[620px]";

/**
 * Live Viator tours for a destination, loaded in a noindexed frame that reports its height (hidden when empty).
 * skipTop: the place page already shows the first listing at full size in the showcase, so this frame starts at
 * the second listing (no repeated card) and points back to the showcase when there is nothing more to show.
 */
/** topic (guide pages): rank the place's listings for the page topic; terms: the page's own stop names (itinerary). */
export function ViatorPlaceBlock({ slug, name, className = "", anchored = true, skipTop = false, topic, terms }: { slug: string; name: string; className?: string; anchored?: boolean; skipTop?: boolean; topic?: TourTopic; terms?: string[] }) {
  const query = new URLSearchParams();
  if (skipTop) query.set("skip", "1");
  if (topic) query.set("topic", topic);
  if (topic && terms?.length) query.set("terms", terms.slice(0, 12).join(","));
  const src = `/experiences/place/${slug}${query.size ? `?${query}` : ""}`;
  const [height, setHeight] = useState<number | null>(null);
  const [status, setStatus] = useState("loading");
  const frame = useRef<HTMLIFrameElement>(null);
  const requestMeasurement = () => frame.current?.contentWindow?.postMessage({ type: "viator-place-measure", slug }, window.location.origin);
  useEffect(() => {
    setHeight(null);
    setStatus("loading");
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "viator-place" || e.data.slug !== slug) return;
      const next = validViatorHeight(e.data.height);
      if (next === null || !["loading", "error", "empty", "results", "above"].includes(e.data.status)) return;
      setHeight(next);
      setStatus(e.data.status);
    };
    window.addEventListener("message", onMsg);
    requestMeasurement();
    return () => { window.removeEventListener("message", onMsg); };
  }, [slug]);
  const loading = status === "loading";
  const above = status === "above";
  return (
    <section id={anchored ? "trip-tours" : undefined} className={className} aria-label={`Tours near ${name}`}>
      <p className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">Viator</p>
      <h3 className="mb-2 font-display text-xl font-semibold text-foreground">{skipTop ? <T>{`More tours near ${name}`}</T> : <>Tours & experiences near {name}</>}</h3>
      <p className="mb-3 text-sm leading-relaxed text-muted-foreground"><T>{status === "empty" ? `No matching Viator tours are currently listed for ${name}.` : status === "error" ? "Viator listings are temporarily unavailable. Retry below or open the listings separately." : above ? "The top Viator listing for this place is shown at the top of the page." : `Explore guided activities around ${name}. Check the meeting point, dates and availability on Viator before booking.`}</T></p>
      {above && <a href="#trip-vehicles" className="mb-3 inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-xs font-semibold text-primary">↑ <T>See the top tour</T></a>}
      <div className={`relative w-full ${loading ? (topic ? TOUR_CAROUSEL_RESERVED : TOUR_LIST_RESERVED) : ""}`} style={loading ? undefined : { height: height ?? 0 }}>
        {loading && <ListingSkeleton count={3} />}
        <iframe ref={frame} onLoad={requestMeasurement} src={src} title={`Viator tours near ${name}`} loading="lazy"
          className={`absolute inset-0 h-full w-full border-0 bg-background transition-opacity ${loading ? "opacity-0" : "opacity-100"}`} />
      </div>
      {status !== "empty" && !above && <Button asChild variant="outline" className="mt-3 min-h-12"><a href={`/experiences/place/${slug}`} target="_blank" rel="nofollow noopener noreferrer"><T>Open tour listings separately</T></a></Button>}
    </section>
  );
}

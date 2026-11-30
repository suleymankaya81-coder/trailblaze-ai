import { T } from "@/lib/i18n";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPlaceExperiences, tourCategory } from "@/lib/affiliates/viatorPlace.functions";
import { SafeImage } from "@/components/shared/SafeImage";
import { hasViatorRating } from "@/lib/affiliates/viatorDisplay";
import { formatPrice } from "@/lib/format/price";
import { isTourTopic, topicListings } from "@/lib/affiliates/viatorTopics";

// Noindexed frame: Viator provider content must stay out of indexable pages.
export const Route = createFileRoute("/experiences/place/$slug")({
  head: () => ({ meta: [
    { title: "Viator Tours Near This Destination — WildParkRoutes" },
    { name: "description", content: "Current Viator tours and experiences near this WildParkRoutes destination." },
    { property: "og:title", content: "Viator Tours Near This Destination — WildParkRoutes" },
    { property: "og:description", content: "Provider-sourced tours near WildParkRoutes destinations." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow, nosnippet" },
  ] }),
  component: () => { const { slug } = Route.useParams(); return <ClientOnly fallback={null}><Place slug={slug} /></ClientOnly>; },
});

function Place({ slug }: { slug: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["viator-place", slug], queryFn: () => getPlaceExperiences({ data: { slug } }), staleTime: 15 * 60 * 1000, retry: false });
  // ?limit=1 renders the single top listing used in the destination showcase; ?skip=1 starts after it, so a
  // place page never shows the same listing twice.
  const params = new URLSearchParams(window.location.search);
  // ?topic=… (guide pages): topic-ranked listings in a carousel of up to six; ?terms=… adds the page's stop names.
  const topicParam = params.get("topic");
  const topic = isTourTopic(topicParam) ? topicParam : null;
  const terms = (params.get("terms") ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 12);
  const limit = params.get("limit") === "1" ? 1 : topic ? 6 : 3;
  const skip = params.get("skip") === "1" ? 1 : 0;
  // Photo-led listings only; listings without a photo are skipped.
  const withPhoto = (data?.items ?? []).filter((item) => Boolean(item.image));
  const items = topic ? topicListings(withPhoto, slug, topic, terms, limit).items : withPhoto.slice(skip, skip + limit);
  const carousel = Boolean(topic) && limit > 1;
  const unavailable = isError || data?.unavailable === true;
  useEffect(() => {
    // "above": the only listing is already shown at full size higher on the page.
    const status = isPending ? "loading" : unavailable ? "error" : items.length ? "results" : skip && withPhoto.length ? "above" : "empty";
    const send = () => window.parent.postMessage({ type: limit === 1 ? "viator-place-top" : "viator-place", slug, status, height: ref.current?.scrollHeight ?? 120 }, window.location.origin);
    const onMeasure = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === window.parent && event.data?.type === "viator-place-measure" && event.data.slug === slug) send();
    };
    window.addEventListener("message", onMeasure);
    send();
    if (!ref.current) return () => window.removeEventListener("message", onMeasure);
    const ro = new ResizeObserver(send);
    ro.observe(ref.current);
    return () => { ro.disconnect(); window.removeEventListener("message", onMeasure); };
  }, [isPending, unavailable, items.length, withPhoto.length, data?.searchUrl, slug, limit, skip]);
  if (isPending) return <div className={`grid gap-4 p-1 ${limit === 1 ? "" : "sm:grid-cols-3"}`}>{(limit === 1 ? [1] : [1, 2, 3]).map((n) => <div key={n} className="h-80 animate-pulse rounded-lg bg-muted" />)}</div>;
  return <div ref={ref} className="bg-background p-1">
    {unavailable && <div className="p-4"><p className="text-sm text-muted-foreground">Viator tours could not be loaded. Please try again.</p><Button variant="outline" className="mt-3 min-h-12" onClick={() => refetch()}>Try again</Button></div>}
    {items.length === 0 && !(skip && withPhoto.length) && data?.searchUrl && <Button asChild variant="outline" className="min-h-12"><a href={data.searchUrl} target="_blank" rel="sponsored nofollow noopener noreferrer"><T>Search on Viator</T><ArrowUpRight /></a></Button>}
    {items.length > 0 && <>
      <div className={carousel ? "flex snap-x gap-4 overflow-x-auto pb-2" : `grid grid-cols-1 gap-4 ${limit === 1 ? "" : "sm:grid-cols-3"}`} data-topic={topic ?? undefined}>
        {items.map((item) => <article key={item.code} data-code={item.code} className={`flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card ${carousel ? "w-[280px] shrink-0 snap-start" : ""}`}>
          <SafeImage src={item.image} alt={item.title} loading="lazy" className={`${limit === 1 ? "aspect-[16/9]" : "aspect-[4/3]"} w-full object-cover`} />
          <div className="flex flex-1 flex-col p-4">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{item.nearbyFrom ? `From ${item.nearbyFrom} · ` : item.nearby ? "Nearby · " : ""}{item.category ?? tourCategory(item.title)}</p>
            <h3 className="mt-1 font-display text-base font-semibold leading-snug text-foreground"><T>{item.title}</T></h3>
            {item.summary && <p className="mt-2 text-xs leading-relaxed text-muted-foreground"><T>{item.summary}</T></p>}
            {(item.freeCancellation || item.mobileTicket) && <ul className="mt-2 flex flex-wrap gap-1.5">{item.freeCancellation && <li className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-foreground">✓ Free cancellation</li>}{item.mobileTicket && <li className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-foreground">✓ Mobile ticket</li>}</ul>}
            {hasViatorRating(item.rating, item.reviews) && <p className="mt-2 flex items-center gap-1 text-xs text-foreground"><Star className="h-3.5 w-3.5 text-amber" />{item.rating.toFixed(1)} <span className="text-muted-foreground">({item.reviews.toLocaleString("en-US")} reviews)</span></p>}
            <p className="mb-4 mt-2 text-lg font-semibold text-foreground">{formatPrice(item.price !== null ? { kind: "live", amount: item.price, currency: item.currency } : { kind: "unknown" })}</p>
            <Button asChild size="sm" className="mt-auto min-h-12 rounded-lg"><a href={item.url} target="_blank" rel="sponsored nofollow noopener noreferrer">View on Viator<ArrowUpRight /></a></Button>
          </div>
        </article>)}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Photos, prices and ratings supplied by Viator.</p>
    </>}
  </div>;
}

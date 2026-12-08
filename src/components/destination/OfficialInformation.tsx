/**
 * "Official information" section on US national-park place pages: entrance fees/passes,
 * campgrounds, visitor centers and extra credited photos from official_facts/official_media_public
 * (src/lib/official/officialPlace.server.ts). Renders nothing when there is no data for this place
 * -- never a placeholder, never "check back later". Fact values are the park's own published
 * wording; only labels are translated. No new URLs, no structured data (the task's rule 1).
 */
import { ArrowUpRight } from "lucide-react";
import { T, useLocale } from "@/lib/i18n";
import { factDate } from "@/lib/data/parkFacts";
import type { OfficialPlace } from "@/lib/official/officialPlace.server";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

function SourceLine({ sourceName, retrievedOn }: { sourceName: string; retrievedOn: string }) {
  return (
    <p className="mt-4 text-xs text-muted-foreground">
      <T>Source:</T> {sourceName}, <T>retrieved</T> {factDate(retrievedOn)}
    </p>
  );
}

function EnglishNote() {
  const locale = useLocale();
  if (locale === "en") return null;
  return <p className="mb-3 text-xs italic text-muted-foreground"><T>Official facts are shown in English, as published by the park.</T></p>;
}

export function OfficialInformation({ data }: { data: OfficialPlace | null | undefined }) {
  if (!data) return null;
  const { fees, campgrounds, visitorCenters, media, sourceName, retrievedOn } = data;
  if (!fees && !campgrounds.length && !visitorCenters.length && !media.length) return null;

  return (
    <section id="official-information" aria-labelledby="official-information-title" className="scroll-mt-40 space-y-8">
      <h2 id="official-information-title" className="font-display text-2xl text-foreground md:text-3xl"><T>Official information</T></h2>
      <EnglishNote />

      {fees && (
        <div data-official="fees" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>Entrance fees &amp; passes</T></h3>
          <ul className="mt-3 space-y-2 text-sm text-foreground/90">
            {fees.map((f) => (
              <li key={f.label} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">{f.label}</span>
                <span>{f.price}</span>
                {f.description && <span className="text-foreground/70">{f.description}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground"><T>as of</T> {factDate(retrievedOn)}</p>
          <SourceLine sourceName={sourceName} retrievedOn={retrievedOn} />
        </div>
      )}

      {campgrounds.length > 0 && (
        <div data-official="campgrounds" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>Campgrounds</T></h3>
          <ul className="mt-3 space-y-3 text-sm text-foreground/90">
            {campgrounds.map((c) => (
              <li key={c.name}>
                {c.url ? <a href={c.url} {...ext} className={linkCls}>{c.name}<ArrowUpRight className="ml-0.5 inline h-3 w-3" aria-hidden /></a> : <span className="font-semibold">{c.name}</span>}
                {c.reservationHint && <span className="mt-0.5 block text-foreground/70">{c.reservationHint}</span>}
              </li>
            ))}
          </ul>
          <SourceLine sourceName={sourceName} retrievedOn={retrievedOn} />
        </div>
      )}

      {visitorCenters.length > 0 && (
        <div data-official="visitor-centers" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>Visitor centers</T></h3>
          <ul className="mt-3 space-y-3 text-sm text-foreground/90">
            {visitorCenters.map((v) => (
              <li key={v.name}>
                <span className="font-semibold">{v.name}</span>
                {v.description && <span className="mt-0.5 block text-foreground/70">{v.description}</span>}
              </li>
            ))}
          </ul>
          <SourceLine sourceName={sourceName} retrievedOn={retrievedOn} />
        </div>
      )}

      {media.length > 0 && (
        <div data-official="photos" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>More photos</T></h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {media.map((m) => (
              <figure key={m.url} className="overflow-hidden rounded-lg">
                <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                  <img src={m.url} alt={m.alt ?? m.caption ?? ""} loading="lazy" className="h-full w-full object-cover" />
                </div>
                {m.credit && <figcaption className="mt-1 text-[11px] text-muted-foreground">© {m.credit}</figcaption>}
              </figure>
            ))}
          </div>
          <SourceLine sourceName={sourceName} retrievedOn={retrievedOn} />
        </div>
      )}
    </section>
  );
}

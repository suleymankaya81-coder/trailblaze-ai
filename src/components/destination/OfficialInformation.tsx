/**
 * "Official information" section on US national-park place pages: entrance fees/passes,
 * campgrounds, visitor centers and extra credited photos from official_facts/official_media_public
 * (src/lib/official/officialPlace.server.ts). Renders nothing when there is no data for this place
 * -- never a placeholder, never "check back later". Fact values are the park's own published
 * wording; only labels are translated. No new URLs, no structured data (the task's rule 1).
 */
import { ArrowUpRight } from "lucide-react";
import { T, useLocale } from "@/lib/i18n";
import { campgroundHeading, factDate, NPS_STATES, paidExtraNote, quoted } from "@/lib/data/parkFacts";
import type { OfficialPlace } from "@/lib/official/officialPlace.server";
import type { ParkFactsView } from "@/lib/data/parkFacts";
import { CampgroundFactsTable, FactsSourceLine } from "@/components/guides/ParkFacts";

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

/**
 * `parkFacts` (trust pilot only): the hand-reviewed fees and campgrounds for this place. They win over official_facts
 * (officialPlace.server.ts already leaves those two blocks empty when park-facts has them), so nothing shows twice.
 */
function photoAlt(photo: OfficialPlace["media"][number], placeName: string): string {
  const description = photo.alt?.trim() || photo.caption?.trim() || "Official park photo";
  return description.toLowerCase().includes(placeName.toLowerCase()) ? description : `${description} — ${placeName}`;
}

export function OfficialInformation({ data, parkFacts, placeName }: { data: OfficialPlace | null | undefined; parkFacts?: ParkFactsView | null; placeName: string }) {
  const locale = useLocale();
  const local = parkFacts && (parkFacts.fees || parkFacts.campgrounds.length || parkFacts.camping_statement) ? parkFacts : null;
  if (!data && !local) return null;
  const { fees, campgrounds, visitorCenters, media, sourceName, retrievedOn } = data ?? { fees: null, campgrounds: [], visitorCenters: [], media: [], sourceName: "", retrievedOn: "" };
  if (!local && !fees && !campgrounds.length && !visitorCenters.length && !media.length) return null;

  return (
    <section id="official-information" aria-labelledby="official-information-title" className="scroll-mt-40 space-y-8">
      <h2 id="official-information-title" className="font-display text-2xl text-foreground md:text-3xl"><T>Official information</T></h2>
      <EnglishNote />

      {local?.fees && (
        <div data-official="fees" data-park-facts="fees" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>Entrance fees &amp; passes</T></h3>
          <ul className="mt-3 space-y-2 text-sm text-foreground/90">
            {local.fees.entries.map((f) => (
              <li key={f.label.value} className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold">{f.label.value}</span>
                <span>{f.price.value}</span>
                {f.detail && <span className="basis-full text-foreground/70">{f.detail.value}</span>}
              </li>
            ))}
            {local.fees.no_entrance_pass && (
              // park-facts-wave3: entries is [] for a no-entrance-pass park -- without this row the
              // heading above would render with nothing under it, reading as missing data rather than
              // "this park has no entrance fee" (a real, sourced fact).
              <li className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold"><T>No entrance fee:</T></span>
                <span>{local.fees.no_entrance_pass.value}</span>
              </li>
            )}
            {paidExtraNote(local.fees, locale) && (
              // pilot-wave-3 update B: entrance itself is free, but some part of the visit (a cave tour)
              // is paid separately -- shown so this list never reads as "the whole visit is free".
              <li className="basis-full text-foreground/70">{paidExtraNote(local.fees, locale)}</li>
            )}
            {local.fees.annual_pass && (
              <li className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-semibold"><T>Park annual pass</T></span>
                <span>{local.fees.annual_pass.price.value}</span>
                {local.fees.annual_pass.detail && <span className="basis-full text-foreground/70">{local.fees.annual_pass.detail.value}</span>}
              </li>
            )}
          </ul>
          <FactsSourceLine view={local} urls={[local.fees.official_url.value]} />
        </div>
      )}

      {local && local.campgrounds.length > 0 && (
        // park-facts-wave2-data: the label says where this list comes from (never a verified park-wide
        // total); CampgroundFactsTable's own FactsSourceLine carries the correctly host-labelled source
        // link(s). park-facts-wave3c: the heading itself is now source-aware (campgroundHeading) -- it
        // reads "Campgrounds listed on Recreation.gov" only when every campground actually is, "...by the
        // National Park Service" when every one is an NPS-page campground (Denali/Everglades/Mesa Verde,
        // and no other park yet), or the neutral "Campgrounds" when a park mixes both (Yellowstone).
        <div data-official="campgrounds" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>{campgroundHeading(local.campgrounds)}</T></h3>
          <div className="mt-3"><CampgroundFactsTable view={local} initial={3} /></div>
        </div>
      )}

      {local?.camping_statement && (
        // pilot-wave-4: verbatim NPS sentence about camping for parks with no drive-in campground to list.
        <div data-official="camping-statement" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>Camping</T></h3>
          <p className="mt-3 text-sm text-foreground/90"><T>{NPS_STATES}</T> {quoted(local.camping_statement.value, locale)}</p>
          <FactsSourceLine view={local} urls={[local.camping_statement.source_url]} />
        </div>
      )}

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
                {local && v.url ? <a href={v.url} {...ext} className={linkCls}>{v.name}<ArrowUpRight className="ml-0.5 inline h-3 w-3" aria-hidden /></a> : <span className="font-semibold">{v.name}</span>}
                {/* Trust pilot: names link to the park's own page instead of repeating its description. */}
                {!local && v.description && <span className="mt-0.5 block text-foreground/70">{v.description}</span>}
              </li>
            ))}
          </ul>
          <SourceLine sourceName={sourceName} retrievedOn={retrievedOn} />
        </div>
      )}

      {media.length > 0 && (
        <div data-official="photos" className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-lg font-semibold text-foreground"><T>More photos</T></h3>
          {/* One row that scrolls sideways (owner request): the gallery no longer adds page height. */}
          <div data-photo-strip tabIndex={0} role="group" aria-label="More photos" className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3">
            {media.map((m) => (
              <figure key={m.url} className="w-[72%] shrink-0 snap-start overflow-hidden rounded-lg sm:w-[38%] lg:w-[28%]">
                <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
                  <img src={m.url} alt={photoAlt(m, placeName)} loading="lazy" className="h-full w-full object-cover" />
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

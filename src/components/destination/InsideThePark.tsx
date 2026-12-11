/**
 * "Inside the park" box at the top of the stays section (trust pilot): lodging names and campgrounds exactly as the
 * park's own pages list them, linked to the official pages. No partner links, no prices, no availability claims.
 */
import { ArrowUpRight } from "lucide-react";
import { T } from "@/lib/i18n";
import { EnglishFactsNote, FactsSourceLine } from "@/components/guides/ParkFacts";
import type { ParkFactsView } from "@/lib/data/parkFacts";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

export function InsideThePark({ view }: { view: ParkFactsView | null | undefined }) {
  if (!view || (!view.lodging && !view.campgrounds.length)) return null;
  const { lodging, campgrounds } = view;
  const urls = [lodging?.official_url.value, ...campgrounds.map((c) => c.official_url?.value)].filter((u): u is string => !!u);
  return (
    <div data-inside-park className="mb-6 rounded-xl border border-border bg-card p-5 md:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sage-deep"><T>Inside the park · official booking only</T></p>
      <h3 className="mt-1 font-display text-xl text-foreground"><T>Lodges and campgrounds inside the park</T></h3>
      <EnglishFactsNote />
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        {lodging && (
          <div data-inside-park-lodging>
            <h4 className="text-sm font-semibold text-foreground"><T>Park lodges</T></h4>
            {lodging.advice && <p className="mt-1 text-sm text-foreground/75">{lodging.advice.value}</p>}
            <ul className="mt-3 grid gap-x-4 gap-y-1 text-sm text-foreground/90 sm:grid-cols-2">
              {lodging.items.map((l) => <li key={l.name.value}>{l.name.value}</li>)}
            </ul>
            {lodging.statement && <p className="mt-3 text-xs text-muted-foreground">{lodging.statement.value}</p>}
            <a href={lodging.official_url.value} {...ext} className={`mt-3 inline-flex min-h-11 items-center gap-0.5 text-sm ${linkCls}`}>
              <T>Seasons and reservations on nps.gov</T><ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </a>
          </div>
        )}
        {campgrounds.length > 0 && (
          <div data-inside-park-campgrounds>
            <h4 className="text-sm font-semibold text-foreground"><T>Park campgrounds</T></h4>
            <ul className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
              {campgrounds.map((c) => (
                <li key={c.id}>
                  {c.official_url
                    ? <a href={c.official_url.value} {...ext} className="text-primary underline underline-offset-4">{c.name.value}</a>
                    : <span className="text-foreground/90">{c.name.value}</span>}
                </li>
              ))}
            </ul>
            <a href="#official-information" className={`mt-3 inline-flex min-h-11 items-center text-sm ${linkCls}`}><T>Seasons, RV limits and hookups</T></a>
          </div>
        )}
      </div>
      <FactsSourceLine view={view} urls={[...new Set(urls)]} />
    </div>
  );
}

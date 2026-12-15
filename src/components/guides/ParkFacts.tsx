/**
 * Official park facts blocks (nps.gov / recreation.gov), rendered only from stored, sourced and dated facts
 * (src/lib/data/parkFacts.ts). Nothing renders when the facts are missing; every block ends with its source line.
 * Fact values are shown in English as published; labels are translated (<T>) and de/fr pages add a short note.
 */
import { ArrowUpRight } from "lucide-react";
import { T, useLocale } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";
import { displayCampgroundName, factDate, feesOneLine, reservationOneLine, seasonalAccess, sourceHosts, type Fact, type ParkCampground, type ParkFactsView } from "@/lib/data/parkFacts";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

/** "Source: nps.gov / recreation.gov, checked Nov 30, 2026 · Official page" (stale: "last checked …, confirm on the official page"). */
export function FactsSourceLine({ view, urls }: { view: ParkFactsView; urls: string[] }) {
  // one link per official host (each row already links its own listing)
  const seen = new Set<string>();
  const list = urls.filter((u) => { const h = new URL(u).host; if (seen.has(h)) return false; seen.add(h); return true; });
  if (!list.length) return null;
  return (
    <p data-facts-source data-stale={view.stale ? "true" : undefined} className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span><T>Source:</T> {sourceHosts(list)},</span>
      {view.stale
        ? <span data-facts-stale className="font-semibold text-foreground/80"><T>last checked</T> {factDate(view.checkedOn)}, <T>confirm on the official page</T></span>
        : <span><T>checked</T> {factDate(view.checkedOn)}</span>}
      {list.slice(0, 3).map((u) => (
        <a key={u} href={u} {...ext} className={`inline-flex items-center gap-0.5 ${linkCls}`}>
          {new URL(u).host.replace(/^www\./, "")}<ArrowUpRight className="h-3 w-3" aria-hidden />
        </a>
      ))}
    </p>
  );
}

/** de/fr pages: the facts are the park's own English wording. */
export function EnglishFactsNote() {
  const locale = useLocale();
  if (locale === "en") return null;
  return <p data-facts-english className="mb-3 text-xs italic text-muted-foreground"><T>Official facts are shown in English, as published by the park.</T></p>;
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <td className="block px-0 py-1 align-top sm:table-cell sm:px-3 sm:py-3">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:hidden"><T>{label}</T>:</span>
      {children}
    </td>
  );
}

const show = (f?: Fact<string> | Fact<number>) => (f ? String(f.value) : null);

/** no-reservation: "Reservation facts" table (what, when, price, release timing, where to book, official link). */
export function ReservationFactsTable({ view }: { view: ParkFactsView | null | undefined }) {
  if (!view || (!view.reservations.length && !view.entry)) return null;
  const urls = [
    ...view.reservations.flatMap((r) => [r.official_url?.value, r.where_to_book?.value]),
    view.entry?.statement.source_url,
  ].filter((u): u is string => !!u);
  return (
    <div id="reservation-facts" data-park-facts="reservations" className="scroll-mt-24">
      <EnglishFactsNote />
      {view.entry && <p data-facts-entry className="mb-4 border-l-2 border-primary bg-sand/30 px-4 py-3 text-sm text-foreground/90">{view.entry.statement.value}</p>}
      {view.reservations.length > 0 && (
        <table className="w-full border-collapse text-left text-sm">
          <thead className="hidden border-b border-border text-xs uppercase tracking-wider text-muted-foreground sm:table-header-group">
            <tr>
              {["What needs a reservation", "When", "Price", "Release timing", "Where to book"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold"><T>{h}</T></th>)}
            </tr>
          </thead>
          <tbody>
            {view.reservations.map((r) => (
              <tr key={r.id} data-reservation={r.id} className="block border-b border-border py-3 sm:table-row sm:py-0">
                <Cell label="What needs a reservation">
                  <span className="font-semibold text-foreground">{r.name!.value}</span>
                  <span className="mt-1 block text-foreground/80">{r.covers!.value}</span>
                  {r.vehicle_limit && <span className="mt-1 block text-xs text-muted-foreground">{r.vehicle_limit.value}</span>}
                </Cell>
                <Cell label="When">{show(r.season) ?? "—"}{r.without_reservation && <span className="mt-1 block text-xs text-muted-foreground">{r.without_reservation.value}</span>}</Cell>
                <Cell label="Price">{show(r.price) ?? "—"}{r.price_note && <span className="mt-1 block text-xs text-muted-foreground">{r.price_note.value}</span>}</Cell>
                <Cell label="Release timing">
                  {r.release ? <ul className="list-disc space-y-1 pl-4 sm:pl-4">{r.release.value.map((x) => <li key={x}>{x}</li>)}</ul> : "—"}
                </Cell>
                <Cell label="Where to book">
                  {r.where_to_book ? <a href={r.where_to_book.value} {...ext} className={linkCls}>{new URL(r.where_to_book.value).host.replace(/^www\./, "")}</a> : "—"}
                  {r.booking_note && <span className="mt-1 block text-xs text-muted-foreground">{r.booking_note.value}</span>}
                  {r.official_url && <a href={r.official_url.value} {...ext} className={`mt-1 block text-xs ${linkCls}`}><T>Official page</T></a>}
                </Cell>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <FactsSourceLine view={view} urls={urls} />
    </div>
  );
}

function rvLine(cg: ParkCampground) {
  return [cg.hookups?.value, cg.dump_station?.value].filter(Boolean).join(" · ") || null;
}

/** rv-camping: "Campgrounds" table (name, season, reservation system/window, RV size limits, hookups/dump station, sites). */
type CampgroundRow = ParkFactsView["campgrounds"][number];
function CampgroundRows({ rows }: { rows: CampgroundRow[] }) {
  return (
    <tbody>
      {rows.map((c) => (
        <tr key={c.id} data-campground={c.id} className="block border-b border-border py-3 sm:table-row sm:py-0">
          <Cell label="Campground">
            {c.official_url ? <a href={c.official_url.value} {...ext} className={linkCls}>{displayCampgroundName(c.name.value)}</a> : <span className="font-semibold">{displayCampgroundName(c.name.value)}</span>}
            {c.sites && <span className="mt-1 block text-xs text-muted-foreground">{c.sites.value} <T>{c.sites.source_url.includes("recreation.gov") ? "sites listed on Recreation.gov" : "sites listed on nps.gov"}</T></span>}
          </Cell>
          <Cell label="Season">{show(c.season) ?? "—"}</Cell>
          <Cell label="Reservations">
            {show(c.reservation_system) ?? "—"}
            {c.reservation_window && <span className="mt-1 block text-xs text-muted-foreground">{c.reservation_window.value}</span>}
          </Cell>
          <Cell label="RV size limit">{show(c.rv_limit) ?? "—"}</Cell>
          <Cell label="Hookups / dump station">{rvLine(c) ?? "—"}</Cell>
        </tr>
      ))}
    </tbody>
  );
}

/**
 * `initial` (place pages of the trust pilot): only the N campgrounds with the most listed sites show at first; the
 * rest sit in a closed <details> in the same HTML, so the page stays short and nothing is hidden from search.
 */
export function CampgroundFactsTable({ view, initial }: { view: ParkFactsView | null | undefined; initial?: number }) {
  if (!view || !view.campgrounds.length) return null;
  const urls = view.campgrounds.flatMap((c) => [c.official_url?.value, c.season?.source_url, c.rv_limit?.source_url]).filter((u): u is string => !!u);
  const hosts = [...new Set(urls)];
  const split = initial != null && view.campgrounds.length > initial;
  const top = split ? [...view.campgrounds].sort((x, y) => Number(y.sites?.value ?? 0) - Number(x.sites?.value ?? 0)).slice(0, initial) : view.campgrounds;
  const rest = split ? view.campgrounds.filter((c) => !top.includes(c)) : [];
  const tableCls = `w-full border-collapse text-left text-sm ${split ? "sm:table-fixed" : ""}`;
  return (
    <div id="campground-facts" data-park-facts="campgrounds" className="scroll-mt-24">
      <EnglishFactsNote />
      <table className={tableCls}>
        <thead className="hidden border-b border-border text-xs uppercase tracking-wider text-muted-foreground sm:table-header-group">
          <tr>{["Campground", "Season", "Reservations", "RV size limit", "Hookups / dump station"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold"><T>{h}</T></th>)}</tr>
        </thead>
        <CampgroundRows rows={top} />
      </table>
      {rest.length > 0 && (
        <details data-campgrounds-more className="group mt-2">
          {/* park-facts-wave2-data: never state a total count -- this list is only what Recreation.gov's
              gateway page lists for the park, not a verified count of every campground in it. */}
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-primary underline underline-offset-4">
            <T>Show all campgrounds</T>
          </summary>
          <table className={tableCls}><CampgroundRows rows={rest} /></table>
        </details>
      )}
      <FactsSourceLine view={view} urls={hosts} />
    </div>
  );
}

/** One-line fact with a link to the full block (or the official page) and the source line. */
export function FactsOneLine({ view, label, text, to, linkLabel, source }: { view: ParkFactsView; label: string; text: string; to: string | null; linkLabel: string; source: string }) {
  return (
    <div data-facts-line className="border-l-2 border-primary bg-sand/30 px-4 py-3 text-sm text-foreground/85">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-semibold"><T>{label}</T></span> <span>{text}</span>
        {to && (to.startsWith("/") ? <Link to={to} className={linkCls}><T>{linkLabel}</T></Link> : <a href={to} {...ext} className={linkCls}><T>{linkLabel}</T></a>)}
      </p>
      <FactsSourceLine view={view} urls={[source]} />
    </div>
  );
}

/** fly-and-drive / itinerary / things-to-do: what needs a reservation, linking to the full table when that page exists. */
export function ReservationFactsLine({ view, guidePath }: { view: ParkFactsView | null | undefined; guidePath: string | null }) {
  const line = view ? reservationOneLine(view) : null;
  if (!view || !line) return null;
  return <FactsOneLine view={view} label="Reservation needed:" text={line.text} to={guidePath ? `${guidePath}#reservation-facts` : line.source} linkLabel={guidePath ? "See reservation facts" : "Official page"} source={line.source} />;
}

/** things-to-do: entrance fees and the park annual pass. park-facts-wave3: a no-entrance-pass park has an
 *  empty `entries` array, so the label check must never read entries[0] directly. */
export function FeesFactsLine({ view }: { view: ParkFactsView | null | undefined }) {
  const line = view ? feesOneLine(view) : null;
  if (!view || !line) return null;
  const hasEntries = !!view.fees?.entries.length;
  const isTag = hasEntries && /^Parking tag/.test(view.fees!.entries[0].label.value);
  const label = !hasEntries ? "No entrance fee:" : isTag ? "Parking tags:" : "Entrance fees:";
  return <FactsOneLine view={view} label={label} text={line.annual ? `${line.text} · Park annual pass ${line.annual}` : line.text} to={line.source} linkLabel="Fees & passes" source={line.source} />;
}

/** best-time: seasonal road / shuttle sentences as stated by the NPS. */
export function SeasonalAccessLine({ view }: { view: ParkFactsView | null | undefined }) {
  const items = view ? seasonalAccess(view) : [];
  if (!view || !items.length) return null;
  return (
    <div data-facts-line data-park-facts="access" className="border-l-2 border-primary bg-sand/30 px-4 py-3 text-sm text-foreground/85">
      <EnglishFactsNote />
      <p className="font-semibold"><T>Seasonal roads and shuttles:</T></p>
      <ul className="mt-1 list-disc space-y-1 pl-5">{items.map((a) => <li key={a.text.value}>{a.text.value}</li>)}</ul>
      <FactsSourceLine view={view} urls={items.map((a) => a.official_url.value)} />
    </div>
  );
}

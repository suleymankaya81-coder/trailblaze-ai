/**
 * /national-park-trip-planner sections (planner-1). Everything comes from the loader's compact records: the picker
 * filters only the featured cards; the full park list is server-rendered inside closed <details> so every link is in
 * the initial HTML.
 */
import { useEffect, useMemo, useState } from "react";
import { T } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";
import { SafeImage } from "@/components/shared/SafeImage";
import { countryLabel } from "@/lib/data/countryDirectory";
import { countryPath, destinationPath } from "@/lib/routes/paths";
import { EMPTY_PICKER, featuredCountries, filterFeatured, type PickerState, type PlannerCountry, type Vehicle } from "@/lib/seo/nationalParkPlanner";
import type { FeaturedPark, PlannerFaq } from "@/lib/data/nationalParks.functions";

const ACCESS_LABEL = { road: "Road access", ferry: "Ferry access", "fly-in": "Fly-in access" } as const;
const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const selectCls = "min-h-11 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground";

function FeaturedCard({ p }: { p: FeaturedPark }) {
  return (
    <li data-featured={p.slug} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
      <Link to={destinationPath(p.slug)} className="group flex flex-1 flex-col">
        <SafeImage src={p.heroImage ?? undefined} alt={p.name} loading="lazy" width={640} height={360} className="aspect-[16/9] h-auto w-full object-cover sm:aspect-[16/10]" />
        <div className="flex flex-1 flex-col p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-deep"><T>{countryLabel(p.country) || p.country.toUpperCase()}</T></p>
          <h3 className="mt-1 text-lg font-semibold leading-snug text-foreground group-hover:underline">{p.name}</h3>
          {p.season && <p className="mt-2 text-sm text-foreground/85"><span className="font-semibold"><T>Best time:</T></span> {p.season}</p>}
          <p className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-foreground/80"><T>{ACCESS_LABEL[p.access]}</T></span>
            {p.rv && <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-foreground/80"><T>RV-friendly</T></span>}
          </p>
          {p.reservation && (
            <p data-reservation-note className="mt-3 border-l-2 border-primary bg-sand/30 px-3 py-2 text-xs leading-relaxed text-foreground/85">
              <span className="font-semibold"><T>Reservation:</T></span> {p.reservation.text} <span className="text-muted-foreground">(<T>official facts, checked</T> {p.reservation.checked})</span>
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}

/** Quick picker + the featured cards it filters (client state only; the initial HTML shows all cards). */
export function FeaturedPicker({ featured }: { featured: FeaturedPark[] }) {
  const [s, setS] = useState<PickerState>(EMPTY_PICKER);
  const shown = useMemo(() => filterFeatured(featured, s), [featured, s]);
  const countries = featuredCountries(featured);
  const set = (patch: Partial<PickerState>) => setS((x) => ({ ...x, ...patch }));
  return (
    <section aria-labelledby="featured-parks" className="mt-10">
      <h2 id="featured-parks" className="text-[26px] leading-tight text-foreground md:text-4xl"><T>Featured national parks</T></h2>
      <form className="mt-5 grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-4 sm:items-end" onSubmit={(e) => e.preventDefault()} aria-label="Quick picker">
        <label className="text-sm text-foreground"><span className="mb-1 block font-semibold"><T>Month</T></span>
          <select className={selectCls} value={s.month ?? ""} onChange={(e) => set({ month: e.target.value === "" ? null : Number(e.target.value) })}>
            <option value=""><T>Any month</T></option>
            {MONTH_LONG.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
        </label>
        <label className="text-sm text-foreground"><span className="mb-1 block font-semibold"><T>Vehicle</T></span>
          <select className={selectCls} value={s.vehicle} onChange={(e) => set({ vehicle: e.target.value as Vehicle })}>
            <option value="any">Any</option><option value="car">Car</option><option value="rv">RV / camper</option>
          </select>
        </label>
        <label className="text-sm text-foreground"><span className="mb-1 block font-semibold"><T>Country</T></span>
          <select className={selectCls} value={s.country ?? ""} onChange={(e) => set({ country: e.target.value || null })}>
            <option value=""><T>Any country</T></option>
            {countries.map((c) => <option key={c} value={c}>{countryLabel(c) || c.toUpperCase()}</option>)}
          </select>
        </label>
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <p aria-live="polite" className="text-sm text-muted-foreground" data-match-count={shown.length}>{shown.length} <T>{shown.length === 1 ? "match" : "matches"}</T></p>
          <button type="button" onClick={() => setS(EMPTY_PICKER)} className="min-h-11 rounded-md border border-border px-3 text-sm font-semibold text-foreground"><T>Reset</T></button>
        </div>
      </form>
      <p className="mt-2 text-xs text-muted-foreground"><T>Months follow each park's stored best-time text; RV-friendly means the park has an RV & camping guide.</T></p>
      {shown.length ? (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{shown.map((p) => <FeaturedCard key={p.slug} p={p} />)}</ul>
      ) : (
        <p data-empty-state className="mt-6 rounded-xl border border-dashed border-border p-6 text-sm text-foreground">
          <T>No featured park matches — browse all parks below.</T> <a href="#all-parks" className="font-semibold text-primary underline underline-offset-4"><T>All parks by country</T></a>
        </p>
      )}
    </section>
  );
}

/** All parks by country: closed <details> (links stay in the server HTML); chips open a country and scroll to it. */
export function BrowseByCountry({ groups }: { groups: PlannerCountry[] }) {
  const open = (code: string) => {
    const el = document.getElementById(`parks-${code}`) as HTMLDetailsElement | null;
    if (!el) return;
    el.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useEffect(() => {
    const m = /^#parks-([a-z]{2})$/.exec(window.location.hash);
    if (m) open(m[1]);
  }, []);
  return (
    <section id="all-parks" aria-labelledby="all-parks-title" className="mt-14 scroll-mt-24">
      <h2 id="all-parks-title" className="text-[26px] leading-tight text-foreground md:text-4xl"><T>Browse all national parks by country</T></h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground"><T>Every park links to its own map, day-by-day plan and booking steps.</T></p>
      <nav aria-label="Countries" className="mt-5 mb-6 flex flex-wrap gap-2">
        {groups.map((g) => (
          <a key={g.code} href={`#parks-${g.code}`} onClick={(e) => { e.preventDefault(); open(g.code); history.replaceState(null, "", `#parks-${g.code}`); }}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3.5 text-sm text-foreground hover:border-primary">
            <T>{g.name}</T>&nbsp;<span className="text-muted-foreground">({g.parks.length})</span>
          </a>
        ))}
      </nav>
      <div id="planner-parks" className="divide-y divide-border border-y border-border">
        {groups.map((g) => (
          <details key={g.code} id={`parks-${g.code}`} className="group scroll-mt-24 py-3">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-lg font-semibold text-foreground">
              <span><T>{g.name}</T> <span className="text-sm font-normal text-muted-foreground">({g.parks.length})</span></span>
              <span aria-hidden className="text-xl text-primary group-open:rotate-45">+</span>
            </summary>
            <p className="mt-1 text-sm"><Link to={countryPath(g.code)} className="text-primary underline-offset-4 hover:underline"><T>{`All places in ${g.name}`}</T> →</Link></p>
            <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {g.parks.map((p) => <li key={p.slug} className="min-w-0"><Link to={destinationPath(p.slug)} className="inline-block py-1.5 text-primary underline-offset-4 hover:underline">{p.name}</Link></li>)}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Plain visible FAQ from stored facts only (no FAQPage structured data). Questions without facts are omitted. */
export function PlannerFaqSection({ faq }: { faq: PlannerFaq }) {
  const items: { q: string; lines: PlannerFaq["reservations"] }[] = [
    { q: "Which featured parks need a reservation to enter or drive a road?", lines: faq.reservations },
    { q: "Which featured parks say no entry reservation is needed?", lines: faq.noEntryReservation },
    { q: "Which featured parks run a seasonal shuttle?", lines: faq.shuttles },
    { q: "What does entry cost at the featured US parks?", lines: faq.fees },
  ].filter((i) => i.lines.length > 0);
  if (!items.length) return null;
  return (
    <section aria-labelledby="planner-faq" className="mt-14">
      <h2 id="planner-faq" className="text-[26px] leading-tight text-foreground md:text-4xl"><T>Quick answers</T></h2>
      <p className="mt-2 max-w-2xl text-xs text-muted-foreground"><T>From the parks' official pages (nps.gov / recreation.gov); dates show when each was checked.</T></p>
      <div className="mt-5 space-y-6">
        {items.map((i) => (
          <div key={i.q}>
            <h3 className="text-lg font-semibold text-foreground"><T>{i.q}</T></h3>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-foreground/85">
              {i.lines.map((l) => (
                <li key={`${l.slug}-${l.text}`}><Link to={destinationPath(l.slug)} className="font-semibold text-primary underline-offset-4 hover:underline">{l.name}</Link>: {l.text} <span className="text-xs text-muted-foreground">(<T>checked</T> {l.checked})</span></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}


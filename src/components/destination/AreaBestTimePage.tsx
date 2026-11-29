import { T, useLocale } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PageHero } from "@/components/site/PageHero";
import { PlaceCard, SwipeRow } from "@/components/ui-kit";
import { fmtNumber, monthName, toF } from "@/lib/climate/placeClimate";
import { countryPath, destinationPath, regionPath } from "@/lib/routes/paths";
import { countryLabel } from "@/lib/data/countryDirectory";
import { areaBestTimeFamily } from "@/lib/seo/families";
import { areaBestTimeCrumbs } from "@/lib/seo/areaBestTimeSeo";
import type { AreaBestTimeView } from "@/lib/climate/areaBestTimeInput";

// "Best time to visit <area>: climate averages": answer first, monthly table (median + spread), data-derived
// sections, how-to-read note, child places, hub links, NASA referencing text. Facts only; no "best season".
export function AreaBestTimePage({ view: v }: { view: AreaBestTimeView }) {
  const locale = useLocale();
  const t = (c: number) => `${fmtNumber(c, locale)} °C${v.us ? ` / ${toF(c)} °F` : ""}`;
  const crumbs = areaBestTimeCrumbs(v, locale, v.region ? v.name : undefined);
  const rows = [
    { label: "Median average high", cells: v.months.map((m) => t(m.high)) },
    { label: "Median average low", cells: v.months.map((m) => t(m.low)) },
    { label: "Average highs, most places (10th–90th percentile)", cells: v.months.map((m) => `${fmtNumber(m.highP10, locale)}–${fmtNumber(m.highP90, locale)} °C`) },
    { label: "Median rainfall (mm)", cells: v.months.map((m) => fmtNumber(m.precipMm, locale, 0)) },
    { label: "Rainfall, most places (mm, 10th–90th percentile)", cells: v.months.map((m) => `${fmtNumber(m.precipP10, locale, 0)}–${fmtNumber(m.precipP90, locale, 0)}`) },
    { label: "Daylight at the median latitude (hours)", cells: v.months.map((m) => fmtNumber(m.daylightH, locale)) },
  ];
  const regionLinks = v.regions.filter((r) => areaBestTimeFamily({ country: v.country, region: r.slug }, locale).linkable);
  return (
    <div className="bg-background">
      <Header />
      <PageHero kicker={<T>Climate averages</T>} title={v.text.h1} intro="" crumbs={crumbs} />
      <main className="container-page max-w-[1100px] space-y-10 py-10">
        <p id="answer" className="max-w-3xl text-lg leading-relaxed text-foreground">{v.text.lead.join(" ")}</p>
        <section aria-labelledby="area-table">
          <h2 id="area-table" className="mb-4 font-display text-2xl text-foreground"><T>Monthly climate averages</T></h2>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead><tr className="border-b border-border text-left text-muted-foreground">
                <th scope="col" className="p-3 font-medium"><T>Month</T></th>
                {v.months.map((_, i) => <th key={i} scope="col" className="p-3 text-right font-medium">{monthName(i, locale, "short")}</th>)}
              </tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.label} className="border-b border-border last:border-0">
                  <th scope="row" className="p-3 text-left font-medium text-foreground"><T>{r.label}</T></th>
                  {r.cells.map((c, i) => <td key={i} className="whitespace-nowrap p-3 text-right tabular-nums text-foreground">{c}</td>)}
                </tr>))}</tbody>
            </table>
          </div>
        </section>
        {v.text.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="mb-3 font-display text-2xl text-foreground">{s.heading}</h2>
            <ul className="max-w-3xl space-y-2 text-base leading-relaxed text-foreground">{s.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          </section>
        ))}
        <section>
          <h2 className="mb-3 font-display text-2xl text-foreground"><T>How to read these numbers</T></h2>
          {v.text.note.map((n) => <p key={n} className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{n}</p>)}
        </section>
        {v.children.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-2xl text-foreground"><T>{`Places in ${v.name}`}</T></h2>
            <SwipeRow className="md:grid-cols-3 xl:grid-cols-4">
              {v.children.map((c) => <PlaceCard key={c.slug} to={destinationPath(c.slug)} image={c.heroImage} alt={c.name} title={c.name} />)}
            </SwipeRow>
          </section>
        )}
        <nav aria-label="Related" className="flex flex-wrap gap-3 text-sm">
          <Link to={countryPath(v.country)} className="rounded-full border border-border px-4 py-2 text-foreground hover:bg-muted"><T>{`All places in ${countryLabel(v.country)}`}</T></Link>
          {v.region && <Link to={regionPath(v.country, v.region)} className="rounded-full border border-border px-4 py-2 text-foreground hover:bg-muted"><T>{`All places in ${v.name}`}</T></Link>}
          {v.region && areaBestTimeFamily({ country: v.country }, locale).linkable && <Link to={areaBestTimeFamily({ country: v.country }).path!} className="rounded-full border border-border px-4 py-2 text-foreground hover:bg-muted"><T>{`Climate averages: ${countryLabel(v.country)}`}</T></Link>}
          {regionLinks.map((r) => <Link key={r.slug} to={areaBestTimeFamily({ country: v.country, region: r.slug }).path!} className="rounded-full border border-border px-4 py-2 text-foreground hover:bg-muted"><T>{`Climate averages: ${r.name}`}</T></Link>)}
        </nav>
        <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground"><T>Source:</T> {v.attribution} {v.dataReference}</p>
      </main>
      <Footer />
    </div>
  );
}

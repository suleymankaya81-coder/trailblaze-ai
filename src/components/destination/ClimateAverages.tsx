import { T, useLocale } from "@/lib/i18n";
import { climateSummary, fmtNumber, gridNotes, monthName, toF, type PlaceClimate } from "@/lib/climate/placeClimate";

// "Climate averages" (NASA POWER) for one place: summary, monthly table and the NASA referencing text.
// Rendered only when the server passed this place's rows; no structured data for the table.
/** compact (itinerary, things-to-do and glamping guides): highs, lows and rainfall only; same NASA referencing text. */
export function ClimateAverages({ name, climate, country, compact = false }: { name: string; climate: PlaceClimate | null; country: string | null; compact?: boolean }) {
  const locale = useLocale();
  if (!climate || climate.months.length !== 12) return null;
  const fahrenheit = (country ?? "") === "us";
  const months = climate.months.map((_, i) => monthName(i, locale, "short"));
  const t = (c: number) => (fahrenheit ? `${fmtNumber(c, locale)} °C / ${toF(c)} °F` : `${fmtNumber(c, locale)} °C`);
  const rows: { label: string; cells: string[] }[] = [
    { label: "Average high", cells: climate.months.map((m) => t(m.high)) },
    { label: "Average low", cells: climate.months.map((m) => t(m.low)) },
    { label: "Rainfall (mm)", cells: climate.months.map((m) => fmtNumber(m.precipMm, locale, 0)) },
    { label: "Daylight (hours)", cells: climate.months.map((m) => fmtNumber(m.daylightH, locale)) },
  ].slice(0, compact ? 3 : 4);
  return (
    <section id="climate" aria-labelledby="climate-title" data-compact={compact || undefined} className="scroll-mt-40">
      <h2 id="climate-title" className={`font-display text-foreground ${compact ? "text-xl md:text-2xl" : "text-2xl md:text-3xl"}`}><T>Climate averages</T></h2>
      {!compact && <p className="mt-3 max-w-3xl text-base leading-relaxed text-foreground">{climateSummary(name, climate, locale, fahrenheit).join(" ")}</p>}
      <div className="mt-5 overflow-x-auto rounded-xl border border-border bg-card">
        <table className={`w-full border-collapse ${compact ? "min-w-[640px] text-xs" : "min-w-[720px] text-sm"}`}>
          <caption className="sr-only"><T>{`Monthly climate averages for ${name}`}</T></caption>
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th scope="col" className="p-3 font-medium"><T>Month</T></th>
              {months.map((m) => <th key={m} scope="col" className="p-3 text-right font-medium">{m}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-border last:border-0">
                <th scope="row" className="whitespace-nowrap p-3 text-left font-medium text-foreground"><T>{r.label}</T></th>
                {r.cells.map((c, i) => <td key={i} className="whitespace-nowrap p-3 text-right tabular-nums text-foreground">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {gridNotes(climate, locale).map((n) => <p key={n} className="mt-3 max-w-3xl text-sm text-muted-foreground">{n}</p>)}
      <p className="mt-2 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        <T>Source:</T> {climate.attribution} {climate.dataReference}
      </p>
    </section>
  );
}

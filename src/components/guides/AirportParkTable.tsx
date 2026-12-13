/**
 * airport-guide-3: the "/airport-to-park" page's table -- one row per US national park slug (Kings Canyon
 * and Sequoia are two separate rows), derived from src/data/airport-park.json (see
 * scripts/audits/airport-guide-1/report.md for how; every drive time is still labelled "estimate" and
 * shown as a band, never a single exact number -- see the page's footnote on typical drive times).
 * Shared by the EN and DE routes via a `locale` prop (the data and row set are identical; only the
 * surrounding text differs). Server-rendered plain HTML, no client JS.
 */
import { Link } from "@/components/site/LocalLink";
import { destinationPath } from "@/lib/routes/paths";
import type { AirportParkRow } from "@/lib/data/airportPark";

const linkCls = "font-semibold text-primary underline underline-offset-4";

/** minutes is always a multiple of 30 (see driveBand() in airportPark.ts): "1½", "2", "½" ... */
function hourLabel(minutes: number): string {
  const whole = Math.floor(minutes / 60);
  const half = minutes % 60 === 30;
  if (whole === 0) return "½";
  return half ? `${whole}½` : `${String(whole)}`;
}

function formatDrive(a: { driveBandMinutes: [number, number]; longHaul: boolean }, locale: "en" | "de"): string {
  const [low, high] = a.driveBandMinutes;
  const unit = locale === "de" ? "Std." : "h";
  if (a.longHaul) {
    const hours = Math.max(1, Math.floor(low / 60));
    return locale === "de" ? `mehr als ${hours} Stunden` : `more than ${hours} hours`;
  }
  return `${hourLabel(low)}–${hourLabel(high)} ${unit}`;
}

const TEXT = {
  en: {
    estimate: "estimate",
    plannerLink: "View in the trip planner",
    th: ["Park", "Airport", "Approx. drive", "Trip planner"],
    noPlanner: "—",
    footnote: "Times are typical drive times to the main entrance area; they vary with season, traffic and entrance used. Check NPS for road closures.",
  },
  de: {
    estimate: "Schätzung",
    plannerLink: "Im Reiseplaner ansehen",
    th: ["Park", "Flughafen", "Ungef. Fahrzeit", "Reiseplaner"],
    noPlanner: "—",
    footnote: "Die Fahrzeiten gelten typischerweise bis zum Haupteingang; sie variieren je nach Saison, Verkehr und genutztem Eingang. Aktuelle Straßensperrungen bitte beim NPS prüfen.",
  },
} as const;

function ParkCell({ row }: { row: AirportParkRow }) {
  return (
    <>
      {row.place.name ? <Link to={destinationPath(row.place.slug)} className={linkCls}>{row.place.name}</Link> : <span>{row.place.fallbackLabel}</span>}
      {row.note && <span className="text-muted-foreground"> ({row.note})</span>}
    </>
  );
}

function DriveCell({ row, locale }: { row: AirportParkRow; locale: "en" | "de" }) {
  const t = TEXT[locale];
  return (
    <>
      {formatDrive(row.airport, locale)} <span className="text-muted-foreground">({t.estimate})</span>
    </>
  );
}

function PlannerCell({ row, locale }: { row: AirportParkRow; locale: "en" | "de" }) {
  const t = TEXT[locale];
  if (!row.plannerLinkable) return <span className="text-muted-foreground">{t.noPlanner}</span>;
  return <Link to="/national-park-trip-planner" className={linkCls}>{t.plannerLink}</Link>;
}

export function AirportParkTable({ rows, locale }: { rows: AirportParkRow[]; locale: "en" | "de" }) {
  const t = TEXT[locale];
  return (
    <div>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
            <tr>{t.th.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} data-airport-park-row={r.slug} className="border-b border-border align-top">
                <td className="whitespace-nowrap px-3 py-2"><ParkCell row={r} /></td>
                <td className="whitespace-nowrap px-3 py-2">{r.airport.iata} ({r.airport.name})</td>
                <td className="whitespace-nowrap px-3 py-2"><DriveCell row={r} locale={locale} /></td>
                <td className="whitespace-nowrap px-3 py-2"><PlannerCell row={r} locale={locale} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{t.footnote}</p>
    </div>
  );
}

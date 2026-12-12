/**
 * airport-guide-1: the "/airport-to-park" page's table -- one row per US national park, derived from
 * src/data/airport-park.json (see scripts/audits/airport-guide-1/report.md for how; every drive time is
 * a disclosed estimate, never a stored real drive time or live traffic figure). Shared by the EN and DE
 * routes via a `locale` prop (the data and row set are identical; only the surrounding text differs).
 * Server-rendered plain HTML, no client JS.
 */
import { Link } from "@/components/site/LocalLink";
import { destinationPath } from "@/lib/routes/paths";
import type { AirportParkRow } from "@/lib/data/airportPark";

const linkCls = "font-semibold text-primary underline underline-offset-4";

function formatDrive(minutes: number, locale: "en" | "de"): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "de") return h ? `${h} Std${m ? ` ${m} Min` : ""}` : `${m} Min`;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}

const TEXT = {
  en: {
    estimate: "estimate",
    plannerLink: "View in the trip planner",
    th: ["Park", "Airports", "Approx. drive", "Trip planner"],
    noPlanner: "—",
  },
  de: {
    estimate: "Schätzung",
    plannerLink: "Im Reiseplaner ansehen",
    th: ["Park", "Flughäfen", "Ungef. Fahrzeit", "Reiseplaner"],
    noPlanner: "—",
  },
} as const;

function ParkCell({ row }: { row: AirportParkRow }) {
  return (
    <>
      {row.places.map((p, i) => (
        <span key={p.slug}>
          {i > 0 && " & "}
          {p.name ? <Link to={destinationPath(p.slug)} className={linkCls}>{p.name}</Link> : <span>{p.fallbackLabel}</span>}
        </span>
      ))}
    </>
  );
}

function AirportsCell({ row }: { row: AirportParkRow }) {
  return <>{row.airports.map((a) => `${a.iata} (${a.name})`).join("; ")}</>;
}

function DriveCell({ row, locale }: { row: AirportParkRow; locale: "en" | "de" }) {
  const t = TEXT[locale];
  return <>{row.airports.map((a) => formatDrive(a.approxDriveMinutes, locale)).join("; ")} <span className="text-muted-foreground">({t.estimate})</span></>;
}

function PlannerCell({ row, locale }: { row: AirportParkRow; locale: "en" | "de" }) {
  const t = TEXT[locale];
  if (!row.plannerLinkable) return <span className="text-muted-foreground">{t.noPlanner}</span>;
  return <Link to="/national-park-trip-planner" className={linkCls}>{t.plannerLink}</Link>;
}

export function AirportParkTable({ rows, locale }: { rows: AirportParkRow[]; locale: "en" | "de" }) {
  const t = TEXT[locale];
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
        <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
          <tr>{t.th.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.npsCode} data-airport-park-row={r.npsCode} className="border-b border-border align-top">
              <td className="whitespace-nowrap px-3 py-2"><ParkCell row={r} /></td>
              <td className="px-3 py-2"><AirportsCell row={r} /></td>
              <td className="whitespace-nowrap px-3 py-2"><DriveCell row={r} locale={locale} /></td>
              <td className="whitespace-nowrap px-3 py-2"><PlannerCell row={r} locale={locale} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

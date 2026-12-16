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
import { CiteThisData } from "@/components/guides/CiteThisData";
import { airportCsv } from "@/components/guides/tableCsv";
import { SITE_ORIGIN } from "@/config/site";
import { formatDriveBand, type AirportParkRow } from "@/lib/data/airportPark";

const linkCls = "font-semibold text-primary underline underline-offset-4";

const TEXT = {
  en: {
    estimate: "estimate",
    plannerLink: "View in the trip planner",
    citeTitle: (n: number) => `Nearest airport and approximate drive time for ${n} US national parks`,
    citeDetail: "Drive times are estimates to the main entrance area.",
    csvName: "us-national-park-airports.csv",
    path: "/airport-to-park",
    th: ["Park", "Airport", "Approx. drive", "Trip planner"],
    noPlanner: "—",
    footnote: "Times are typical drive times to the main entrance area; they vary with season, traffic and entrance used. Check NPS for road closures.",
  },
  de: {
    estimate: "Schätzung",
    plannerLink: "Im Reiseplaner ansehen",
    citeTitle: (n: number) => `Nächster Flughafen und ungefähre Fahrzeit für ${n} US-Nationalparks`,
    citeDetail: "Die Fahrzeiten sind Schätzungen bis zum Haupteingang.",
    csvName: "us-nationalparks-flughaefen.csv",
    path: "/de/airport-to-park",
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
      {formatDriveBand(row.airport, locale)} <span className="text-muted-foreground">({t.estimate})</span>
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
      <CiteThisData
        locale={locale}
        title={t.citeTitle(rows.length)}
        url={`${SITE_ORIGIN}${t.path}`}
        detail={t.citeDetail}
        csvName={t.csvName}
        csv={airportCsv(rows, locale, `${SITE_ORIGIN}${t.path}`)}
      />
    </div>
  );
}

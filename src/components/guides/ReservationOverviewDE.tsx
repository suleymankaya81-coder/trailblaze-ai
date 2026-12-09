/**
 * de-asset-1: "Reservierung in US-Nationalparks" -- German-only overview on the no-reservation hub.
 * Every row comes from a dated official NPS statement in src/data/park-facts/<slug>.json
 * (src/lib/data/reservationOverview.ts); a park without a dated statement never appears here.
 * Server-rendered (no client fetch, no layout shift): table + citation box are plain HTML.
 */
import { ArrowUpRight } from "lucide-react";
import { T } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";
import { destinationPath } from "@/lib/routes/paths";
import { SITE_ORIGIN } from "@/config/site";
import type { ReservationRow, ReservationStatus } from "@/lib/data/reservationOverview";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

const STATUS_LABEL: Record<ReservationStatus, string> = {
  "timed-entry": "Zeitfenster-Ticket",
  "vehicle-reservation": "Fahrzeugreservierung",
  shuttle: "Shuttle",
  none: "Keine",
};

/** "2026-11-30" -> "30.11.2026" (German date order; the ISO value itself is the dated fact, only the display differs). */
function formatDe(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

const HUB_URL_DE = `${SITE_ORIGIN}/de/no-reservation`;

function CitationBox({ rows }: { rows: ReservationRow[] }) {
  const latest = [...rows].map((r) => r.checkedOn).sort().at(-1)!;
  const plain = `WildParkRoutes: Reservierung in US-Nationalparks. Stand: ${formatDe(latest)}. ${HUB_URL_DE}`;
  const html = `<a href="${HUB_URL_DE}">WildParkRoutes: Reservierung in US-Nationalparks</a>`;
  return (
    <div className="mt-6 rounded-lg border border-border bg-card p-4 text-sm">
      <p className="mb-2 font-semibold text-foreground"><T>Diese Übersicht zitieren</T></p>
      <label className="mb-3 block">
        <span className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground"><T>Als Text</T></span>
        <textarea readOnly rows={2} value={plain} onFocus={(e) => e.currentTarget.select()} className="w-full resize-none rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground"><T>Als HTML-Link</T></span>
        <textarea readOnly rows={2} value={html} onFocus={(e) => e.currentTarget.select()} className="w-full resize-none rounded border border-border bg-background p-2 font-mono text-xs text-foreground" />
      </label>
    </div>
  );
}

export function ReservationOverviewDE({ rows }: { rows: ReservationRow[] }) {
  if (!rows.length) return null;
  return (
    <section id="reservierung-us-nationalparks" className="mb-12 border-b border-border pb-10">
      <h2 className="mb-3 font-display text-2xl text-foreground"><T>Reservierung in US-Nationalparks</T></h2>
      <p className="mb-5 max-w-3xl text-base leading-relaxed text-foreground/90">
        <T>Manche US-Nationalparks verlangen ein Zeitfenster-Ticket, eine Fahrzeugreservierung oder einen Shuttle-Platz für die Einreise; andere brauchen keine Reservierung.</T>{" "}
        <T>Diese Regeln ändern sich; prüfen Sie vor der Reise die offizielle Seite.</T>{" "}
        <Link to="/data-sources" className={linkCls}><T>Unsere Datenquellen</T></Link>
        <T>.</T>
      </p>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="sticky top-20 z-10 border-b border-border bg-background text-xs uppercase tracking-wider text-muted-foreground md:top-24">
            <tr>
              {["Park", "Reservierung nötig?", "Zeitraum", "Quelle", "Geprüft am"].map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold"><T>{h}</T></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} data-reservation-row={r.slug} className="border-b border-border">
                <td className="whitespace-nowrap px-3 py-2"><Link to={destinationPath(r.slug)} className={linkCls}>{r.name}</Link></td>
                <td className="whitespace-nowrap px-3 py-2" title={r.statementEn}><T>{STATUS_LABEL[r.status]}</T></td>
                <td className="whitespace-nowrap px-3 py-2">{r.period ?? "–"}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <a href={r.sourceUrl} {...ext} className={`inline-flex items-center gap-0.5 ${linkCls}`}>
                    {new URL(r.sourceUrl).host.replace(/^www\./, "")}<ArrowUpRight className="h-3 w-3" aria-hidden />
                  </a>
                </td>
                <td className="whitespace-nowrap px-3 py-2">{formatDe(r.checkedOn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CitationBox rows={rows} />
    </section>
  );
}

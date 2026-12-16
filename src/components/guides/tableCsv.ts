/**
 * link-magnet-1: CSV text for the two reference tables (/no-reservation entry rules, /airport-to-park),
 * built from the SAME rows and label helpers the visible tables use, so a downloaded file can never say
 * something the page does not (a rule without a quote stays "Not stated", a conflict row keeps both NPS
 * quotes and both links, drive times stay a labelled estimate band). The last column names the page the
 * data came from, so the source travels with the file. Pure and browser-safe.
 */
import { activityLine, type AccessRow, type AccessRule, type AccessSections } from "@/lib/data/accessRules";
import { formatDriveBand, type AirportParkRow } from "@/lib/data/airportPark";
import { formatChecked, withYear } from "@/components/guides/AccessTable";
import { ENTRY_LABEL_DE, activityLineDe, formatDe, withYearDe } from "@/components/guides/AccessTableDE";

type Loc = "en" | "de";

/** RFC 4180: every field quoted, quotes doubled, CRLF rows. A leading = + - @ is neutralised for spreadsheets. */
export function toCsv(rows: string[][]): string {
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  return rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

function allRows(s: AccessSections): AccessRow[] {
  return [...s.required, ...s.conflicting, ...s.notRequired, ...s.noneListed];
}

/** Newest "checked" date among the table's rows (ISO), shown in the citation. */
export function latestChecked(s: AccessSections): string {
  return allRows(s).map((r) => r.checkedAt).sort().at(-1) ?? "";
}

const ACCESS_HEAD: Record<Loc, string[]> = {
  en: ["Park", "Entry rule", "NPS wording", "Activities with their own permit/ticket", "Camping / backcountry", "Official source", "Second official source", "Checked", "Table source"],
  de: ["Park", "Einreiseregel", "NPS-Originaltext (Englisch)", "Aktivitäten mit eigener Genehmigung/Ticket", "Camping / Backcountry", "Offizielle Quelle", "Zweite offizielle Quelle", "Geprüft am", "Quelle der Tabelle"],
};
const CONFLICT: Record<Loc, string> = { en: "NPS pages disagree", de: "NPS-Seiten widersprüchlich" };

export function accessCsv(sections: AccessSections, locale: Loc, pageUrl: string): string {
  const de = locale === "de";
  const line = (r: AccessRule) => (de ? withYearDe(activityLineDe(r), r) : withYear(activityLine(r), r));
  const body = allRows(sections).map((row) => {
    const park = row.places.map((p) => p.name ?? p.fallbackLabel).join(" & ");
    const checked = de ? formatDe(row.checkedAt) : formatChecked(row.checkedAt);
    const rest = [row.activities.map(line).join("; "), row.camping.map(line).join("; ")];
    if (row.conflictRules) {
      const [a, b] = row.conflictRules;
      return [park, CONFLICT[locale], `${a.quote ?? ""} / ${b.quote ?? ""}`, ...rest, a.source_url ?? "", b.source_url ?? "", checked, pageUrl];
    }
    const base = de ? (ENTRY_LABEL_DE[row.entryLabel] ?? row.entryLabel) : row.entryLabel;
    const label = row.entryRule ? (de ? withYearDe(base, row.entryRule) : withYear(base, row.entryRule)) : base;
    return [park, label, row.entryRule?.quote ?? "", ...rest, row.sourceUrl ?? "", "", checked, pageUrl];
  });
  return toCsv([ACCESS_HEAD[locale], ...body]);
}

const AIRPORT_HEAD: Record<Loc, string[]> = {
  en: ["Park", "Note", "Airport code", "Airport", "Approx. drive (estimate)", "Table source"],
  de: ["Park", "Hinweis", "Flughafencode", "Flughafen", "Ungef. Fahrzeit (Schätzung)", "Quelle der Tabelle"],
};

export function airportCsv(rows: AirportParkRow[], locale: Loc, pageUrl: string): string {
  const body = rows.map((r) => [r.place.name ?? r.place.fallbackLabel, r.note ?? "", r.airport.iata, r.airport.name, formatDriveBand(r.airport, locale), pageUrl]);
  return toCsv([AIRPORT_HEAD[locale], ...body]);
}

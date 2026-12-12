/**
 * access-table-1: German version of AccessTable.tsx -- same data, same structure, German copy. The NPS
 * quotes themselves stay in English (labelled "Originaltext der NPS (Englisch)"); only the surrounding
 * text is translated. See AccessTable.tsx for the shared data model and section logic.
 */
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site/LocalLink";
import { destinationPath } from "@/lib/routes/paths";
import { activityLine, type AccessRow, type AccessSections, type AccessRule, seasonNoteFor } from "@/lib/data/accessRules";

const ext = { target: "_blank", rel: "noopener" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

const ACTIVITY_VERB_DE: Record<string, string> = {
  "none needed": "nicht nötig",
  recommended: "empfohlen",
  "timed entry reservation": "Zeitfenster-Reservierung erforderlich",
  "vehicle reservation": "Fahrzeugreservierung erforderlich",
  "parking tag": "Parkschein erforderlich",
  permit: "Genehmigung erforderlich",
  ticket: "Ticket erforderlich",
  shuttle: "Shuttle erforderlich",
  "advance booking": "Vorab-Buchung erforderlich",
  required: "erforderlich",
};

function activityLineDe(rule: AccessRule): string {
  const en = activityLine(rule);
  const [label, verb] = en.split(/: (.+)/);
  return `${label}: ${ACTIVITY_VERB_DE[verb.toLowerCase()] ?? verb}`;
}

/** "2026-12-12" -> "12.12.2026" (German date order, matching the rest of the DE site). */
function formatDe(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

function hostOf(url: string): string {
  return new URL(url).host.replace(/^www\./, "");
}

function SeasonFootnoteDe({ rule }: { rule: AccessRule }) {
  const note = seasonNoteFor(rule);
  if (note === "named") return <p className="mt-0.5 text-[11px] text-muted-foreground">NPS-Seite nennt Saison {rule.season_year}; Termine für {rule.season_year! + 1} sind möglicherweise noch nicht veröffentlicht.</p>;
  if (note === "year-not-stated") return <p className="mt-0.5 text-[11px] text-muted-foreground">Jahr auf der NPS-Seite nicht angegeben</p>;
  return null;
}

function ParkCell({ row }: { row: AccessRow }) {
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

function quoteItems(row: AccessRow): { label: string; rule: AccessRule }[] {
  return [
    ...(row.entryRule?.quote ? [{ label: "Park entry", rule: row.entryRule }] : []),
    ...row.activities.filter((r) => r.quote).map((r) => ({ label: r.applies_to, rule: r })),
    ...row.camping.filter((r) => r.quote).map((r) => ({ label: r.applies_to, rule: r })),
  ];
}

function QuoteDetailsDe({ row }: { row: AccessRow }) {
  const items = quoteItems(row);
  if (!items.length) return null;
  return (
    <details className="mt-1">
      <summary className="cursor-pointer text-xs font-medium text-primary">NPS-Originaltext anzeigen (Englisch)</summary>
      <ul className="mt-2 space-y-3 border-l border-border pl-3">
        {items.map((it, i) => (
          <li key={i} className="text-xs text-foreground/90">
            <p className="mb-0.5 font-semibold text-foreground">{it.label}</p>
            <p className="italic">&ldquo;{it.rule.quote}&rdquo;</p>
            <a href={it.rule.source_url!} {...ext} className={`${linkCls} text-xs`}>{hostOf(it.rule.source_url!)}</a>
            <SeasonFootnoteDe rule={it.rule} />
          </li>
        ))}
      </ul>
    </details>
  );
}

const ENTRY_LABEL_DE: Record<string, string> = {
  "Not required": "Nicht erforderlich",
  Recommended: "Empfohlen",
  "Not stated": "Nicht angegeben",
  "Timed entry reservation": "Zeitfenster-Reservierung",
  "Vehicle reservation": "Fahrzeugreservierung",
  "Parking tag": "Parkschein",
  Permit: "Genehmigung",
  Ticket: "Ticket",
  Shuttle: "Shuttle",
  "Advance booking": "Vorab-Buchung",
  Required: "Erforderlich",
};

function EntryCellDe({ row }: { row: AccessRow }) {
  if (row.conflictRules) {
    const [a, b] = row.conflictRules;
    return (
      <div className="min-w-[220px]">
        <p className="mb-1 font-semibold text-foreground">⚠ NPS-Seiten widersprüchlich</p>
        <ul className="space-y-2 text-xs">
          {[a, b].map((r, i) => (
            <li key={i}>
              <p className="italic text-foreground/90">&ldquo;{r.quote}&rdquo;</p>
              <a href={r.source_url!} {...ext} className={`${linkCls} text-xs`}>{hostOf(r.source_url!)}</a>
              <SeasonFootnoteDe rule={r} />
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-xs font-medium text-foreground">Vor der Reise die offizielle NPS-Seite prüfen.</p>
      </div>
    );
  }
  return (
    <div>
      <span>{ENTRY_LABEL_DE[row.entryLabel] ?? row.entryLabel}</span>
      <QuoteDetailsDe row={row} />
    </div>
  );
}

function ActivityCellDe({ rules }: { rules: AccessRule[] }) {
  if (!rules.length) return <span className="text-muted-foreground">—</span>;
  return <>{rules.map((r) => activityLineDe(r)).join("; ")}</>;
}

function SourceCellDe({ row }: { row: AccessRow }) {
  if (row.conflictRules) {
    return (
      <>
        <span className="text-muted-foreground">Quellen links</span>
        <div className="text-xs text-muted-foreground">geprüft am {formatDe(row.checkedAt)}</div>
      </>
    );
  }
  if (!row.sourceUrl) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      <a href={row.sourceUrl} {...ext} className={`inline-flex items-center gap-0.5 ${linkCls}`}>
        {hostOf(row.sourceUrl)}<ArrowUpRight className="h-3 w-3" aria-hidden />
      </a>
      <div className="text-xs text-muted-foreground">geprüft am {formatDe(row.checkedAt)}</div>
    </>
  );
}

function SectionDe({ id, heading, rows }: { id: string; heading: string; rows: AccessRow[] }) {
  if (!rows.length) return null;
  return (
    <div className="mb-8">
      <h3 id={id} className="mb-2 text-base font-semibold text-foreground">{heading} <span className="font-normal text-muted-foreground">({rows.length})</span></h3>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              {["Park", "Einreiseregel", "Aktivitäten mit eigener Genehmigung/Ticket", "Camping / Backcountry", "Offizielle Quelle"].map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.npsCode} data-access-row={r.npsCode} className="border-b border-border align-top">
                <td className="whitespace-nowrap px-3 py-2"><ParkCell row={r} /></td>
                <td className="px-3 py-2"><EntryCellDe row={r} /></td>
                <td className="px-3 py-2"><ActivityCellDe rules={r.activities} /></td>
                <td className="px-3 py-2"><ActivityCellDe rules={r.camping} /></td>
                <td className="whitespace-nowrap px-3 py-2"><SourceCellDe row={r} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SeashoreNoteDe({ row }: { row: AccessRow }) {
  const p = row.places[0];
  const name = p.name ? <Link to={destinationPath(p.slug)} className={linkCls}>{p.name}</Link> : p.fallbackLabel;
  return (
    <p className="mt-6 max-w-3xl text-sm text-muted-foreground">
      {name} ist eine National Seashore und kein Nationalpark, daher steht sie nicht in der obigen Tabelle. Die NPS-Seiten, die wir geprüft haben ({formatDe(row.checkedAt)}), nennen für sie keine Einreise-Reservierungsregel.
    </p>
  );
}

export function AccessTableDE({ sections }: { sections: AccessSections }) {
  const total = sections.required.length + sections.conflicting.length + sections.notRequired.length + sections.noneListed.length;
  if (!total) return null;
  return (
    <section id="access-rules" className="mb-12 border-b border-border pb-10">
      <h2 className="mb-3 font-display text-2xl text-foreground">Einreise- und Reservierungsregeln für {total} US-Nationalparks</h2>
      <p className="mb-6 max-w-3xl text-base leading-relaxed text-foreground/90">
        Diese Tabelle zeigt die Einreise-, Zeitfenster-, Park- und Genehmigungsregeln, die der National Park Service für {total} US-Nationalparks nennt, sowie Aktivitäten innerhalb der Parks, die eine eigene Genehmigung oder ein eigenes Ticket brauchen. Die Regeln ändern sich; jede Zeile verlinkt die offizielle NPS-Seite und zeigt das Datum, an dem wir sie geprüft haben.
      </p>
      <SectionDe id="access-required" heading="Reservierung, Zeitfenster oder Parkschein nötig" rows={sections.required} />
      <SectionDe id="access-conflict" heading="NPS-Seiten widersprüchlich" rows={sections.conflicting} />
      <SectionDe id="access-not-required" heading="NPS: keine Reservierung zur Einreise nötig" rows={sections.notRequired} />
      <SectionDe id="access-none-listed" heading="Auf den gelesenen NPS-Seiten nicht angegeben — vor der Reise prüfen" rows={sections.noneListed} />
      {sections.seashore && <SeashoreNoteDe row={sections.seashore} />}
    </section>
  );
}

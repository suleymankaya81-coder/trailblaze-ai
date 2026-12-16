/**
 * access-table-1: entry/reservation rules table on the English /no-reservation hub -- 60 NPS-reviewed US
 * national parks, grouped into the 4 sections the task defines. Every quote is verbatim NPS wording with
 * its own source link and retrieval date (no paraphrasing, no "safe"/"guaranteed"/"always up to date"
 * claims). Server-rendered plain HTML; <details> works without JS.
 */
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site/LocalLink";
import { destinationPath } from "@/lib/routes/paths";
import { CiteThisData } from "@/components/guides/CiteThisData";
import { accessCsv, latestChecked } from "@/components/guides/tableCsv";
import { SITE_ORIGIN } from "@/config/site";
import { activityLine, totalParkSlugs, type AccessRow, type AccessSections, type AccessRule, seasonNoteFor, yearSuffixFor } from "@/lib/data/accessRules";

const ext = { target: "_blank", rel: "noopener" } as const;
const linkCls = "font-semibold text-primary underline underline-offset-4";

/** "2026-12-12" -> "12 Dec 2026". */
export function formatChecked(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d} ${months[m - 1]} ${y}`;
}

function hostOf(url: string): string {
  return new URL(url).host.replace(/^www\./, "");
}

/** "Not required" + 2026 (not_required) -> "Not required in 2026"; "Timed entry reservation" + 2026 (required) -> "Timed entry reservation (2026 season)". */
export function withYear(label: string, rule: Pick<AccessRule, "status" | "season_year">): string {
  const s = yearSuffixFor(rule);
  if (!s) return label;
  return s.mode === "in" ? `${label} in ${s.year}` : `${label} (${s.year} season)`;
}

function SeasonFootnote({ rule }: { rule: AccessRule }) {
  const note = seasonNoteFor(rule);
  if (note === "named") return <p className="mt-0.5 text-[11px] text-muted-foreground">NPS page names season {rule.season_year}; {rule.season_year! + 1} dates may not be published yet.</p>;
  if (note === "year-not-stated") return <p className="mt-0.5 text-[11px] text-muted-foreground">Year not stated on the NPS page</p>;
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

/** The park_entry quote, if any, plus every activity/camping quote -- all of a row's sourced wording in one place. */
function quoteItems(row: AccessRow): { label: string; rule: AccessRule }[] {
  return [
    ...(row.entryRule?.quote ? [{ label: row.entryRule.applies_to, rule: row.entryRule }] : []),
    ...row.activities.filter((r) => r.quote).map((r) => ({ label: r.applies_to, rule: r })),
    ...row.camping.filter((r) => r.quote).map((r) => ({ label: r.applies_to, rule: r })),
  ];
}

function QuoteDetails({ row }: { row: AccessRow }) {
  const items = quoteItems(row);
  if (!items.length) return null;
  return (
    <details className="mt-1">
      <summary className="cursor-pointer text-xs font-medium text-primary">Show NPS wording</summary>
      <ul className="mt-2 space-y-3 border-l border-border pl-3">
        {items.map((it, i) => (
          <li key={i} className="text-xs text-foreground/90">
            <p className="mb-0.5 font-semibold text-foreground">{it.label}</p>
            <p className="italic">&ldquo;{it.rule.quote}&rdquo;</p>
            <a href={it.rule.source_url!} {...ext} className={`${linkCls} text-xs`}>{hostOf(it.rule.source_url!)}</a>
            <SeasonFootnote rule={it.rule} />
          </li>
        ))}
      </ul>
    </details>
  );
}

function EntryCell({ row }: { row: AccessRow }) {
  if (row.conflictRules) {
    const [a, b] = row.conflictRules;
    return (
      <div className="min-w-[220px]">
        <p className="mb-1 font-semibold text-foreground">⚠ NPS pages disagree</p>
        <ul className="space-y-2 text-xs">
          {[a, b].map((r, i) => (
            <li key={i}>
              <p className="italic text-foreground/90">&ldquo;{r.quote}&rdquo;</p>
              <a href={r.source_url!} {...ext} className={`${linkCls} text-xs`}>{hostOf(r.source_url!)}</a>
              <SeasonFootnote rule={r} />
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-xs font-medium text-foreground">Check the official NPS page before you go.</p>
      </div>
    );
  }
  return (
    <div>
      <span>{row.entryRule ? withYear(row.entryLabel, row.entryRule) : row.entryLabel}</span>
      <QuoteDetails row={row} />
    </div>
  );
}

function ActivityCell({ rules }: { rules: AccessRule[] }) {
  if (!rules.length) return <span className="text-muted-foreground">—</span>;
  return <>{rules.map((r) => withYear(activityLine(r), r)).join("; ")}</>;
}

function SourceCell({ row }: { row: AccessRow }) {
  if (row.conflictRules) {
    return (
      <>
        <span className="text-muted-foreground">See sources at left</span>
        <div className="text-xs text-muted-foreground">checked {formatChecked(row.checkedAt)}</div>
      </>
    );
  }
  if (!row.sourceUrl) return <span className="text-muted-foreground">—</span>;
  return (
    <>
      <a href={row.sourceUrl} {...ext} className={`inline-flex items-center gap-0.5 ${linkCls}`}>
        {hostOf(row.sourceUrl)}<ArrowUpRight className="h-3 w-3" aria-hidden />
      </a>
      <div className="text-xs text-muted-foreground">checked {formatChecked(row.checkedAt)}</div>
    </>
  );
}

function Section({ id, heading, rows }: { id: string; heading: string; rows: AccessRow[] }) {
  if (!rows.length) return null;
  return (
    <div className="mb-8">
      <h3 id={id} className="mb-2 text-base font-semibold text-foreground">{heading} <span className="font-normal text-muted-foreground">({rows.length})</span></h3>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              {["Park", "Entry rule", "Activities with their own permit/ticket", "Camping / backcountry", "Official source"].map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.npsCode} data-access-row={r.npsCode} className="border-b border-border align-top">
                <td className="whitespace-nowrap px-3 py-2"><ParkCell row={r} /></td>
                <td className="px-3 py-2"><EntryCell row={r} /></td>
                <td className="px-3 py-2"><ActivityCell rules={r.activities} /></td>
                <td className="px-3 py-2"><ActivityCell rules={r.camping} /></td>
                <td className="whitespace-nowrap px-3 py-2"><SourceCell row={r} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SeashoreNote({ row }: { row: AccessRow }) {
  const p = row.places[0];
  const name = p.name ? <Link to={destinationPath(p.slug)} className={linkCls}>{p.name}</Link> : p.fallbackLabel;
  return (
    <p className="mt-6 max-w-3xl text-sm text-muted-foreground">
      {name} is a National Seashore, not a national park, so it is not listed in the table above. The NPS pages we read ({formatChecked(row.checkedAt)}) do not state a park-entry reservation rule for it.
    </p>
  );
}

export function AccessTable({ sections }: { sections: AccessSections }) {
  const total = totalParkSlugs(sections);
  if (!total) return null;
  return (
    <section id="access-rules" className="mb-12 border-b border-border pb-10">
      <h2 className="mb-3 font-display text-2xl text-foreground">Entry &amp; reservation rules for {total} US national parks</h2>
      <p className="mb-6 max-w-3xl text-base leading-relaxed text-foreground/90">
        This table shows the entry, timed-entry, parking and permit rules the National Park Service states for {total} US national parks, plus which activities inside each park need their own permit or ticket. Rules change; every row links to the official NPS page and shows the date we checked.
      </p>
      <Section id="access-required" heading="Reservation, timed entry or parking tag needed" rows={sections.required} />
      <Section id="access-conflict" heading="NPS pages disagree" rows={sections.conflicting} />
      <Section id="access-not-required" heading="NPS states no reservation is needed to enter" rows={sections.notRequired} />
      <Section id="access-none-listed" heading="Not stated on the NPS pages we read — check before you go" rows={sections.noneListed} />
      {sections.seashore && <SeashoreNote row={sections.seashore} />}
      <CiteThisData
        locale="en"
        title={`Entry & reservation rules for ${total} US national parks`}
        url={`${SITE_ORIGIN}/no-reservation`}
        detail={`Rules quoted from National Park Service pages, checked ${formatChecked(latestChecked(sections))}.`}
        csvName="us-national-park-entry-rules.csv"
        csv={accessCsv(sections, "en", `${SITE_ORIGIN}/no-reservation`)}
      />
      <p className="mt-6 text-sm">
        <Link to="/airport-to-park" className={linkCls}>Which airport to fly into for each national park →</Link>
      </p>
    </section>
  );
}

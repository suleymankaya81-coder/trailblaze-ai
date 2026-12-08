/**
 * Park alerts (safety information): read only via the public view official_alerts_live (rows
 * retrieved within the last 24h -- see drizzle/migrations/0035_official_data_tables.sql), fetched
 * client-side AFTER the page renders so the SSR HTML never carries alert text, inside a collapsed
 * disclosure whose closed-state height never changes (no CLS from the fetch resolving).
 *
 * Shown verbatim: NPS's own title/description/category, never summarized or reworded, with the
 * source, the park's publish date and our retrieval time, and a link. Never "no alerts" or "safe"
 * wording -- an empty result shows only a link to check conditions on NPS.gov. Closure/Danger
 * categories sort first.
 */
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { T, useLocale } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { isUsParkSlug } from "@/lib/official/usParks";

type Alert = {
  external_id: string | null;
  category: string | null;
  title: string | null;
  description: string | null;
  url: string | null;
  published_at: string | null;
  retrieved_at: string | null;
};

export const SEVERE = /closure|danger/i;
const ROW_MIN_HEIGHT = 56; // fixed collapsed-row height so opening/loading never shifts layout above it

export function fmt(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

/** Closure/Danger categories first; stable otherwise. Exported so the sort order is unit-testable. */
export function sortAlertsBySeverity<T extends { category: string | null }>(alerts: T[]): T[] {
  return [...alerts].sort((a, b) => Number(SEVERE.test(b.category ?? "")) - Number(SEVERE.test(a.category ?? "")));
}

export function OfficialAlerts({ slug }: { slug: string }) {
  const locale = useLocale();
  const [status, setStatus] = useState<"idle" | "loading" | "loaded" | "error">("idle");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isUsParkSlug(slug)) return;
    let cancelled = false;
    setStatus("loading");
    supabase
      .from("official_alerts_live")
      .select("external_id, category, title, description, url, published_at, retrieved_at")
      .eq("place_slug", slug)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || !data) { setStatus("error"); return; }
        setAlerts(data);
        setStatus("loaded");
      });
    return () => { cancelled = true; };
  }, [slug]);

  if (!isUsParkSlug(slug)) return null;

  const ordered = sortAlertsBySeverity(alerts);

  return (
    <div data-official-alerts className="overflow-hidden rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-4 text-left font-semibold text-foreground"
        style={{ minHeight: ROW_MIN_HEIGHT }}
      >
        <span>
          <T>Park alerts</T>
          {status === "loaded" && ordered.length > 0 && ` (${ordered.length})`}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div className="border-t border-border px-4 py-4 text-sm">
          {locale !== "en" && <p className="mb-3 text-xs italic text-muted-foreground"><T>Official alerts are shown in the original English.</T></p>}
          {status === "loading" && <p className="text-muted-foreground"><T>Loading…</T></p>}
          {status === "error" && (
            <a href="https://www.nps.gov/planyourvisit/conditions.htm" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
              <T>Check current conditions on NPS.gov</T>
            </a>
          )}
          {status === "loaded" && ordered.length === 0 && (
            <a href="https://www.nps.gov/planyourvisit/conditions.htm" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">
              <T>Check current conditions on NPS.gov</T>
            </a>
          )}
          {status === "loaded" && ordered.length > 0 && (
            <ul className="space-y-4">
              {ordered.map((a) => (
                <li key={a.external_id ?? a.title} data-alert-category={a.category ?? undefined} className={SEVERE.test(a.category ?? "") ? "border-l-2 border-destructive pl-3" : "border-l-2 border-border pl-3"}>
                  {a.category && <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{a.category}</span>}
                  <p className="font-semibold text-foreground">{a.title}</p>
                  {a.description && <p className="mt-1 text-foreground/85">{a.description}</p>}
                  <p className="mt-2 text-xs text-muted-foreground">
                    <T>Source: National Park Service</T>
                    {fmt(a.published_at) && <> · {fmt(a.published_at)}</>}
                    {fmt(a.retrieved_at) && <> · <T>retrieved</T> {fmt(a.retrieved_at)}</>}
                    {a.url && <> · <a href={a.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4"><T>Official alert page</T></a></>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

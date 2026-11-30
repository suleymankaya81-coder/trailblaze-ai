import { useLocale } from "@/lib/i18n";
import { Plane } from "lucide-react";
import type { ArrivalService } from "@/lib/data/airports.server";

const TXT = {
  none: { en: (c: string) => `${c} has no scheduled passenger flights listed`, de: (c: string) => `Für ${c} sind keine Linienflüge verzeichnet`, fr: (c: string) => `Aucun vol régulier n'est répertorié pour ${c}` },
  title: { en: "Alternatives with scheduled flights", de: "Alternativen mit Linienflügen", fr: "Alternatives avec vols réguliers" },
  dist: { en: "distance", de: "Entfernung", fr: "distance" },
  source: { en: "Scheduled-service data: OurAirports", de: "Linienflugdaten: OurAirports", fr: "Données de vols réguliers : OurAirports" },
} as const;

/**
 * Shown only when the stored nearest airport has no scheduled service (OurAirports): the nearest two airports that
 * do, with a straight-line distance labelled "distance" (no drive time is stored for them, none is invented).
 */
export function ArrivalAlternatives({ arrival }: { arrival?: ArrivalService | null }) {
  const locale = useLocale();
  const l = (locale === "de" || locale === "fr" ? locale : "en") as "en" | "de" | "fr";
  if (!arrival || arrival.scheduled !== false || !arrival.alternatives.length) return null;
  return (
    <aside aria-label={TXT.title[l]} data-arrival-alternatives className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{TXT.none[l](arrival.code)}.</p>
      <p className="mt-1 text-sm font-semibold text-foreground">{TXT.title[l]}</p>
      <ul className="mt-2 space-y-1.5">
        {arrival.alternatives.map((a) => (
          <li key={a.code} className="flex items-center gap-2 text-sm text-foreground">
            <Plane className="h-4 w-4 shrink-0 text-sage-deep" aria-hidden />
            <span className="font-semibold">{a.code}</span> <span className="min-w-0 truncate">{a.name}</span>
            <span className="ml-auto whitespace-nowrap text-xs text-muted-foreground">{TXT.dist[l]} {new Intl.NumberFormat(l === "en" ? "en-US" : l === "de" ? "de-DE" : "fr-FR").format(a.km)} km</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">{TXT.source[l]} ({arrival.retrieved})</p>
    </aside>
  );
}

import { T } from "@/lib/i18n";
import { CheckCircle2 } from "lucide-react";
import { VrboExpediaItems } from "@/components/destination/VrboSearchWidget";

/** Partners ready for glamping-type stays. Hipcamp and Glamping Hub have placeholder adapters only (no configured
 *  affiliate ID), so they are not shown; see scripts/audits/traveler-1/report.md (F). */
export const GLAMPING_PARTNERS_READY = ["vrbo", "expedia"] as const;

const CHECKLIST = [
  "Check what the price includes: bedding, heating, bathroom and kitchen access.",
  "Look at the structure (cabin, yurt, safari tent) and whether it is heated for your dates.",
  "Read the cancellation and bad-weather policy before you pay.",
  "Confirm car access and the walk from the parking area with luggage.",
  "Check quiet hours, campfire rules and pet rules.",
];

/** Glamping guide stays block (F1): real configured partners as labelled search results + a how-to-choose list. */
export function GlampingStays({ name, slug }: { name: string; slug: string }) {
  return (
    <section id="stays" data-glamping-stays className="scroll-mt-40">
      <h2 className="mb-2 font-display text-2xl text-foreground"><T>{`Where to stay near ${name}`}</T></h2>
      <p className="mb-4 max-w-3xl text-sm text-muted-foreground"><T>These open partner search results for your dates; availability and prices are shown by the partner, not by us.</T></p>
      <div className="travel-card-row sm:grid-cols-2"><VrboExpediaItems destinationName={name} destinationSlug={slug} glamping /></div>
      <div className="mt-5 rounded-lg border border-border bg-card p-5">
        <p className="font-display text-lg text-foreground"><T>How to choose a glamping stay</T></p>
        <ul className="mt-3 space-y-2">
          {CHECKLIST.map((c) => <li key={c} className="flex gap-2 text-sm text-foreground/85"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-deep" aria-hidden /><T>{c}</T></li>)}
        </ul>
      </div>
    </section>
  );
}

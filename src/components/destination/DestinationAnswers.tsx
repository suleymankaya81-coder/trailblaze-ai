import { T, useLocale } from "@/lib/i18n";
import { ExternalLink } from "lucide-react";
import { Link } from "@/components/site/LocalLink";
import { placePageAnswers } from "@/lib/seo/visibleAnswers";
import type { DestinationView } from "@/lib/data/destinations.functions";

// The same helper feeds the FAQPage JSON-LD, so the markup mirrors exactly what is shown here.
export function DestinationAnswers({ dest }: { dest: DestinationView }) {
  const locale = useLocale();
  const guide = placePageAnswers(dest.slug, locale, { parkName: dest.name, npsUrl: dest.parkFacts?.park.nps_url ?? "", accessType: dest.accessType, facts: dest.pilotFacts, parkFacts: dest.parkFacts });
  if (!guide) return null;
  return <section aria-labelledby="travel-answers" className="border-y border-border py-7">
    <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="travel-answers" className="font-display text-2xl text-foreground"><T>A few things worth knowing</T></h2>
      <p className="text-xs text-muted-foreground">Access rules checked {guide.checkedOn} <T>· Recheck for your dates</T></p>
    </div>
    <dl className="grid gap-6 md:grid-cols-3">
      {guide.items.map(answer => <div key={answer.q} className="min-w-0">
        <dt className="text-sm font-semibold leading-relaxed text-foreground">{answer.q}</dt>
        <dd className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {answer.a}
          <a href={answer.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-3 flex w-fit items-center gap-1 text-xs font-semibold text-primary underline underline-offset-4"><T>Official park information</T><ExternalLink className="h-3 w-3" /></a>
          {answer.sourceUrl2 && <a href={answer.sourceUrl2} target="_blank" rel="noopener noreferrer" className="mt-2 flex w-fit items-center gap-1 text-xs font-semibold text-primary underline underline-offset-4"><T>Second official NPS page</T><ExternalLink className="h-3 w-3" /></a>}
          {answer.moreLink && <Link to={answer.moreLink.to} className="mt-2 block w-fit text-xs font-semibold text-primary underline underline-offset-4"><T>{answer.moreLink.label}</T> →</Link>}
        </dd>
      </div>)}
    </dl>
  </section>;
}

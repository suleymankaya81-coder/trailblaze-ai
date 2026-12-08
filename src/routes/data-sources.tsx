import { createFileRoute } from "@tanstack/react-router";
import { SITE_ORIGIN } from "@/config/site";
import { T } from "@/lib/i18n";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { getOfficialSources, type OfficialSourceView } from "@/lib/official/officialSources.server";

// English only for now (task official-ui-1 rule 6). Not linked from any hub; footer link + STATIC_PATHS only.
const description = "The official government and conservation-agency data sources WildParkRoutes uses: licence, attribution and how often each is refreshed.";

export const Route = createFileRoute("/data-sources")({
  loader: () => getOfficialSources(),
  head: () => ({
    meta: [
      { title: "Official Data Sources — WildParkRoutes" },
      { name: "description", content: description },
      { property: "og:title", content: "Official Data Sources — WildParkRoutes" },
      { property: "og:description", content: description },
      { property: "og:url", content: `${SITE_ORIGIN}/data-sources` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/data-sources` }],
  }),
  component: DataSourcesPage,
});

function SourceCard({ source }: { source: OfficialSourceView }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="text-lg font-semibold text-foreground">{source.name}</h3>
      <dl className="mt-3 space-y-2 text-sm">
        <div><dt className="inline font-semibold text-foreground"><T>Licence:</T> </dt><dd className="inline text-foreground/85">{source.licence ?? <T>Not specified by the source</T>}</dd></div>
        <div><dt className="inline font-semibold text-foreground"><T>Attribution:</T> </dt><dd className="inline text-foreground/85">{source.attribution ?? <T>Not specified by the source</T>}</dd></div>
        <div><dt className="inline font-semibold text-foreground"><T>Refresh interval:</T> </dt><dd className="inline text-foreground/85">{source.refreshInterval ?? <T>Not yet scheduled</T>}</dd></div>
        <div><dt className="inline font-semibold text-foreground"><T>Last verified:</T> </dt><dd className="inline text-foreground/85">{source.verifiedOn ?? <T>Not yet verified</T>}</dd></div>
      </dl>
      {source.termsUrl && (
        <a href={source.termsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-primary underline underline-offset-4">
          <T>Source terms</T>
        </a>
      )}
    </div>
  );
}

function DataSourcesPage() {
  const sources = Route.useLoaderData() as OfficialSourceView[];
  return (
    <StaticPageLayout eyebrow="Official data" title="Official data sources" lede="Where our official park facts, alerts and photos come from, and how we're allowed to use them.">
      <section>
        <p><T>Alerts refresh every 3 hours; always check the official site before you travel.</T></p>
        <p><T>Facts such as fees, campgrounds and visitor centers are refreshed on the schedule listed for each source below. Between refreshes, a page keeps showing its last retrieved facts with their retrieval date, never a live feed.</T></p>
      </section>
      {sources.length === 0 ? (
        <p className="text-muted-foreground"><T>Source list unavailable right now.</T></p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sources.map((s) => <SourceCard key={s.id} source={s} />)}
        </div>
      )}
    </StaticPageLayout>
  );
}

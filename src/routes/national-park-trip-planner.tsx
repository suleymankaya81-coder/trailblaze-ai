import type * as React from "react";
import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { Link } from "@/components/site/LocalLink";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PageHero } from "@/components/site/PageHero";
import { SectionHead } from "@/components/ui-kit";
import { T } from "@/lib/i18n";
import { getNationalParkIndex } from "@/lib/data/nationalParks.functions";
import { countryPath, destinationPath } from "@/lib/routes/paths";
import { breadcrumbScript, hubCrumbs } from "@/lib/seo/breadcrumbs";
import { SITE } from "@/lib/seo/flyDrive";
import { HUB_SEO } from "@/lib/seo/hubSeo";
import { groupParksByCountry, plannerLead } from "@/lib/seo/nationalParkPlanner";

const PATH = "/national-park-trip-planner";
const title = HUB_SEO.tripPlanner.title;
const description = HUB_SEO.tripPlanner.description;
const crumbs = hubCrumbs("National Park Trip Planner", PATH);

// Same order as the booking path on every place page.
const STEPS = [
  { title: "Choose a park", text: "Start from the list below or browse every place by country. Each park page opens with its map and a day-by-day plan.", to: "/destinations", action: "Browse by country" },
  { title: "Find your arrival airport", text: "Fly & Drive guides name the closest airport, the drive time to the park and where to sleep the first night.", to: "/fly-and-drive", action: "Fly & Drive guides" },
  { title: "Pick a vehicle", text: "Compare a rental car with a campervan or motorhome, and see campgrounds and RV parks for places that suit an RV.", to: "/rv-camping", action: "RV & camping guides" },
  { title: "Check entry rules", text: "Some parks need a timed-entry reservation or permit. See the rules and backup plans before you book stays.", to: "/no-reservation", action: "Reservation guides" },
  { title: "Link several parks", text: "Road trip loops join parks into one route with days per stop and drive distances, and return to your arrival airport.", to: "/road-trips", action: "Road trip loops" },
  { title: "Pack the essentials", text: "Each park page ends with a short list of trip essentials matched to its climate and activities.", to: "/gear", action: "Gear Shop" },
] as const;

const loadPage = () => getNationalParkIndex();

export const Route = createFileRoute("/national-park-trip-planner")({
  loader: loadPage,
  head: ({ loaderData }) => ({
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.cover?.startsWith("https://") ? [{ property: "og:image", content: loaderData.cover }, { name: "twitter:image", content: loaderData.cover }] : []),
      { property: "og:url", content: `${SITE}${PATH}` },
    ],
    links: [{ rel: "canonical", href: `${SITE}${PATH}` }],
    scripts: [breadcrumbScript(crumbs)],
  }),
  component: PlannerPage,
  errorComponent: () => <div className="container-page py-20"><T>The park list could not be loaded. Please try again.</T></div>,
  notFoundComponent: () => <div className="container-page py-20"><T>Page not found.</T></div>,
});

function PlannerPage(): React.ReactElement {
  const { parks, cover } = useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>;
  const groups = groupParksByCountry(parks);
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHero crumbs={crumbs} {...(cover ? { image: cover } : {})} kicker="Trip Planner" title="National park trip planner" intro="Choose a park, open its map and day-by-day plan, then book each part of the trip in order." />
      <main className="container-page py-10 md:py-14">
        <p className="max-w-3xl text-lg leading-relaxed text-foreground"><T>{plannerLead(groups)}</T></p>

        <section className="mt-12" aria-labelledby="planner-steps">
          <h2 id="planner-steps" className="text-[26px] leading-tight text-foreground md:text-4xl"><T>How to plan a national park trip</T></h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.to} className="flex flex-col rounded-xl border border-border bg-card p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sage-deep"><T>Step</T> {i + 1}</p>
                <h3 className="mt-2 text-lg font-semibold text-foreground"><T>{s.title}</T></h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground"><T>{s.text}</T></p>
                <Link to={s.to} className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"><T>{s.action}</T> →</Link>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground"><T>On road-access park pages, "Customize this trip" lets you reorder stops, change days and open each day in Google Maps.</T></p>
        </section>

        {groups.length > 0 && (
          <section className="mt-14">
            <SectionHead kicker="Start here" title="National parks by country" intro="Every park links to its own map, day-by-day plan and booking steps." />
            <nav aria-label="Countries" className="mb-8 flex flex-wrap gap-2">
              {groups.map((g) => (
                <a key={g.code} href={`#parks-${g.code}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3.5 text-sm text-foreground hover:border-primary">
                  <T>{g.name}</T>&nbsp;<span className="text-muted-foreground">({g.parks.length})</span>
                </a>
              ))}
            </nav>
            <div id="planner-parks" className="space-y-10">
              {groups.map((g) => (
                <div key={g.code} id={`parks-${g.code}`} className="scroll-mt-24">
                  <h3 className="text-xl font-semibold text-foreground">
                    <Link to={countryPath(g.code)} className="hover:underline"><T>{g.name}</T></Link>{" "}
                    <span className="text-sm font-normal text-muted-foreground">({g.parks.length})</span>
                  </h3>
                  <ul className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    {g.parks.map((p) => (
                      <li key={p.slug} className="min-w-0"><Link to={destinationPath(p.slug)} className="inline-block py-1.5 text-primary underline-offset-4 hover:underline">{p.name}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}

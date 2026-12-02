import type * as React from "react";
import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { Link } from "@/components/site/LocalLink";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PageHero } from "@/components/site/PageHero";
import { BrowseByCountry, FeaturedPicker, PlannerFaqSection } from "@/components/planner/PlannerSections";
import { T } from "@/lib/i18n";
import { getNationalParkIndex } from "@/lib/data/nationalParks.functions";
import { breadcrumbScript, hubCrumbs } from "@/lib/seo/breadcrumbs";
import { SITE } from "@/lib/seo/flyDrive";
import { HUB_SEO } from "@/lib/seo/hubSeo";
import { featuredItemList, groupParksByCountry, plannerLead } from "@/lib/seo/nationalParkPlanner";

const PATH = "/national-park-trip-planner";
const title = HUB_SEO.tripPlanner.title;
const description = HUB_SEO.tripPlanner.description;
const crumbs = hubCrumbs("National Park Trip Planner", PATH);

// Same order as the booking path on every place page.
const STEPS = [
  { title: "Choose a park", text: "Pick a featured park or any park from the list below.", to: "/destinations", action: "Browse by country" },
  { title: "Find your arrival airport", text: "Closest airport, drive time and first night.", to: "/fly-and-drive", action: "Fly & Drive guides" },
  { title: "Pick a vehicle", text: "Rental car or campervan, plus campgrounds and RV parks.", to: "/rv-camping", action: "RV & camping guides" },
  { title: "Check entry rules", text: "Timed entry, permits and backup plans before you book.", to: "/no-reservation", action: "Reservation guides" },
  { title: "Link several parks", text: "Loops with days per stop that return to your airport.", to: "/road-trips", action: "Road trip loops" },
  { title: "Pack the essentials", text: "A short list matched to each park's climate.", to: "/gear", action: "Gear Shop" },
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
    scripts: [
      breadcrumbScript(crumbs),
      ...(loaderData?.featured.length ? [{ type: "application/ld+json", children: JSON.stringify(featuredItemList(loaderData.featured, SITE)).replace(/</g, "\\u003c") }] : []),
    ],
  }),
  component: PlannerPage,
  errorComponent: () => <div className="container-page py-20"><T>The park list could not be loaded. Please try again.</T></div>,
  notFoundComponent: () => <div className="container-page py-20"><T>Page not found.</T></div>,
});

function PlannerPage(): React.ReactElement {
  const { parks, cover, featured, faq } = useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>;
  const groups = groupParksByCountry(parks);
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHero crumbs={crumbs} {...(cover ? { image: cover } : {})} kicker="Trip Planner" title="National park trip planner" intro="Choose a park, open its map and day-by-day plan, then book each part of the trip in order." />
      <main className="container-page py-10 md:py-14">
        <p className="max-w-3xl text-lg leading-relaxed text-foreground"><T>{plannerLead(groups, featured)}</T></p>

        {featured.length > 0 && <FeaturedPicker featured={featured} />}

        <section className="mt-14" aria-labelledby="planner-steps">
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
        </section>

        {groups.length > 0 && <BrowseByCountry groups={groups} />}

        <PlannerFaqSection faq={faq} />
      </main>
      <Footer />
    </div>
  );
}

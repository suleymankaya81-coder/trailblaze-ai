import type * as React from "react";
import { DailyRoutes } from "@/components/guides/DailyRoutes";
import { T, useLocale } from "@/lib/i18n";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { TripSnapshot, TripQuickNav } from "@/components/destination/TripSnapshot";
import { ArrivalAlternatives } from "@/components/destination/ArrivalAlternatives";
import { familySnapshot } from "@/lib/data/familySnapshot";
import { TripEssentials } from "@/components/destination/TripEssentials";
import { accessKind } from "@/lib/data/placeChrome";
import { guideShareImage } from "@/lib/data/guidePhotos";
import { guideSearchDescription } from "@/lib/seo/guidesSeo";
import { createFileRoute, notFound, redirect, useLoaderData } from "@tanstack/react-router";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { BookingStepsStrip } from "@/components/guides/BookingStepsStrip";
import { ViatorPlaceBlock } from "@/components/destination/ViatorPlaceBlock";
import { ArrivalPlan, BeforeYouLand, FlyDriveFaq, FlyDriveHero, RelatedLinks, RouteCard } from "@/components/flydrive/FlyDriveSections";
import { getDestinationPageData } from "@/lib/data/destinations.functions";
import { getLandingLinksForDestination } from "@/lib/data/landingPages.functions";
import { PlanDeeper } from "@/components/guides/PlanDeeper";
import { getAirportSiblings } from "@/lib/data/flyDrive.functions";
import { SITE, flyDriveFaqs, flyDriveJsonLd, flyDriveTitle, parseFlyDriveCandidates } from "@/lib/seo/flyDrive";
import { flyDriveFamily } from "@/lib/seo/families";
import { AnswerLead } from "@/components/guides/AnswerLead";
import { flyDriveAnswer } from "@/lib/seo/familyAnswers";

const loadPage = async ({ params }: { params: { slug: string } }) => {
  // Try each "{iata}-{destination}" split (old slugs put a 3-letter city fragment first), first published place wins.
  let dest: Awaited<ReturnType<typeof getDestinationPageData>> | null = null;
  for (const c of parseFlyDriveCandidates(params.slug)) {
    dest = await getDestinationPageData({ data: { slug: c.destinationSlug } }).catch(() => null);
    if (dest) break;
  }
  if (!dest) throw notFound();
  const family = flyDriveFamily(dest);
  if (!family.exists || !family.path || !dest.airportCode || dest.driveMinutes == null) throw notFound();
  const canonical = family.path.slice("/fly-and-drive/".length);
  // One 301 hop to the canonical slug.
  if (canonical !== params.slug) throw redirect({ to: "/fly-and-drive/$slug", params: { slug: canonical }, statusCode: 301 });
  const siblings = await getAirportSiblings({ data: { airport: dest.airportCode, exclude: dest.slug } });
  const landingLinks = await getLandingLinksForDestination({ data: { destinationId: dest.id } }).catch(() => []);
  return { dest, landingLinks, driveMinutes: dest.driveMinutes, siblings, faqs: flyDriveFaqs(dest), url: `${SITE}/fly-and-drive/${canonical}` };
};

export const Route = createFileRoute("/fly-and-drive/$slug")({
  loader: loadPage,
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Unavailable — WildParkRoutes" }, { name: "robots", content: "noindex" }] };
    const { dest, faqs, url } = loaderData;
    const title = flyDriveTitle(dest);
    const description = guideSearchDescription(dest, "fly-and-drive");
    // Same photo as the hero this guide shows, in a share-sized rendition.
    const img = guideShareImage(dest, "fly_and_drive");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        ...(img ? [{ property: "og:image", content: img }, { name: "twitter:image", content: img }] : []),
      ],
      links: [{ rel: "canonical", href: url }, ...deAlternates(url)],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(flyDriveJsonLd({ ...dest, faqs }, url)).replace(/</g, "\\u003c") }],
    };
  },
  component: FlyDrivePage,
  errorComponent: () => <div className="container-page py-20">This guide could not load. Please try again.</div>,
  notFoundComponent: () => <div className="container-page py-20">This fly & drive guide does not exist yet.</div>,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="container-page py-10 md:py-14">
      <h2 className="mb-6 font-display text-2xl font-bold text-foreground md:text-3xl"><T>{title}</T></h2>
      {children}
    </section>
  );
}

export function FlyDrivePage(): React.ReactElement {
  const { dest, siblings, faqs, landingLinks } = (useLoaderData({ strict: false }) as Awaited<ReturnType<typeof loadPage>>);
  const lang = useLocale() === "de" ? "de" : "en";
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <FlyDriveHero dest={dest} />
        <AnswerLead lines={flyDriveAnswer(dest, lang)} disclosure />
        <TripSnapshot trip={dest} items={familySnapshot("fly_and_drive", dest)} /><TripQuickNav />
        <section id="trip-plan" className="container-page py-6">
          <RouteCard dest={dest} />
          <div className="mt-4"><ArrivalAlternatives arrival={dest.arrival} /></div>
          <div id="trip-booking" className="mt-6"><BookingStepsStrip slug={dest.slug} name={dest.name} airportCode={dest.airportCode} /></div>
        </section>
        <Section title="Your arrival plan">
          <ArrivalPlan dest={dest} />
        </Section>
        <Section title="Before you land">
          <BeforeYouLand dest={dest} />
        </Section>
        <DailyRoutes dest={dest} arrival />
        <section className="container-page pb-6"><ViatorPlaceBlock slug={dest.slug} name={dest.name} topic="access" /></section>
        <section className="container-page py-10"><TripEssentials context={{ slug: dest.slug, name: dest.name, places: [dest] }} climate={dest.climate} access={accessKind(dest.slug, dest.accessType)} topic="access" /></section>
        <Section title="Quick answers">
          <FlyDriveFaq faqs={faqs} />
        </Section>
        <Section title="Keep planning">
          <RelatedLinks dest={dest} siblings={siblings} />
          <PlanDeeper dest={dest} landingLinks={landingLinks} current="fly-and-drive" />
        </Section>
      </main>
      <Footer />
    </div>
  );
}

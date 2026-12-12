import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { Route as En } from "./airport-to-park";
import { deHead } from "@/lib/i18n/deTemplate";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { PageHero } from "@/components/site/PageHero";
import { AirportParkTable } from "@/components/guides/AirportParkTable";
import { airportToParkFamily } from "@/lib/seo/families";
import { hubCrumbs } from "@/lib/seo/breadcrumbs";
import type { AirportToParkLoaderData } from "./airport-to-park";

// German version reuses the English template; fixed wording switches via <T>/tp(). The loader reuses
// en.loader() wholesale (same data; only AirportParkTable's locale prop and this file's own copy differ).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const en = En.options as any;

const PATH = airportToParkFamily("de").path!;
const crumbs = hubCrumbs("Flughafen zum Nationalpark", PATH);

const loadDePage = (): Promise<AirportToParkLoaderData> => en.loader() as Promise<AirportToParkLoaderData>;

export const Route = createFileRoute("/de/airport-to-park")({
  loader: loadDePage,
  head: (ctx) => deHead(en.head?.(ctx)),
  component: DePage,
});

function DePage() {
  const { rows } = useLoaderData({ strict: false }) as AirportToParkLoaderData;
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <PageHero crumbs={crumbs} kicker="Flughäfen" title="Flughafen zum Nationalpark" intro="Welcher Flughafen für jeden US-Nationalpark am nächsten liegt, mit ungefähren Fahrzeiten." />
      <main className="container-page py-10 md:py-14">
        <p className="mb-6 max-w-3xl text-base leading-relaxed text-foreground/90">
          Diese Tabelle nennt den nächstgelegenen Flughafen mit Linienflugverkehr für {rows.length} US-Nationalparks, mit einer ungefähren Fahrzeit für jeden. Die Zeiten sind ungefähre Schätzungen, keine Live-Verkehrsdaten; saisonale Straßensperrungen können Routen ändern — die aktuellen Bedingungen auf der NPS-Seite prüfen.
        </p>
        <AirportParkTable rows={rows} locale="de" />
      </main>
      <Footer />
    </div>
  );
}

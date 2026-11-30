// Test helper: renders the full destination page from a captured fixture (live loader data) without a router.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DestinationPageView } from "@/components/destination/DestinationPageView";
import type { DestinationView } from "@/lib/data/destinations.functions";

export type PlaceFixture = { dest: DestinationView; landingLinks: never[] };
export function renderPlace(fx: PlaceFixture): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
  return renderToStaticMarkup(createElement(QueryClientProvider, { client: qc }, createElement(DestinationPageView, { dest: fx.dest, landingLinks: fx.landingLinks ?? [] })));
}

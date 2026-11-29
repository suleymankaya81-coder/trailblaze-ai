import { createFileRoute, notFound } from "@tanstack/react-router";
import { AreaBestTimePage } from "@/components/destination/AreaBestTimePage";
import { getAreaBestTime } from "@/lib/data/climate.functions";
import { areaBestTimeFamily } from "@/lib/seo/families";
import { areaBestTimeHead } from "@/lib/seo/areaBestTimeSeo";

// Best time to visit … : climate averages (fr). One decision: areaBestTimeFamily (404 when the area does not qualify).
export const Route = createFileRoute("/fr/destinations/$slug/$region/best-time")({
  loader: async ({ params }) => {
    const region = params.region as string | null;
    if (!areaBestTimeFamily({ country: params.slug, region }, "fr").exists) throw notFound();
    const view = await getAreaBestTime({ data: { country: params.slug, region, locale: "fr" } });
    if (!view) throw notFound();
    return { view };
  },
  head: ({ loaderData }) => (loaderData ? areaBestTimeHead(loaderData.view, "fr") : { meta: [{ title: "Page not found — WildParkRoutes" }, { name: "robots", content: "noindex" }] }),
  component: Page,
  notFoundComponent: () => <p className="p-10 text-center">Not found.</p>,
});

function Page() {
  const { view } = Route.useLoaderData();
  return <AreaBestTimePage view={view} />;
}

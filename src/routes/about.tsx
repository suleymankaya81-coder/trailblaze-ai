import { SITE_ORIGIN } from "@/config/site";
import { T } from "@/lib/i18n";
import { deAlternates } from "@/lib/i18n/deTemplate";
import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@/components/site/LocalLink";
import { StaticPageLayout } from "@/components/site/StaticPageLayout";
import { Thumb } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";
import mapImage from "@/assets/thumbs/map.jpg";
import planImage from "@/assets/thumbs/plan.jpg";
import carImage from "@/assets/thumbs/car.jpg";

const description = "WildParkRoutes publishes free outdoor travel guides and self-drive itineraries for 40+ countries. Plan a route, check arrival and entry notes, then book with travel partners.";
export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About WildParkRoutes — Outdoor Travel & Road Trip Guides" },
      { name: "description", content: description },
      { property: "og:title", content: "About WildParkRoutes — Outdoor Travel & Road Trip Guides" },
      { property: "og:description", content: description },
      { property: "og:url", content: `${SITE_ORIGIN}/about` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE_ORIGIN}/about` }, ...deAlternates(`${SITE_ORIGIN}/about`)],
  }),
  component: AboutPage,
});
const steps = [
  { image: mapImage, title: "Choose a park or route", text: "Start with an outdoor destination, a multi-park loop or a road trip from your arrival airport." },
  { image: planImage, title: "Bring the plan together", text: "See suggested days, route maps, airport drives, reservation notes and places to stay." },
  { image: carImage, title: "Book with the partner", text: "Compare your options, then confirm dates, meeting points, final prices and terms on the provider’s site." },
];
export function AboutPage() {
  return <StaticPageLayout eyebrow="About WildParkRoutes" title="Outdoor travel, one route at a time." lede="Free outdoor travel guides and self-drive itineraries for 40+ countries — for people who would rather be outside." updated="December 4, 2026">
    <section>
      <h2><T>Your place, your pace</T></h2>
      <p><T>WildParkRoutes brings national parks, scenic towns and road-trip stops into one planning experience. Use our day-by-day suggestions, maps and arrival guidance to shape your own trip, whether you travel by car, campervan or RV.</T></p>
      <p><T>We are an independent travel publisher, not a tour operator or booking agency. Our guides are free to use; bookings and purchases happen on our partners’ sites.</T></p>
      <Button asChild className="mt-6 min-h-12"><Link to="/destinations"><T>Find your destination</T></Link></Button>
    </section>
    <section>
      <h2><T>How it works</T></h2>
      <ol className="mt-6 space-y-6">
        {steps.map((step, index) => <li key={step.title} className="flex gap-4 border-b border-border pb-6">
          <Thumb src={step.image} size={72} />
          <div><p className="text-xs font-semibold text-sage-deep"><T>Step</T> {index + 1}</p><h3 className="mt-1 text-xl text-foreground"><T>{step.title}</T></h3><p className="mt-2 text-sm"><T>{step.text}</T></p></div>
        </li>)}
      </ol>
    </section>
    <section>
      <h2><T>Independent guidance, clear limits</T></h2>
      <p><T>Our itineraries are suggestions, not packaged tours. Some planning content is assisted by AI and reviewed through our editorial process; this does not mean every statement or map marker has been independently verified. Park access, road conditions, seasonal services and partner prices can change. Check official sources and the provider before you travel.</T></p>
      <p><T>Service photographs may illustrate a type of stay or vehicle rather than bookable inventory. Rental and stay price anchors are labelled estimates. Actual tour listings, photos, prices and ratings come from Viator and are confirmed on Viator.</T></p>
    </section>
    <section>
      <h2><T>Our data sources</T></h2>
      <ul>
        <li><a href="https://power.larc.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA POWER</a>: <T>Monthly climate averages, not live forecasts. Grid-cell values may differ from conditions at a summit or trail.</T></li>
        <li><a href="https://www.nps.gov/" target="_blank" rel="noopener noreferrer">National Park Service (NPS)</a> / <a href="https://parks.canada.ca/" target="_blank" rel="noopener noreferrer">Parks Canada</a>: <T>Official park information used where available for access and reservation notes. This is not a live, complete feed of every park's rules or closures.</T></li>
        <li><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> / <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>: <T>Map data and stored road-route estimates. Maps do not establish current road access, safety or driving conditions.</T></li>
        <li><a href="https://ourairports.com/" target="_blank" rel="noopener noreferrer">OurAirports</a>: <T>Airport locations and scheduled-service flags. Confirm actual flights and timetables with the airline.</T></li>
      </ul>
      <p><T>Background research also uses place-specific official tourism pages and Wikipedia. Photographs carry their own source and licence credits where available.</T></p>
    </section>
    <section>
      <h2><T>How we prepare and update guides</T></h2>
      <p><T>We collect place-specific source material before preparing new guides. AI may help summarize that material; it should not fill evidence gaps with invented facts. Plans and climate tables are stored and reused, not generated by AI when you open a page.</T></p>
      <p><T>Editorial checks look for unsupported claims, repeated text, wrong-place references and inconsistent route markers. Sourced corrections are retained for later revisions. These checks are not a claim that every sentence, photograph or coordinate has been independently verified.</T></p>
      <p><T>A page's update date describes that page's revision, not a guarantee that all linked information is current. Before travelling, check permits, closures and conditions with the relevant park authority, and confirm bookings with the provider.</T></p>
    </section>
    <section>
      <h2><T>Curated Trip Essentials</T></h2>
      <p><T>Optional equipment suggestions support the route and its activities. They are not a complete packing or safety list, and WildParkRoutes does not operate a retail store.</T></p>
    </section>
    <section>
      <h2><T>Who publishes WildParkRoutes</T></h2>
      <p><T>Guides are written and reviewed by the WildParkRoutes editorial team.</T></p>
      <p><T>WildParkRoutes is an independent outdoor-travel publisher. For editorial questions, corrections or partnership enquiries,</T> <Link to="/contact"><T>contact us</T></Link>.</p>
    </section>
  </StaticPageLayout>;
}

import { T } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { AffiliateNote } from "@/components/shared/AffiliateNote";
import { Link } from "@/components/site/LocalLink";
import { Wordmark } from "@/components/site/Wordmark";
import { COUNTRY_DIRECTORY } from "@/lib/data/countryDirectory";
import { countryPath } from "@/lib/routes/paths";

const groups = [
  { title: "Countries", links: COUNTRY_DIRECTORY.map((c) => ({ to: countryPath(c.code), label: c.name })) },
  { title: "Road Trips", links: [
    { to: "/road-trips", label: "Road Trip Loops" },
    { to: "/corridors", label: "Gateway Road Trips" },
    { to: "/destinations", label: "All Destinations" },
  ] },
  { title: "Trip Guides", links: [
    { to: "/trip-guides", label: "All Trip Guides" },
    { to: "/national-park-trip-planner", label: "National Park Trip Planner" },
    { to: "/fly-and-drive", label: "Fly & Drive" },
    { to: "/rv-camping", label: "RV & Camping" },
    { to: "/no-reservation", label: "No Reservation" },
    { to: "/airport-to-park", label: "Airport to Park" },
  ] },
  // The 3 gear guide articles were removed from here (internal-links-2): they still get a server-rendered
  // link each from the gear hub's own "Buying Guides" grid, not sitewide on every page.
  { title: "Trip Essentials", links: [
    { to: "/gear", label: "Gear Shop" },
  ] },
  { title: "WildParkRoutes", links: [
    { to: "/about", label: "About" },
    { to: "/contact", label: "Contact" },
    { to: "/legal-notice", label: "Legal Notice" },
    { to: "/affiliate-disclosure", label: "Affiliate Disclosure" },
    { to: "/data-sources", label: "Official Data Sources" },
    { to: "/privacy", label: "Privacy Policy" },
    { to: "/terms", label: "Terms of Use" },
  ] },
];

export function Footer() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return (
    <footer className="border-t border-border bg-beige/50">
      <div className="container-page py-16">
        <div className="flex flex-col items-start justify-between gap-10 md:flex-row md:items-center">
          <div>
            <Wordmark />
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            <T>{"A modern outdoor-travel guide. Tell us where you want to go and we'll show you where to stay, what to rent, what to do, and what to bring."}</T>
          </p>
        </div>

        <nav className="mt-10 border-t border-border pt-2 text-sm md:grid md:grid-cols-5 md:gap-8 md:pt-8">
          {groups.map((g) => (
            <details key={g.title} className="group border-b border-border md:border-0" open={wide}>
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground md:pointer-events-none md:min-h-0"><T>{g.title}</T><span className="md:hidden transition group-open:rotate-45">+</span></summary>
              <ul className="mb-4 mt-3 space-y-2">
                {g.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-foreground/80 hover:text-forest hover:underline"><T>{link.label}</T></Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </nav>


        {/* Disclosure in its existing wording, readable size and contrast (was only a collapsed footer link on phones). */}
        <AffiliateNote className="mt-6 max-w-3xl" />
        <div className="mt-6 flex flex-col gap-2 text-xs text-muted-foreground md:flex-row md:justify-between">
          <span>© {new Date().getFullYear()} WildParkRoutes. <T>All rights reserved.</T></span>
          <span className="flex items-center gap-3"><T>Crafted for the great outdoors.</T> <LanguageSwitcher /></span>
        </div>
      </div>
    </footer>
  );
}

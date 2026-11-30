import { T } from "@/lib/i18n";
import { Link } from "@/components/site/LocalLink";

/** The existing disclosure sentence (affiliate-disclosure page lede), unchanged, with a link to the full page. */
export const AFFILIATE_DISCLOSURE = "WildParkRoutes may earn a commission when you book or purchase through links on this site, at no extra cost to you.";

export function AffiliateNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-sm leading-relaxed text-foreground/80 ${className}`}>
      <T>{AFFILIATE_DISCLOSURE}</T>{" "}
      <Link to="/affiliate-disclosure" className="font-medium text-foreground underline underline-offset-4"><T>Affiliate Disclosure</T></Link>
    </p>
  );
}

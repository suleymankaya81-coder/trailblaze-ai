// Collects the partner link targets a rendered page offers: every outbound href the shared GA4 classifier
// counts as a partner, every rel="sponsored" link, and every provider frame (Viator place frames).
import { classifyPartnerLink } from "@/lib/affiliateTracking";

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
export function partnerTargets(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*>/g)) {
    const tag = m[0];
    const href = decode(/\shref="([^"]*)"/.exec(tag)?.[1] ?? "");
    if (!/^https?:\/\//.test(href) || /^https:\/\/wildparkroutes\.com/.test(href)) continue;
    if (classifyPartnerLink(href) || /rel="[^"]*sponsored/.test(tag)) out.add(href);
  }
  for (const m of html.matchAll(/<iframe\b[^>]*\ssrc="([^"]*)"/g)) out.add(`frame:${decode(m[1]).replace(/\?.*$/, "")}`);
  return [...out].sort();
}

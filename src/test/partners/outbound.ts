// Outbound links of a rendered page, classified with the partner registry (partners-audit-1).
import { classifyOutbound } from "@/lib/affiliates/partnerRegistry";

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
export type Outbound = { href: string; host: string; rel: string; key: string; name: string; cls: string };
export function outbound(html: string): Outbound[] {
  const out: Outbound[] = [];
  for (const m of html.matchAll(/<a\b[^>]*>/g)) {
    const tag = m[0];
    const href = decode(/\shref="([^"]*)"/.exec(tag)?.[1] ?? "");
    if (!/^https?:\/\//.test(href) || /^https:\/\/(www\.)?wildparkroutes\.com/.test(href)) continue;
    const host = new URL(href).hostname.replace(/^www\./, "");
    const c = classifyOutbound(href);
    out.push({ href, host, rel: /\srel="([^"]*)"/.exec(tag)?.[1] ?? "", key: c?.key ?? `other:${host}`, name: c?.name ?? host, cls: c?.cls ?? "C" });
  }
  for (const m of html.matchAll(/<iframe\b[^>]*\ssrc="([^"]*)"/g)) {
    const src = decode(m[1]);
    if (/^\/experiences\//.test(src)) out.push({ href: src.replace(/\?.*$/, ""), host: "wildparkroutes.com", rel: "", key: "viator_api", name: "Viator", cls: "B" });
  }
  return out;
}

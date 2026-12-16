// legal-de-1: the four legal pages exist in English and German, name the operator only as brand + email,
// print the same partners in both languages, and are wired into links, hreflang, the sitemap and redirects.
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("./ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute } from "./ux/familyHarness";
import { resolveUrl } from "./resolveUrl";
import { NAMED_PARTNERS, NOT_PARTNERS } from "@/lib/affiliates/partnerRegistry";
import { localTarget } from "@/lib/i18n/localPath";
import { localizePath, stripLocale } from "@/lib/i18n/locales";
import { LEGAL_PAGE_KEYS, legalHead, legalPath } from "@/lib/legal/legalPages";
import { OPERATOR } from "@/lib/legal/operator";
import { LEGAL_PARTNER_NAMES } from "@/lib/legal/partners";
import { legacyResponse } from "@/lib/seo/legacy";
import { buildChildSitemap } from "@/lib/seo/sitemap.server";

const ORIGIN = "https://wildparkroutes.com";
const LOCALES = ["en", "de"] as const;
const text = (h: string) => h.replace(/<!-- -->/g, "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const html: Record<string, string> = {};
beforeAll(async () => {
  for (const key of LEGAL_PAGE_KEYS) for (const l of LOCALES) {
    const path = legalPath(key, l);
    html[path] = await renderRoute({ path, routeId: path, params: {}, loaderData: null });
  }
}, 120000);

type Tag = Record<string, string>;
const metaOf = (key: (typeof LEGAL_PAGE_KEYS)[number], l: "en" | "de") => {
  const h = legalHead(key, l) as unknown as { meta: Tag[]; links: Tag[] };
  return {
    title: h.meta.find((m) => m["title"])!["title"]!,
    description: h.meta.find((m) => m["name"] === "description")!["content"]!,
    canonical: h.links.find((x) => x["rel"] === "canonical")!["href"]!,
    alternates: Object.fromEntries(h.links.filter((x) => x["rel"] === "alternate").map((x) => [x["hrefLang"], x["href"]])),
  };
};

describe("legal pages: addresses", () => {
  it("the German notice has its own address and every other page is the prefixed English one", () => {
    expect(legalPath("notice", "de")).toBe("/de/rechtliche-hinweise");
    expect(legalPath("privacy", "de")).toBe("/de/privacy");
    expect(legalPath("terms", "de")).toBe("/de/terms");
    expect(legalPath("affiliate", "de")).toBe("/de/affiliate-disclosure");
    expect(stripLocale("/de/rechtliche-hinweise")).toBe("/legal-notice");
    expect(localizePath("/legal-notice", "fr")).toBe("/fr/legal-notice");
  });
  it("every address answers 200", () => {
    for (const key of LEGAL_PAGE_KEYS) for (const l of LOCALES) expect(resolveUrl(legalPath(key, l)), legalPath(key, l)).toMatchObject({ status: 200 });
  });
  it("links on German pages go to the German legal pages, French ones stay English", () => {
    for (const key of LEGAL_PAGE_KEYS) {
      expect(localTarget(legalPath(key, "en"), "de")).toBe(legalPath(key, "de"));
      expect(localTarget(legalPath(key, "en"), "fr")).toBeNull();
    }
  });
  it("/de/impressum reaches the notice in one 301 hop", () => {
    for (const from of ["/de/impressum", "/de/legal-notice"]) {
      const r = legacyResponse(new URL(`${ORIGIN}${from}`));
      expect(r?.status).toBe(301);
      expect(r?.headers.get("location")).toBe(`${ORIGIN}/de/rechtliche-hinweise`);
    }
    expect(legacyResponse(new URL(`${ORIGIN}/de/rechtliche-hinweise`))).toBeNull();
  });
});

describe("legal pages: search texts", () => {
  it("titles ≤ 60, descriptions 70–160, unique, self canonical and a reciprocal en/de pair", () => {
    const titles = new Set<string>();
    for (const key of LEGAL_PAGE_KEYS) for (const l of LOCALES) {
      const m = metaOf(key, l);
      expect(m.title.length, m.title).toBeLessThanOrEqual(60);
      expect(m.description.length, m.description).toBeGreaterThanOrEqual(70);
      expect(m.description.length, m.description).toBeLessThanOrEqual(160);
      expect(m.canonical).toBe(`${ORIGIN}${legalPath(key, l)}`);
      expect(m.alternates).toEqual({ en: `${ORIGIN}${legalPath(key, "en")}`, de: `${ORIGIN}${legalPath(key, "de")}`, "x-default": `${ORIGIN}${legalPath(key, "en")}` });
      titles.add(m.title);
    }
    expect(titles.size).toBe(LEGAL_PAGE_KEYS.length * 2);
  });
  it("all eight addresses are in the pages sitemap, once each, with their language pair", async () => {
    const xml = await (await buildChildSitemap("pages"))!.text();
    for (const key of LEGAL_PAGE_KEYS) for (const l of LOCALES) {
      const loc = `<loc>${ORIGIN}${legalPath(key, l)}</loc>`;
      expect(xml.split(loc).length - 1, loc).toBe(1);
      const entry = xml.slice(xml.indexOf(loc), xml.indexOf("</url>", xml.indexOf(loc)));
      expect(entry).toContain(`hreflang="de" href="${ORIGIN}${legalPath(key, "de")}"`);
      expect(entry).toContain(`hreflang="en" href="${ORIGIN}${legalPath(key, "en")}"`);
    }
  });
});

describe("legal pages: content", () => {
  it("the operator is only the brand and the public email", () => {
    expect(OPERATOR.name).toBe("WildParkRoutes");
    expect(OPERATOR.email).toBe("info@wildparkroutes.com");
    expect(OPERATOR.address).toBeNull();
    for (const [path, h] of Object.entries(html)) {
      const t = text(h);
      expect(t, path).not.toMatch(/Kaya|S[üu]leyman/i);
      // No street address or phone number.
      expect(t, path).not.toMatch(/\b(Stra(ß|ss)e|Str\.|Sokak|Sok\.|Caddesi|Cad\.|Mahallesi|Mah\.|Postfach|P\.?O\.? Box)\b/i);
      expect(t, path).not.toMatch(/(\+|00)\d[\d\s()/-]{7,}\d/);
      expect(t, path).not.toMatch(/\b(Tel|Telefon|Phone|Fax)\b\.?:/i);
    }
    for (const l of LOCALES) {
      const t = text(html[legalPath("notice", l)]!);
      expect(t).toContain("WildParkRoutes");
      expect(t).toContain("info@wildparkroutes.com");
      expect(t).toContain(l === "de" ? "Türkei" : "Türkiye");
    }
  });
  it("the German notice does not call itself an Impressum", () => {
    expect(text(html["/de/rechtliche-hinweise"]!)).not.toMatch(/Impressum/i);
  });
  it("German pages are written in German and English pages in English", () => {
    expect(text(html["/de/rechtliche-hinweise"]!)).toContain("Haftung für Links");
    expect(text(html["/de/privacy"]!)).toContain("Besucherstatistik von Lovable");
    expect(text(html["/de/terms"]!)).toContain("Anwendbares Recht");
    expect(text(html["/de/affiliate-disclosure"]!)).toContain("So funktioniert es");
    for (const key of LEGAL_PAGE_KEYS) expect(text(html[legalPath(key, "de")]!), key).not.toMatch(/Last updated|December \d/);
    expect(text(html["/legal-notice"]!)).toContain("Liability for links");
  });
  it("privacy and affiliate pages name the same class A/B partners in both languages", () => {
    for (const n of LEGAL_PARTNER_NAMES) expect(NAMED_PARTNERS, n).toContain(n);
    for (const key of ["privacy", "affiliate"] as const) for (const l of LOCALES) {
      const t = text(html[legalPath(key, l)]!);
      for (const n of LEGAL_PARTNER_NAMES) expect(t, `${key}/${l}: ${n}`).toContain(n);
    }
    for (const key of ["privacy", "terms", "notice"] as const) {
      const t = text(html[legalPath(key, "de")]!);
      for (const n of NOT_PARTNERS) expect(t, `${key}: ${n}`).not.toMatch(new RegExp(`(^|[^A-Za-z])${n}([^A-Za-z]|$)`));
    }
  });
  it("privacy pages describe the tools the site really loads", () => {
    for (const l of LOCALES) {
      const t = text(html[legalPath("privacy", l)]!);
      for (const tool of ["Lovable", "Google Analytics", "Travelpayouts", "Awin", "Viator", "OpenStreetMap", "Google Fonts", "Global Privacy Control", "90", "https://lovable.dev/privacy"]) {
        expect(tool.startsWith("http") ? html[legalPath("privacy", l)]! : t, `${l}: ${tool}`).toContain(tool);
      }
    }
  });
  it("terms name the operator's country as governing law, not the United States", () => {
    expect(text(html["/terms"]!)).toContain("currently Türkiye");
    expect(text(html["/terms"]!)).not.toContain("laws of the United States");
    expect(text(html["/de/terms"]!)).toContain("derzeit die Türkei");
  });
  it("the footer of a German page links to the four German legal pages", () => {
    const h = html["/de/privacy"]!;
    for (const key of LEGAL_PAGE_KEYS) expect(h, key).toContain(`href="${legalPath(key, "de")}"`);
  });
});

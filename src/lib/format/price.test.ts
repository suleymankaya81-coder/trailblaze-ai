import { describe, expect, it } from "vitest";
import { formatPrice, stayTotal } from "./price";
import { estimateFor, estimatedFrom } from "@/lib/data/servicePhotos";
import { tp } from "@/lib/i18n";

const NB = " ";
describe("D3 one price format, currency always shown", () => {
  it("estimate / live / unknown in en, de, fr", () => {
    const est = { kind: "estimate", amount: 45, unit: "day" } as const;
    expect(formatPrice(est, "en")).toBe("Est. from US$45 / day");
    expect(formatPrice(est, "de")).toBe(`Geschätzt ab 45${NB}US$ / Tag`);
    expect(formatPrice(est, "fr")).toBe(`Estimation dès 45${NB}US$ / jour`);
    expect(formatPrice({ kind: "live", amount: 1234.4, currency: "EUR" }, "en")).toBe("From €1,234");
    expect(formatPrice({ kind: "live", amount: 1234.4, currency: "EUR" }, "de")).toBe(`Ab 1.234${NB}€`);
    expect(formatPrice({ kind: "unknown" }, "en")).toBe("Check for price");
    expect(formatPrice({ kind: "unknown" }, "de")).toBe("Preis prüfen");
    expect(formatPrice({ kind: "unknown" }, "fr")).toBe("Voir le prix");
    expect(formatPrice({ kind: "estimate", amount: 0 }, "en")).toBe("Check for price");
  });
  it("stay total only from a stored nightly base and a stored night count", () => {
    expect(formatPrice(stayTotal({ priceValue: 120, priceUnit: "night" }, 2)!, "en")).toBe("about US$240 for 2 nights");
    expect(formatPrice(stayTotal({ priceValue: 120, priceUnit: "night" }, 1)!, "fr")).toBe(`environ 120${NB}US$ pour 1 nuit`);
    expect(stayTotal({ priceValue: 120, priceUnit: "night" }, null)).toBeNull();
    expect(stayTotal({ priceValue: null, priceUnit: "night" }, 3)).toBeNull();
    expect(stayTotal({ priceValue: 120, priceUnit: "day" }, 3)).toBeNull();
  });
  // Sample places per country: AU (Dularcha), CA (Bay of Fundy), IT (Capri), US (Zion).
  const PLACES = { au: "dularcha-national-park-qld", ca: "bay-of-fundy", it: "capri-and-the-blue-grotto", us: "zion-national-park" };
  it("place estimates for AU, CA, IT, US always carry the currency", () => {
    const out = Object.fromEntries(Object.entries(PLACES).map(([c, slug]) => [c, (["en", "de", "fr"] as const).map((l) => formatPrice(estimateFor("standard car", slug), l))]));
    expect(out.us).toEqual(["Est. from US$45 / day", `Geschätzt ab 45${NB}US$ / Tag`, `Estimation dès 45${NB}US$ / jour`]);
    // Outside the US: the country's own sourced average (KAYAK, 16 Dec 2026), never the US rate.
    expect(out.au).toEqual(["Est. from US$39 / day", `Geschätzt ab 39${NB}US$ / Tag`, `Estimation dès 39${NB}US$ / jour`]);
    expect(out.it).toEqual(["Est. from US$35 / day", `Geschätzt ab 35${NB}US$ / Tag`, `Estimation dès 35${NB}US$ / jour`]);
    // Canada: reviewed Canadian averages converted to USD (C$52 → US$36).
    expect(out.ca).toEqual(["Est. from US$36 / day", `Geschätzt ab 36${NB}US$ / Tag`, `Estimation dès 36${NB}US$ / jour`]);
    for (const list of Object.values(out)) for (const s of list) expect(s).toMatch(/US\$/);
    expect(formatPrice(estimateFor("cabin", PLACES.ca), "en")).toBe("Check for price");
  });
  it("the English label translates to exactly the formatter's German/French output", () => {
    for (const [text, unit] of [["standard car", "day"], ["hotel", "night"]] as const) {
      const p = estimateFor(text, PLACES.us);
      expect(tp("de", estimatedFrom(text, PLACES.us))).toBe(formatPrice(p, "de"));
      expect(tp("fr", estimatedFrom(text, PLACES.us))).toBe(formatPrice(p, "fr"));
      expect(estimatedFrom(text, PLACES.us)).toContain(`/ ${unit}`);
    }
    expect(tp("de", "Check for price")).toBe("Preis prüfen");
  });
});

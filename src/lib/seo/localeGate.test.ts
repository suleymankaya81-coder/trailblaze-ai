import { describe, expect, it } from "vitest";
import { LOCALE_INDEX_GATE, LOCALE_MIN_COVERAGE, hreflangLocales, isThinTranslation, localeIndexing } from "./localeGate";
import { translationCoverage } from "@/lib/i18n/translationCoverage";
import translated from "@/data/translated-places.json";

const thin = (translated as { thin: { de: string[] } }).thin.de[0];
const full = "yellowstone";

describe("optional locale index gate", () => {
  it("ships OFF, with a 0.5 coverage threshold", () => {
    expect(LOCALE_INDEX_GATE).toBe(false);
    expect(LOCALE_MIN_COVERAGE).toBe(0.5);
    expect(thin).toBeTruthy();
    expect(isThinTranslation(thin, "de")).toBe(true);
  });
  it("OFF: every published translation stays indexable and in hreflang", () => {
    expect(localeIndexing(thin, "de")).toEqual({ indexable: true, robots: null });
    expect(hreflangLocales(thin, ["en", "de", "fr"])).toEqual(["en", "de", "fr"]);
  });
  it("ON: a thin translation is noindex, follow and leaves the hreflang cluster; full ones are unaffected", () => {
    expect(localeIndexing(thin, "de", true)).toEqual({ indexable: false, robots: "noindex, follow" });
    expect(hreflangLocales(thin, ["en", "de", "fr"], true)).toEqual(["en", "fr"]);
    expect(localeIndexing(full, "de", true).indexable).toBe(true);
    expect(localeIndexing(thin, "en", true).indexable).toBe(true);
  });
  it("coverage counts translated (non-English) text and ignores English leftovers", () => {
    const en = { tagline: "A canyon with red walls and quiet trails for the whole family.", plan: { days: [{ title: "Rim walk and viewpoints", stops: [{ detail: "The rim trail follows the edge of the canyon for several miles with views." }] }] } };
    expect(translationCoverage(en, { tagline: "Ein Canyon mit roten Wänden und ruhigen Wegen für die ganze Familie.", days: [{ title: "Randweg und Aussichtspunkte", stops: [{ detail: "Der Randweg folgt der Kante des Canyons über mehrere Meilen mit Aussicht." }] }] })).toBe(1);
    expect(translationCoverage(en, { tagline: "Ein Canyon mit roten Wänden und ruhigen Wegen für die ganze Familie.", days: [] })).toBeLessThan(0.5);
  });
});

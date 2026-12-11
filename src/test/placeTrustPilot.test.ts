// Trust pilot (owner request 2026-12-11, Yellowstone first): the place page must not contradict itself or show
// unsourced numbers. Expected values come from the owner's list of faults and the stored park-facts file.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: "/destinations/us/wyoming/yellowstone" } }),
}));

import { OfficialInformation } from "@/components/destination/OfficialInformation";
import { InsideThePark } from "@/components/destination/InsideThePark";
import { parkFactsFor } from "@/lib/data/parkFacts.server";
import { PLACE_TRUST_PILOT, isTrustPilot } from "@/lib/data/placePilot";
import { estimateFor } from "@/lib/data/servicePhotos";
import { readFileSync } from "node:fs";

const view = parkFactsFor("yellowstone", new Date("2026-12-11"));
const page = readFileSync("src/components/destination/DestinationPageView.tsx", "utf8");

describe("place trust pilot", () => {
  it("covers Yellowstone only until the owner approves the page", () => {
    expect(PLACE_TRUST_PILOT).toEqual(["yellowstone"]);
    expect(isTrustPilot("yosemite")).toBe(false);
  });

  it("shows entrance fees and in-park campgrounds on the place page, each with its source line", () => {
    const html = renderToStaticMarkup(createElement(OfficialInformation, { data: null, parkFacts: view }));
    expect(html).toContain('data-official="fees"');
    expect(html).toContain("Private Vehicle");
    expect(html).toContain("$35.00");
    expect(html).toContain('data-official="campgrounds"');
    expect(html).toContain("Madison Campground");
    expect(html.match(/data-facts-source/g)?.length).toBe(2);
    // fees come before campgrounds
    expect(html.indexOf('data-official="fees"')).toBeLessThan(html.indexOf('data-official="campgrounds"'));
  });

  it("does not add the blocks to pages outside the pilot (no park-facts passed)", () => {
    expect(renderToStaticMarkup(createElement(OfficialInformation, { data: null }))).toBe("");
  });

  it("lists the nine park lodges from the NPS lodging page, linked only to official pages and without prices", () => {
    expect(view?.lodging?.items.length).toBe(9);
    const html = renderToStaticMarkup(createElement(InsideThePark, { view }));
    expect(html).toContain("Old Faithful Inn");
    expect(html).toContain("https://www.nps.gov/yell/planyourvisit/lodging.htm");
    const hosts = [...html.matchAll(/href="https?:\/\/([^/"]+)/g)].map((m) => m[1]);
    expect(hosts.length).toBeGreaterThan(5);
    expect(hosts.filter((h) => h !== "www.nps.gov" && h !== "www.recreation.gov")).toEqual([]);
    expect(html).not.toMatch(/\$\s?\d/);
  });

  it("never prints the empty budget sentence, a fixed day count or unsourced scores on pilot pages", () => {
    const costs = page.slice(page.indexOf("function TripCosts"), page.indexOf("function FactsChecked"));
    expect(costs).not.toContain("isn't available");
    expect(costs).not.toMatch(/\d+ days/);
    expect(costs).not.toMatch(/total\s*[:=]/i);
    const hero = page.slice(page.indexOf("function Hero"), page.indexOf("return (", page.indexOf("function Hero")));
    for (const label of ["Est. budget", "Scenic score", "Camping score"]) expect(hero).toMatch(new RegExp(`!sourcedOnly &&[^;]*\\n[^;]*${label}`));
  });

  it("shows Harvest Hosts as a membership, not at the RV rental day rate", () => {
    // the fault: the stay card text matched the RV rental estimate (US$150 / day)
    expect(estimateFor("Harvest Hosts stays on the way to Yellowstone National Park RV Park harvest_hosts", "yellowstone")).toMatchObject({ amount: 150, unit: "day" });
    const card = page.slice(page.indexOf("function StayCard"), page.indexOf("3 — TRIP COSTS"));
    expect(card).toMatch(/membership\s*\?\s*<span data-membership-price/);
    expect(card).toContain("Annual membership · see current price");
  });

  it("prices an RV park as a campsite per night and a motorhome per day in the cost box", () => {
    expect(estimateFor("campsite", "yellowstone")).toMatchObject({ amount: 35, unit: "night" });
    expect(estimateFor("class c rv", "yellowstone")).toMatchObject({ amount: 150, unit: "day" });
    expect(page).toContain('offer.partner === "roverpass" ? { estimateKey: "campsite" }');
  });
});

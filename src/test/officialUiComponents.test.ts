// official-ui-1 Step 8 component tests. No DOM test environment is configured in this repo (every
// existing component test uses react-dom/server's renderToStaticMarkup on plain createElement calls,
// never JSX/mount/useEffect), so these follow the same convention:
//  - OfficialInformation is a pure data->markup component (no fetch of its own) and is fully
//    testable via static rendering: empty-data render, populated render, de/fr English-only note.
//  - OfficialAlerts fetches inside useEffect, which never runs during SSR -- so the one thing a
//    static render CAN prove about it is the safety property Step 4 asks for: the very first,
//    server-rendered markup contains the collapsed toggle row (reserved height) and MUST NOT contain
//    any alert text, because alerts only exist after the client-side fetch resolves. Severity
//    ordering and date formatting are tested directly as the pure, exported helpers.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let PATHNAME = "/destinations/us/utah/arches-national-park";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
}));

import { OfficialAlerts, fmt, sortAlertsBySeverity, SEVERE } from "@/components/destination/OfficialAlerts";
import { OfficialInformation } from "@/components/destination/OfficialInformation";
import { tp } from "@/lib/i18n";
import type { OfficialPlace } from "@/lib/official/officialPlace.server";

const FULL: OfficialPlace = {
  fees: [{ label: "Private Vehicle", price: "$30.00", description: "Admits one vehicle." }],
  campgrounds: [{ name: "Devils Garden Campground", url: "https://www.recreation.gov/camping/campgrounds/234059", reservationHint: "Rolling 6-month window" }],
  visitorCenters: [{ name: "Arches Visitor Center", description: "Open daily" }],
  media: [{ url: "https://example.com/arch.jpg", credit: "NPS Photo", caption: null, alt: "Arch at sunset" }],
  sourceName: "National Park Service",
  attribution: "National Park Service",
  retrievedOn: "2026-11-30",
  disagreements: [],
};
const EMPTY: OfficialPlace = { fees: null, campgrounds: [], visitorCenters: [], media: [], sourceName: "National Park Service", attribution: "National Park Service", retrievedOn: "2026-11-30", disagreements: [] };

describe("OfficialInformation: renders nothing for absent or empty official data", () => {
  it("data = null/undefined renders an empty string", () => {
    expect(renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Arches National Park", data: null }))).toBe("");
    expect(renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Arches National Park", data: undefined }))).toBe("");
  });
  it("data with no fees/campgrounds/visitorCenters/media renders an empty string (own defensive check, independent of the loader)", () => {
    expect(renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Arches National Park", data: EMPTY }))).toBe("");
  });
});

describe("OfficialInformation: renders the park's own wording verbatim with a source line", () => {
  const html = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Arches National Park", data: FULL }));
  it("shows the section heading and every category present in the data", () => {
    expect(html).toContain('id="official-information-title"');
    expect(html).toContain("Private Vehicle");
    expect(html).toContain("$30.00");
    expect(html).toContain("Devils Garden Campground");
    expect(html).toContain("Arches Visitor Center");
  });
  it("ends every shown block with the required source line", () => {
    expect(html.match(/Source:/g)?.length).toBe(4); // fees, campgrounds, visitor centers, media
    expect(html.match(/National Park Service, retrieved/g)?.length).toBe(4);
  });
});

describe("OfficialInformation: English-only note shows for de/fr, not for en", () => {
  it("no note on an English path", () => {
    PATHNAME = "/destinations/us/utah/arches-national-park";
    expect(renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Arches National Park", data: FULL }))).not.toContain("shown in English");
  });
  it("note present on a German path (translated like every other fixed UI phrase, since only fact VALUES stay in English)", () => {
    PATHNAME = "/de/destinations/us/utah/arches-national-park";
    const html = renderToStaticMarkup(createElement(OfficialInformation, { placeName: "Arches National Park", data: FULL }));
    expect(html).toContain(tp("de", "Official facts are shown in English, as published by the park."));
    expect(html).toContain("Private Vehicle"); // the park's own fact values are never translated
  });
});

describe("OfficialAlerts: severity ordering and date formatting (pure helpers)", () => {
  it("Park Closure and Danger sort before anything else", () => {
    const alerts = [{ category: "Information" }, { category: "Park Closure" }, { category: "Caution" }, { category: "Danger" }];
    expect(sortAlertsBySeverity(alerts).map((a) => a.category)).toEqual(["Park Closure", "Danger", "Information", "Caution"]);
  });
  it("SEVERE matches closure/danger case-insensitively and nothing else", () => {
    for (const c of ["Park Closure", "closure", "Danger", "DANGER"]) expect(SEVERE.test(c)).toBe(true);
    for (const c of ["Information", "Caution", "", "Safety"]) expect(SEVERE.test(c)).toBe(false);
  });
  it("fmt formats a valid ISO date and returns null for anything else", () => {
    expect(fmt("2026-11-30")).toBe("Nov 30, 2026");
    expect(fmt(null)).toBeNull();
    expect(fmt("not-a-date")).toBeNull();
  });
});

describe("OfficialAlerts: the SSR markup never contains alert content (fetched client-side only, Step 4)", () => {
  PATHNAME = "/destinations/us/utah/arches-national-park";
  const html = renderToStaticMarkup(createElement(OfficialAlerts, { slug: "arches-national-park" }));
  it("renders the collapsed toggle row with its reserved height", () => {
    expect(html).toContain("Park alerts");
    expect(html).toMatch(/min-height:\s*56px/);
  });
  it("never renders alert-specific markup before the client fetch resolves", () => {
    expect(html).not.toContain("<ul");
    expect(html).not.toContain("data-alert-category");
  });
  it("never writes reassuring/dismissive wording regardless of state", () => {
    for (const forbidden of [/no alerts/i, /\ball\s+clear\b/i, /\bis\s+safe\b/i]) expect(html).not.toMatch(forbidden);
  });
  it("renders nothing at all for a non-US-park slug (no alert UI outside the 61 scoped parks)", () => {
    expect(renderToStaticMarkup(createElement(OfficialAlerts, { slug: "capri-and-the-blue-grotto" }))).toBe("");
  });
});

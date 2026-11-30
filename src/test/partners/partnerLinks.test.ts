// partners-audit-1: every page family rendered from captured live loader data (+ the Acadia set) never links to a
// dormant placeholder partner; every tracked partner link belongs to a class A/B registry entry. Writes the per-family
// counts used in scripts/audits/partners-audit-1/partners.md when PARTNER_AUDIT_OUT is set.
import { writeFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("../ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute, type RouteFixture } from "../ux/familyHarness";
import { FAMILY_SAMPLES } from "../ux/familySamples";
import { outbound, type Outbound } from "./outbound";
import { DORMANT_PARTNERS, getAffiliateAdapter } from "@/lib/affiliates";
import { PARTNERS } from "@/lib/affiliates/partnerRegistry";

const acadia = import.meta.glob("../fixtures/traveler/acadia/*.json", { eager: true, import: "default" });
const SAMPLES: { id: string; family: string; fixture: RouteFixture }[] = [
  ...FAMILY_SAMPLES.map((s) => ({ id: s.id, family: s.family, fixture: s.fixture })),
  ...Object.entries(acadia).map(([p, f]) => ({ id: p.split("/").pop()!.replace(/\.json$/, ""), family: `acadia ${p.split("/").pop()!.replace(/^acadia-|\.json$/g, "")}`, fixture: f as RouteFixture })),
];
const links = new Map<string, Outbound[]>();
beforeAll(async () => { for (const s of SAMPLES) links.set(s.id, outbound(await renderRoute(s.fixture))); }, 180000);

describe("dormant placeholder partners", () => {
  it("are registered dormant and never returned by getAffiliateAdapter", () => {
    expect([...DORMANT_PARTNERS].sort()).toEqual(["arrive_outdoors", "glamping_hub", "hipcamp", "rei"]);
    for (const p of DORMANT_PARTNERS) expect(getAffiliateAdapter(p).partner, p).toBe("unknown");
    const url = "https://www.hipcamp.com/en-US/land/x";
    expect(getAffiliateAdapter("hipcamp").buildDeepLink({ id: "1", externalUrl: url, partner: "hipcamp" }, { sessionId: "s", destinationSlug: "x" })).toBe(url);
    expect(getAffiliateAdapter("viator").partner).toBe("viator");
  });
  it("no rendered page links to Hipcamp, Glamping Hub, Arrive Outdoors or KOA", () => {
    for (const s of SAMPLES) {
      const bad = links.get(s.id)!.filter((l) => l.cls === "D" || /hipcamp\.com|glampinghub\.com|arriveoutdoors\.com|koa\.com/.test(l.host));
      expect(bad.map((b) => b.href), s.id).toEqual([]);
    }
  });
});

describe("tracked links", () => {
  it("every tracked partner link maps to a class A/B registry entry", () => {
    const known = new Set(PARTNERS.filter((p) => p.cls === "A" || p.cls === "B").map((p) => p.key));
    for (const s of SAMPLES) for (const l of links.get(s.id)!) if (l.cls === "A" || l.cls === "B") expect(known.has(l.key), `${s.id} ${l.href}`).toBe(true);
  });
  it("writes the per-family inventory", () => {
    const out = process.env.PARTNER_AUDIT_OUT;
    const rows = SAMPLES.map((s) => ({ id: s.id, family: s.family, links: links.get(s.id)!.map(({ href, host, rel, key, name, cls }) => ({ href, host, rel, key, name, cls })) }));
    if (out) writeFileSync(out, JSON.stringify(rows, null, 1));
    expect(rows.length).toBe(SAMPLES.length);
  });
});

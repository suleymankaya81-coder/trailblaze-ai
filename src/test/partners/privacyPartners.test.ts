// partners-audit-1: policy pages name only partners with a real affiliate configuration or token (classes A/B).
import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@tanstack/react-router", async (orig) => (await import("../ux/familyMock")).routerMock(orig as never));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderRoute } from "../ux/familyHarness";
import { NAMED_PARTNERS, NOT_PARTNERS, PARTNERS } from "@/lib/affiliates/partnerRegistry";

const text = (h: string) => h.replace(/<!-- -->/g, "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const html: Record<string, string> = {};
beforeAll(async () => {
  for (const p of ["/privacy", "/terms"]) html[p] = text(await renderRoute({ path: p, routeId: p, params: {}, loaderData: null }));
}, 60000);
const named = (t: string, name: string) => new RegExp(`(^|[^A-Za-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z]|$)`).test(t);

describe("privacy and terms name only class A/B partners", () => {
  it("the registry separates A/B from C/D", () => {
    expect(NOT_PARTNERS.sort()).toEqual(["Arrive Outdoors", "Glamping Hub", "Hipcamp", "KOA", "REI"]);
    expect(NAMED_PARTNERS).toContain("Motorhome Republic");
  });
  for (const page of ["/privacy", "/terms"]) {
    it(`${page} names no class C/D partner`, () => {
      expect(NOT_PARTNERS.filter((n) => named(html[page], n))).toEqual([]);
    });
  }
  it("every partner the privacy page names is class A/B", () => {
    const mentioned = PARTNERS.filter((p) => named(html["/privacy"], p.name)).map((p) => p.name);
    expect(mentioned.length).toBeGreaterThan(5);
    for (const n of mentioned) expect(NAMED_PARTNERS, n).toContain(n);
    expect(html["/privacy"]).toContain("links to third-party sites without affiliate tracking");
  });
});

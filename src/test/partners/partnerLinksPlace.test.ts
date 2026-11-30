// partners-audit-1: place pages (road, ferry, fly-in; en/de/fr) never link to dormant placeholder partners.
import { createElement } from "react";
import { writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
  ClientOnly: ({ fallback }: { fallback?: unknown }) => fallback ?? null,
}));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderPlace } from "../ux/renderPlace";
import { SAMPLE_PAGES } from "../ux/samples";
import { outbound } from "./outbound";

const rows = SAMPLE_PAGES.map((s) => { PATHNAME = s.path; return { id: s.id, family: `place (${s.access}, ${s.locale})`, links: outbound(renderPlace(s.fixture as never)) }; });

describe("place pages", () => {
  it("never link to Hipcamp, Glamping Hub, Arrive Outdoors or KOA", () => {
    for (const r of rows) expect(r.links.filter((l) => l.cls === "D" || /hipcamp\.com|glampinghub\.com|arriveoutdoors\.com|koa\.com/.test(l.host)).map((l) => l.href), r.id).toEqual([]);
    if (process.env.PARTNER_AUDIT_OUT) writeFileSync(process.env.PARTNER_AUDIT_OUT.replace(/\.json$/, "-place.json"), JSON.stringify(rows, null, 1));
  });
});

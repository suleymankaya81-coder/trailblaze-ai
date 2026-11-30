// Writes the rendered sample pages and their partner targets when UX_DUMP_DIR is set (audit tooling; no-op otherwise).
import { createElement } from "react";
import { mkdirSync, writeFileSync } from "node:fs";
import { describe, it, vi } from "vitest";
let PATHNAME = "/";
vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) => select({ location: { pathname: PATHNAME } }),
  Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
    createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
  ClientOnly: ({ fallback }: { fallback?: unknown }) => fallback ?? null,
}));
vi.mock("@tanstack/react-start", async (orig) => ({ ...(await orig<typeof import("@tanstack/react-start")>()), useServerFn: (f: unknown) => f }));
import { renderPlace } from "./renderPlace";
import { partnerTargets } from "./collect";
import { SAMPLE_PAGES } from "./samples";

const dir = process.env.UX_DUMP_DIR;
describe.skipIf(!dir)("dump sample pages", () => {
  it("writes html + partner targets", () => {
    mkdirSync(dir!, { recursive: true });
    const targets: Record<string, string[]> = {};
    for (const s of SAMPLE_PAGES) {
      PATHNAME = s.path;
      const html = renderPlace(s.fixture as never);
      writeFileSync(`${dir}/${s.id}.html`, html);
      targets[s.id] = partnerTargets(html);
    }
    writeFileSync(`${dir}/partner-targets.json`, JSON.stringify(targets, null, 1));
  });
});

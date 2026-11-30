// Test harness: renders a route's own page component from captured live loader data (no router, no network).
// Use with the router mock in familyMock.ts. routeId → src/routes/<file>.tsx the same way TanStack names files.
import { createElement } from "react";
import { renderToPipeableStream } from "react-dom/server";
import { Writable } from "node:stream";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FIXTURE } from "./familyState";

export type RouteFixture = { path: string; routeId: string; params: Record<string, string>; loaderData: unknown };
const ROUTES = import.meta.glob("/src/routes/*.tsx");
export const routeFile = (routeId: string) => {
  const id = routeId.replace(/^\//, "");
  const base = id.endsWith("/") ? `${id.slice(0, -1).replace(/\//g, ".")}.index` : id.replace(/\//g, ".");
  return `/src/routes/${base || "index"}.tsx`;
};
export async function renderRoute(fx: RouteFixture): Promise<string> {
  FIXTURE.current = fx;
  const load = ROUTES[routeFile(fx.routeId)];
  if (!load) throw new Error(`no route file for ${fx.routeId}`);
  const mod = (await load()) as { Route: { options: { component: () => unknown } } };
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
  const el = createElement(QueryClientProvider, { client: qc }, createElement(mod.Route.options.component as never));
  // Streaming render waits for lazy chunks (dictionaries, lazy sections) like the server does.
  return new Promise((resolve, reject) => {
    let html = "";
    const sink = new Writable({ write(chunk, _e, cb) { html += chunk.toString(); cb(); } });
    sink.on("finish", () => resolve(html.replace(/<!--\$-->|<!--\/\$-->|<!--\$\?-->|<template[^>]*><\/template>/g, "")));
    const stream = renderToPipeableStream(el, { onAllReady() { stream.pipe(sink); }, onShellError: reject, onError: (e) => { if (!String(e).includes("Switched to client rendering")) console.log("render error", String(e).slice(0, 200)); } });
    setTimeout(() => reject(new Error("render timeout")), 20000);
  });
}

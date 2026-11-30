// vi.mock factory for @tanstack/react-router used by the family harness tests.
import { createElement } from "react";
import { FIXTURE } from "./familyState";
export async function routerMock(orig: () => Promise<typeof import("@tanstack/react-router")>) {
  const real = await orig();
  const route = (id: string) => (options: Record<string, unknown>) => ({
    id, options, useLoaderData: () => FIXTURE.current.loaderData, useParams: () => FIXTURE.current.params, useSearch: () => ({}), useNavigate: () => () => {}, useRouteContext: () => ({}),
  });
  return {
    ...real,
    createFileRoute: route,
    useLoaderData: () => FIXTURE.current.loaderData,
    useParams: () => FIXTURE.current.params,
    useSearch: () => ({}),
    useNavigate: () => () => {},
    useRouterState: ({ select }: { select: (s: { location: { pathname: string; search: string } }) => unknown }) => select({ location: { pathname: FIXTURE.current.path, search: "" } }),
    Link: ({ to, params, children, className }: { to: string; params?: Record<string, string>; children: unknown; className?: string }) =>
      createElement("a", { href: String(to).replace(/\$(\w+)/g, (_m: string, k: string) => params?.[k] ?? k), className }, children as never),
    ClientOnly: ({ fallback }: { fallback?: unknown }) => (fallback ?? null) as never,
  };
}

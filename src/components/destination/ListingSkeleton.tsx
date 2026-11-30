/** Neutral placeholder shaped like one listing card (photo, lines, button): no empty white cards while loading. */
export function ListingSkeleton({ count = 1 }: { count?: number }) {
  return (
    <div aria-hidden className={`absolute inset-0 grid gap-4 ${count > 1 ? "sm:grid-cols-3" : ""}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`flex flex-col overflow-hidden rounded-lg border border-border bg-card ${i > 0 ? "hidden sm:flex" : ""}`}>
          <div className="aspect-[16/9] animate-pulse bg-muted" />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
            <div className="mt-auto h-12 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

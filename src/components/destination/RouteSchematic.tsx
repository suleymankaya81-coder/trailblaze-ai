// Third map fallback that needs no external host: a schematic of the stored stops, numbered and joined in order on a
// plain background. Coordinates are projected (equirectangular, scaled by the mean latitude) into a fixed viewBox.
import { T } from "@/lib/i18n";

export type SchematicPoint = { name: string; lng: number; lat: number };
const valid = (p: SchematicPoint) => Number.isFinite(p.lng) && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;

/** Only stored coordinates that are real numbers; consecutive duplicates (a loop's return leg) are kept once. */
export function schematicPoints(points: SchematicPoint[] | null | undefined): SchematicPoint[] {
  return (points ?? []).filter(valid);
}

const W = 640, H = 360, PAD = 48;
export function projectPoints(points: SchematicPoint[]) {
  const meanLat = points.reduce((s, p) => s + p.lat, 0) / Math.max(points.length, 1);
  const k = Math.cos((meanLat * Math.PI) / 180) || 1;
  const xs = points.map((p) => p.lng * k), ys = points.map((p) => -p.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const scale = Math.min((W - 2 * PAD) / (maxX - minX || span), (H - 2 * PAD) / (maxY - minY || span));
  const offX = (W - (maxX - minX) * scale) / 2, offY = (H - (maxY - minY) * scale) / 2;
  return points.map((p, i) => ({ ...p, x: Math.round((xs[i] - minX) * scale + offX), y: Math.round((ys[i] - minY) * scale + offY) }));
}

/** Straight-line kilometres along the stops in order (a computed distance, never a drive time). */
export function straightLineKm(points: SchematicPoint[]): number {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  let km = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
    km += 2 * R * Math.asin(Math.sqrt(h));
  }
  return Math.round(km);
}

/**
 * closed: the route returns to its first stop (corridors). total: a stored drive summary ("about 1 h 10 min · 43 mi");
 * without one, the straight-line distance is shown and labelled as such.
 */
export function RouteSchematic({ points, closed = false, total }: { points: SchematicPoint[]; closed?: boolean; total?: string | null }) {
  const pts = schematicPoints(points);
  if (pts.length < 2) return null;
  const proj = projectPoints(pts);
  const path = [...proj, ...(closed ? [proj[0]] : [])].map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const km = straightLineKm(closed ? [...pts, pts[0]] : pts);
  return (
    <figure className="flex h-full w-full flex-col bg-secondary/40" data-map-schematic>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Schematic route of the stops in order" className="h-full min-h-[220px] w-full">
        <path d={path} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="8 6" className="text-forest" />
        {proj.map((p, i) => (
          <g key={`${p.name}-${i}`}>
            <circle cx={p.x} cy={p.y} r={13} fill="#2f4a3a" className="fill-primary" />
            <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#ffffff" fontSize={12} fontWeight={600} className="fill-primary-foreground">{i + 1}</text>
            <text x={p.x} y={p.y + (p.y > H - 70 ? -20 : 30)} textAnchor="middle" fill="#1f2a24" fontSize={12} className="fill-foreground">{p.name}</text>
          </g>
        ))}
      </svg>
      <figcaption className="px-4 pb-3 text-xs text-muted-foreground">
        {total ? <T>{total}</T> : <T>{`About ${km} km straight-line distance between the stops`}</T>} · <T>Schematic, not to scale; map tiles could not be loaded.</T>
      </figcaption>
    </figure>
  );
}

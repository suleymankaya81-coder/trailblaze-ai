import type { StyleSpecification } from "maplibre-gl";
import { trackEvent } from "@/lib/analytics";

export const PRIMARY_MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
// Multi-stop loops span several states: their first tiles need longer than a single place (was 4 s / 12 s).
export const PRIMARY_MAP_TIMEOUT = 8000;
export const FALLBACK_MAP_TIMEOUT = 15000;

/** Independent raster tiles: no glyph/sprite dependencies or API key. */
export function fallbackMapStyle(): StyleSpecification {
  return {
    version: 8,
    sources: {
      basemap: {
        type: "raster",
        tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
        tileSize: 256,
        maxzoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      },
    },
    layers: [{ id: "basemap", type: "raster", source: "basemap" }],
  };
}

/**
 * Ready = the style is loaded and at least one base tile is on screen. Waiting for EVERY tile (the old rule) made
 * wide multi-stop loops time out while tiles were still streaming in.
 */
export function mapIsReady(styleLoaded: boolean, tilesShown: number): boolean {
  return styleLoaded && tilesShown > 0;
}

export type MapStage = "primary" | "fallback";
/**
 * What an error event means. Our own route layer never fails the map. Before anything is visible, a basemap/style
 * error moves on to the next stage; once tiles are showing, single tile errors are ignored (a partial map is better
 * than none).
 */
export function errorAction(sourceId: string | undefined, tilesShown: number): "ignore" | "advance" {
  if (sourceId === "route") return "ignore";
  return tilesShown > 0 ? "ignore" : "advance";
}
/** primary → fallback raster tiles → schematic SVG (needs no external host). */
export const nextStage = (stage: MapStage): MapStage | "schematic" => (stage === "primary" ? "fallback" : "schematic");

/** Structured diagnostics: one `map_error` analytics event (no personal data) + a console warning. */
export function reportMapError(detail: { message: string; sourceId?: string; style: "openfreemap" | "osm-raster"; stage: MapStage | "timeout"; page?: string }) {
  const payload = { message: detail.message.slice(0, 150), source_id: detail.sourceId ?? "none", map_style: detail.style, stage: detail.stage, page_type: detail.page ?? "unknown" };
  console.warn("[map_error]", payload);
  trackEvent("map_error", payload);
  return payload;
}

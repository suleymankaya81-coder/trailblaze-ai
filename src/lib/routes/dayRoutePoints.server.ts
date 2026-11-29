// Server-only: canonical stored day routes per place (src/data/daily-route-points.json). Import only from
// server functions; pages receive just their own rows (DestinationView.dayRoutePoints).
import storedPoints from "@/data/daily-route-points.json";
import type { RoutePoint } from "./dayRoute";

const POINTS = storedPoints as Record<string, RoutePoint[][]>;
export const storedDayPoints = (slug: string): RoutePoint[][] | null => POINTS[slug] ?? null;

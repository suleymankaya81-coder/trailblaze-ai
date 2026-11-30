// Browser harness for RoadTripMap (bundled with esbuild by map-check.cjs; i18n stubbed, no router).
import { createRoot } from "react-dom/client";
import RoadTripMap from "@/components/destination/RoadTripMap";
const LOOP = [
  { name: "Sedona", lng: -111.76, lat: 34.87 },
  { name: "Grand Canyon", lng: -112.11, lat: 36.06 },
  { name: "Page", lng: -111.46, lat: 36.91 },
];
const mode = new URLSearchParams(location.search).get("mode");
const schematic = mode === "nocoords" ? [] : LOOP;
createRoot(document.getElementById("root")!).render(
  <div style={{ width: 800, height: 360, position: "relative" }}>
    <RoadTripMap route={LOOP.map((p) => [p.lng, p.lat])} from={[LOOP[0].lng, LOOP[0].lat]} to={[LOOP[2].lng, LOOP[2].lat]} schematic={schematic} page="road-trip" />
  </div>,
);

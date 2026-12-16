import { createFileRoute } from "@tanstack/react-router";

import { AffiliateDe } from "@/components/legal/AffiliateDe";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/de/affiliate-disclosure")({
  head: () => legalHead("affiliate", "de"),
  component: AffiliateDe,
});

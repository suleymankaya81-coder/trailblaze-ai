import { createFileRoute } from "@tanstack/react-router";

import { TermsDe } from "@/components/legal/TermsDe";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/de/terms")({
  head: () => legalHead("terms", "de"),
  component: TermsDe,
});

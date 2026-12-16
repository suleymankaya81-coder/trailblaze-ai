import { createFileRoute } from "@tanstack/react-router";

import { LegalNoticeDe } from "@/components/legal/LegalNoticeDe";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/de/rechtliche-hinweise")({
  head: () => legalHead("notice", "de"),
  component: LegalNoticeDe,
});

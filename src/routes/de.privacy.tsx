import { createFileRoute } from "@tanstack/react-router";

import { PrivacyDe } from "@/components/legal/PrivacyDe";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/de/privacy")({
  head: () => legalHead("privacy", "de"),
  component: PrivacyDe,
});

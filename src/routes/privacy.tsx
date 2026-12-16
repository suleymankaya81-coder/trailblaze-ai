import { createFileRoute } from "@tanstack/react-router";

import { PrivacyEn } from "@/components/legal/PrivacyEn";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/privacy")({
  head: () => legalHead("privacy", "en"),
  component: PrivacyEn,
});

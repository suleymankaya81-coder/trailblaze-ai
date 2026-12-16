import { createFileRoute } from "@tanstack/react-router";

import { AffiliateEn } from "@/components/legal/AffiliateEn";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/affiliate-disclosure")({
  head: () => legalHead("affiliate", "en"),
  component: AffiliateEn,
});

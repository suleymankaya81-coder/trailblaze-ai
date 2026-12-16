import { createFileRoute } from "@tanstack/react-router";

import { TermsEn } from "@/components/legal/TermsEn";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/terms")({
  head: () => legalHead("terms", "en"),
  component: TermsEn,
});

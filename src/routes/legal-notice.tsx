import { createFileRoute } from "@tanstack/react-router";

import { LegalNoticeEn } from "@/components/legal/LegalNoticeEn";
import { legalHead } from "@/lib/legal/legalPages";

export const Route = createFileRoute("/legal-notice")({
  head: () => legalHead("notice", "en"),
  component: LegalNoticeEn,
});

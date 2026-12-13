/**
 * Server-only: src/data/access-rules.json (60 NPS parks, scripts/nps-access/{fetch,links,spec,build}.py,
 * see scripts/nps-access/README.md for the monthly refresh). Imported only by accessRules.functions.ts
 * and pilotFacts.server.ts, so the raw 60-park file never enters a client chunk; a page receives only its
 * own computed AccessSections view (accessRules.ts) or PilotFactsBundle (pilotFacts.ts).
 */
import raw from "@/data/access-rules.json";
import type { AccessRulesFile } from "@/lib/data/accessRules";

export function loadAccessRulesFile(): AccessRulesFile {
  return raw as unknown as AccessRulesFile;
}

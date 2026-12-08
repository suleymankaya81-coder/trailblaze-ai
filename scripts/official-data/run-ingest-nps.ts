// Manual run of the NPS ingestion: bun scripts/official-data/run-ingest-nps.ts alerts|facts
// Reads NPS_API_KEY and the backend keys from the environment; prints counts only.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { runNpsIngest } from "@/lib/official/npsIngest.server";

const mode = process.argv[2] === "alerts" ? "alerts" : "facts";
const key = process.env["NPS_API_KEY"];
if (!key) throw new Error("NPS_API_KEY is not set");
await runNpsIngest(supabaseAdmin, key, mode);

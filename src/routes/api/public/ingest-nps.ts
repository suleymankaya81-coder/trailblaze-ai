import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

const Body = z.object({ mode: z.enum(["alerts", "facts"]) });

/** Scheduled NPS ingestion. Only the scheduler's secret header is accepted; returns counts only. */
export const Route = createFileRoute("/api/public/ingest-nps")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "invalid body" }, { status: 400 });
        const apiKey = process.env["NPS_API_KEY"];
        if (!apiKey) return Response.json({ error: "not configured" }, { status: 500 });
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { runNpsIngest } = await import("@/lib/official/npsIngest.server");
          return Response.json(await runNpsIngest(supabaseAdmin, apiKey, parsed.data.mode));
        } catch (e) {
          console.error("[ingest-nps] failed:", e instanceof Error ? e.message : "error");
          return Response.json({ error: "ingest failed" }, { status: 500 });
        }
      },
    },
  },
});

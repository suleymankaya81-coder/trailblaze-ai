/** Server-only: the /data-sources page's data (one row per configured official source). */
import { createServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

export type OfficialSourceView = {
  id: string;
  name: string;
  licence: string | null;
  attribution: string | null;
  termsUrl: string | null;
  refreshInterval: string | null;
  verifiedOn: string | null;
};

export const getOfficialSources = createServerFn({ method: "GET" }).handler(async (): Promise<OfficialSourceView[]> => {
  const { data, error } = await supabase
    .from("official_sources")
    .select("id, name, licence, attribution, terms_url, refresh_interval, verified_on")
    .order("name");
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id, name: r.name, licence: r.licence, attribution: r.attribution, termsUrl: r.terms_url, refreshInterval: r.refresh_interval, verifiedOn: r.verified_on }));
});
